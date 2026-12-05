// Server functions for the citizen reporting workflow.
// Pipeline: AI (or labelled demo) analysis → duplicate check → priority engine → department recommendation → save.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CATEGORIES, DEPARTMENT_FOR_CATEGORY, type Category, type Severity, type Status } from "@/lib/civic/constants";
import { computePriority } from "@/lib/civic/priority";
import { estimateImpact } from "@/lib/civic/impact";
import { demoAnalyze, recommendedActions } from "@/lib/civic/demo-analysis";
import { findDuplicate, type DuplicateCandidate } from "@/lib/civic/duplicates";

const SubmitSchema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(140),
  description: z.string().trim().min(10, "Please describe the issue in at least 10 characters").max(2000),
  category: z.enum(CATEGORIES),
  imagePath: z.string().max(300).nullable(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  areaName: z.string().trim().max(120).optional().default(""),
  observedAt: z.string().datetime(),
  notes: z.string().trim().max(1000).optional().default(""),
  language: z.enum(["en", "ta"]).default("en"),
});

type Admin = Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"];

async function loadImageDataUrl(admin: Admin, path: string, origin: string | null) {
  const { toDataUrl } = await import("@/lib/ai.server");
  if (path.startsWith("/")) {
    if (!origin) return null;
    const res = await fetch(origin + path);
    if (!res.ok) return null;
    return toDataUrl(await res.arrayBuffer(), res.headers.get("content-type") ?? "image/jpeg");
  }
  const { data, error } = await admin.storage.from("report-media").download(path);
  if (error || !data) return null;
  return toDataUrl(await data.arrayBuffer(), data.type || "image/jpeg");
}

async function recomputePrimaryPriority(admin: Admin, primaryId: string) {
  const { data: p } = await admin
    .from("reports")
    .select("id, title, description, area_name, ai_category, category, ai_severity, support_count")
    .eq("id", primaryId)
    .single();
  if (!p) return;
  const { count } = await admin.from("reports").select("id", { count: "exact", head: true }).eq("duplicate_of", primaryId);
  const reportCount = 1 + (count ?? 0);
  const pr = computePriority({
    severity: p.ai_severity as Severity,
    category: (p.ai_category ?? p.category) as Category,
    reportCount,
    supportCount: p.support_count,
    locationText: `${p.title} ${p.description} ${p.area_name ?? ""}`,
  });
  await admin
    .from("reports")
    .update({ priority_score: pr.score, priority_reason: pr.reason, priority_factors: JSON.parse(JSON.stringify(pr.factors)) })
    .eq("id", primaryId);
  await admin.from("reports").update({ priority_score: pr.score, priority_reason: pr.reason, priority_factors: JSON.parse(JSON.stringify(pr.factors)) }).eq("duplicate_of", primaryId);
  return reportCount;
}

export const submitReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SubmitSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (data.imagePath && !data.imagePath.startsWith(`${userId}/`)) throw new Error("Invalid photo reference");
    const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
    const { getRequest } = await import("@tanstack/react-start/server");
    let origin: string | null = null;
    try {
      origin = new URL(getRequest().url).origin;
    } catch {
      origin = null;
    }

    // 1) Analysis — real AI model first, clearly labelled demo rules as fallback.
    const imageDataUrl = data.imagePath ? await loadImageDataUrl(admin, data.imagePath, origin).catch(() => null) : null;
    let mode: "ai" | "demo" = "demo";
    let category: Category = data.category;
    let severity: Severity = "medium";
    let confidence = 0.5;
    let explanation = "";
    let nextActions: string[] = [];
    let aiNote = "";
    try {
      const { aiAnalyzeReport } = await import("@/lib/ai.server");
      const a = await aiAnalyzeReport({ ...data, imageDataUrl });
      mode = "ai";
      category = a.category;
      severity = a.severity;
      confidence = a.confidence;
      explanation = a.explanation;
      nextActions = a.next_actions.length ? a.next_actions : recommendedActions(a.category, a.severity);
      if (a.photo_matches_description === false) aiNote = " Note: the photo may not match the description.";
    } catch (err) {
      console.error("AI analysis unavailable, using demo mode", err);
      const d = demoAnalyze(data);
      category = d.category;
      severity = d.severity;
      confidence = d.confidence;
      explanation = d.explanation;
      nextActions = recommendedActions(d.category, d.severity);
    }

    // 2) Duplicate detection near the pin.
    const box = 0.003;
    const { data: nearby } = await admin
      .from("reports")
      .select("id, title, description, category, ai_category, lat, lng, status, is_primary, duplicate_of, image_url")
      .gte("lat", data.lat - box)
      .lte("lat", data.lat + box)
      .gte("lng", data.lng - box)
      .lte("lng", data.lng + box)
      .gte("created_at", new Date(Date.now() - 120 * 86400000).toISOString());
    const candidates: DuplicateCandidate[] = (nearby ?? []).map((r) => ({
      ...r,
      category: (r.ai_category ?? r.category) as Category,
      status: r.status as Status,
    }));
    let match = findDuplicate({ ...data, category }, candidates);
    let duplicateReason = match?.reason ?? null;

    // Optional photo comparison when both reports have photos and AI is available.
    if (match && mode === "ai" && imageDataUrl) {
      const cand = nearby?.find((r) => r.id === match!.candidateId);
      if (cand?.image_url) {
        try {
          const other = await loadImageDataUrl(admin, cand.image_url, origin);
          if (other) {
            const { aiComparePhotos } = await import("@/lib/ai.server");
            const cmp = await aiComparePhotos(imageDataUrl, other);
            if (!cmp.same && cmp.confidence >= 0.7) match = null;
            else duplicateReason += `; photo comparison: ${cmp.same ? "likely the same spot" : "inconclusive"}`;
          }
        } catch (e) {
          console.error("photo comparison skipped", e);
        }
      }
    }

    // 3) Department routing.
    const { data: depts } = await admin.from("departments").select("id, code");
    const recDept = depts?.find((d) => d.code === DEPARTMENT_FOR_CATEGORY[category])?.id ?? null;

    // 4) Priority.
    let primary = null as { id: string; status: Status; department_id: string | null; officer_id: string | null; cluster_id: string | null; lat: number; lng: number; area_name: string | null } | null;
    let reportCount = 1;
    if (match) {
      const { data: p } = await admin
        .from("reports")
        .select("id, status, department_id, officer_id, cluster_id, lat, lng, area_name")
        .eq("id", match.primaryId)
        .single();
      primary = p as typeof primary;
      const { count } = await admin.from("reports").select("id", { count: "exact", head: true }).eq("duplicate_of", match.primaryId);
      reportCount = 2 + (count ?? 0);
    }
    const pr = computePriority({
      severity,
      category,
      reportCount,
      supportCount: 0,
      locationText: `${data.title} ${data.description} ${data.areaName} ${data.notes}`,
    });
    const impact = estimateImpact(category, severity, pr.matchedLocations.length);

    // 5) Cluster bookkeeping for duplicates.
    let clusterId: string | null = null;
    if (primary) {
      clusterId = primary.cluster_id;
      if (!clusterId) {
        const { data: c } = await admin
          .from("issue_clusters")
          .insert({ category, area_name: primary.area_name ?? data.areaName, center_lat: primary.lat, center_lng: primary.lng, report_count: reportCount })
          .select("id")
          .single();
        clusterId = c?.id ?? null;
        if (clusterId) await admin.from("reports").update({ cluster_id: clusterId }).eq("id", primary.id);
      } else {
        await admin.from("issue_clusters").update({ report_count: reportCount, updated_at: new Date().toISOString() }).eq("id", clusterId);
      }
    }

    const inheritStatus: Status = primary && !["submitted", "ai_analyzed"].includes(primary.status) ? primary.status : "ai_analyzed";
    const { data: inserted, error } = await admin
      .from("reports")
      .insert({
        reporter_id: userId,
        title: data.title,
        description: data.description,
        category: data.category,
        image_url: data.imagePath,
        lat: data.lat,
        lng: data.lng,
        area_name: data.areaName || null,
        observed_at: data.observedAt,
        notes: data.notes || null,
        language: data.language,
        ai_mode: mode,
        ai_model: mode === "ai" ? "openai/gpt-6-astra" : null,
        ai_category: category,
        ai_severity: severity,
        ai_confidence: confidence,
        ai_explanation: explanation + aiNote,
        ai_next_actions: nextActions,
        impact_level: impact.level,
        impact_estimate: impact.text,
        priority_score: pr.score,
        priority_reason: pr.reason,
        priority_factors: JSON.parse(JSON.stringify(pr.factors)),
        recommended_department_id: recDept,
        department_id: primary?.department_id ?? null,
        officer_id: primary?.officer_id ?? null,
        cluster_id: clusterId,
        is_primary: !primary,
        duplicate_of: primary?.id ?? null,
        duplicate_reason: primary ? duplicateReason : null,
        status: inheritStatus,
        analyzed_at: new Date().toISOString(),
      })
      .select("id, reference_code")
      .single();
    if (error || !inserted) throw new Error(error?.message ?? "Could not save the report");

    if (primary) await recomputePrimaryPriority(admin, primary.id);

    return {
      id: inserted.id,
      referenceCode: inserted.reference_code,
      mode,
      category,
      severity,
      priority: pr.score,
      duplicateOf: primary?.id ?? null,
    };
  });

export const supportReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ reportId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: r, error: rErr } = await supabase
      .from("reports")
      .select("id, reporter_id, duplicate_of, status")
      .eq("id", data.reportId)
      .single();
    if (rErr || !r) throw new Error("Issue not found");
    const targetId = r.duplicate_of ?? r.id;
    if (r.reporter_id === userId) throw new Error("You reported this issue — it already counts your voice.");
    if (["resolved", "rejected"].includes(r.status)) throw new Error("This issue is already closed.");
    const { error } = await supabase.from("report_supports").insert({ report_id: targetId, user_id: userId });
    if (error) {
      if (error.code === "23505") throw new Error("You already support this issue.");
      throw new Error(error.message);
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await recomputePrimaryPriority(supabaseAdmin, targetId);
    return { ok: true, targetId };
  });
