// AI civic assistant grounded in real application data. Falls back to rule-based answers
// (clearly labelled) when the AI model is unavailable. Never invents data.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { DEPARTMENT_FOR_CATEGORY, OPEN_STATUSES } from "@/lib/civic/constants";

const Msg = z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) });

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ messages: z.array(Msg).min(1).max(16), language: z.enum(["en", "ta"]) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [mine, urgent, depts, profile] = await Promise.all([
      supabase
        .from("reports")
        .select("reference_code, title, status, status_reason, area_name, effective_priority, department_id, updated_at, duplicate_of")
        .eq("reporter_id", userId)
        .order("updated_at", { ascending: false })
        .limit(15),
      supabase
        .from("reports")
        .select("reference_code, title, status, area_name, effective_priority, ai_severity, ai_category, support_count")
        .eq("is_primary", true)
        .in("status", OPEN_STATUSES)
        .order("effective_priority", { ascending: false })
        .limit(12),
      supabase.from("departments").select("id, code, name, sla_hours"),
      supabase.from("profiles").select("full_name, ward").eq("id", userId).maybeSingle(),
    ]);
    const deptName = (id: string | null) => depts.data?.find((d) => d.id === id)?.name ?? "not yet assigned";
    const facts = {
      citizen: profile.data ?? null,
      my_reports: (mine.data ?? []).map((r) => ({ ...r, department: deptName(r.department_id), department_id: undefined })),
      most_urgent_open_issues_citywide: urgent.data ?? [],
      departments: (depts.data ?? []).map((d) => ({ name: d.name, recommended_target_hours: d.sla_hours })),
      category_routing: Object.fromEntries(
        Object.entries(DEPARTMENT_FOR_CATEGORY).map(([c, code]) => [c, depts.data?.find((d) => d.code === code)?.name ?? code]),
      ),
      how_priority_works:
        "Priority 0-100 = severity (up to 52) + public impact of the category (up to 15) + community reports and supporters (4 per extra report, 2 per supporter, up to 18) + sensitive location such as school, hospital, junction, transit, market (8 each, up to 15). Admins can adjust with a recorded reason.",
      how_to_report:
        "Open 'Report an issue', add a photo, title, description (English or Tamil), category, place the map pin or use GPS, then submit. The system analyzes it, checks nearby duplicates, scores priority and recommends a department.",
      statuses: "Submitted → AI Analyzed → Assigned → In Progress → Resolution Submitted → Verified → Resolved; also Reopened and Rejected (with explanations).",
    };

    const instructions = [
      "You are the FixForward AI civic assistant for Chennai citizens.",
      "Answer ONLY using the JSON facts below. If the facts do not contain the answer, say clearly that the information is not available in the app — never invent report numbers, dates, officers or statuses.",
      "Resolution targets are configurable recommendations, not official government deadlines; say so when relevant.",
      "Be concise (under 150 words), friendly, use short bullet lists when helpful, and refer to reports by their reference code.",
      data.language === "ta" ? "Reply in Tamil." : "Reply in the language of the user's last message (English or Tamil).",
      "FACTS:",
      JSON.stringify(facts),
    ].join("\n");

    try {
      const { aiChat } = await import("@/lib/ai.server");
      const answer = await aiChat(instructions, data.messages);
      return { answer, mode: "ai" as const };
    } catch (e) {
      console.error("assistant AI unavailable", e);
      const q = data.messages[data.messages.length - 1].content.toLowerCase();
      let answer: string;
      if (/my report|status|என் புகார்/.test(q)) {
        answer = facts.my_reports.length
          ? facts.my_reports.slice(0, 5).map((r) => `• ${r.reference_code} — ${r.title}: ${r.status.replace(/_/g, " ")} (${r.department})`).join("\n")
          : "You have no reports yet, so there is nothing to show.";
      } else if (/urgent|priority|அவசர/.test(q) && !/how/.test(q)) {
        answer = facts.most_urgent_open_issues_citywide.slice(0, 5).map((r) => `• ${r.reference_code} — ${r.title} (${r.area_name}): priority ${r.effective_priority}`).join("\n") || "No open issues found.";
      } else if (/prioriti|how.*priority/.test(q)) {
        answer = facts.how_priority_works;
      } else if (/water|leak|தண்ணீர்/.test(q)) {
        answer = `Water leakage is handled by ${facts.category_routing.water_leakage}.`;
      } else if (/report|pothole|how/.test(q)) {
        answer = facts.how_to_report;
      } else {
        answer = "I can answer questions about reporting issues, your report status, urgent issues and how priority works.";
      }
      return { answer: `${answer}\n\n(Demo mode: the AI model is unavailable, so this is a rule-based answer from app data.)`, mode: "demo" as const };
    }
  });
