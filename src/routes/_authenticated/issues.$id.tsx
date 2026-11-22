import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarClock, Gauge, Layers, MapPin, Timer, User, Building2, StickyNote, Sparkles, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Panel, LoadingState, ErrorState, EmptyState, DemoNotice } from "@/components/app/page";
import { AiModeBadge, CategoryBadge, PriorityPill, SeverityBadge, StatusBadge } from "@/components/app/badges";
import { MediaImage } from "@/components/app/media-image";
import { IssueMap } from "@/components/app/issue-map";
import { HistoryTimeline, PriorityBreakdown, StatusPipeline, cat, toMapIssue } from "@/components/app/issue-parts";
import { AssignPanel, FeedbackForm, InternalNoteForm, PriorityAdjust, SupportButton, WorkflowActions } from "@/components/app/issue-actions";
import { supabase } from "@/integrations/supabase/client";
import {
  departmentsQuery, duplicatesQuery, evidenceQuery, feedbackQuery, historyQuery, mySupportsQuery, notesQuery, officersQuery, reportQuery,
} from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fmtDate, fmtHours, slaInfo, timeAgo } from "@/lib/civic/format";
import type { Category, Severity, Status } from "@/lib/civic/constants";

export const Route = createFileRoute("/_authenticated/issues/$id")({
  head: () => ({ meta: [{ title: "Issue details — FixForward AI" }, { name: "description", content: "Issue report, AI analysis, priority, duplicates, status history and repair evidence." }] }),
  component: IssuePage,
});

function IssuePage() {
  const { id } = Route.useParams();
  const { user, isAdmin, isStaff, isOfficer, officer } = useAuth();
  const { t, cat: catLabel } = useI18n();
  const rq = useQuery(reportQuery(id));
  const r = rq.data;
  const primaryId = r?.duplicate_of ?? r?.id ?? id;
  const dups = useQuery({ ...duplicatesQuery(primaryId), enabled: !!r });
  const primary = useQuery({ ...reportQuery(primaryId), enabled: !!r?.duplicate_of });
  const hist = useQuery(historyQuery(id));
  const ev = useQuery(evidenceQuery(primaryId));
  const depts = useQuery(departmentsQuery());
  const officers = useQuery(officersQuery());
  const supports = useQuery(mySupportsQuery(user!.id));
  const fb = useQuery(feedbackQuery());
  const notes = useQuery({ ...notesQuery(primaryId), enabled: isStaff });
  const reporter = useQuery({
    queryKey: ["reporter", r?.reporter_id],
    enabled: isStaff && !!r?.reporter_id,
    queryFn: async () => (await supabase.from("profiles").select("full_name, phone, ward").eq("id", r!.reporter_id!).maybeSingle()).data,
  });

  if (rq.isLoading) return <LoadingState label="Loading issue…" />;
  if (rq.isError) return <ErrorState error={rq.error} onRetry={() => rq.refetch()} />;
  if (!r) return <EmptyState title="Issue not found" body="It may have been removed." action={<Button asChild variant="outline"><Link to="/map">Back to map</Link></Button>} />;

  const status = r.status as Status;
  const dept = depts.data?.find((d) => d.id === r.department_id);
  const recDept = depts.data?.find((d) => d.id === r.recommended_department_id);
  const off = officers.data?.find((o) => o.id === r.officer_id);
  const sla = slaInfo({ ...r, status, ai_severity: r.ai_severity as Severity }, dept?.sla_hours ?? recDept?.sla_hours);
  const supported = (supports.data ?? []).some((s) => s.report_id === primaryId);
  const myFeedback = (fb.data ?? []).find((f) => f.report_id === r.id && f.user_id === user!.id);
  const issueFeedback = (fb.data ?? []).filter((f) => f.report_id === r.id);
  const isReporter = r.reporter_id === user!.id;
  const evidence = ev.data ?? [];
  const latestEvidence = evidence[0];
  const managesHere = r.is_primary && (isAdmin || (isOfficer && officer?.department_id === r.department_id));
  const totalReports = 1 + (r.is_primary ? (dups.data?.length ?? 0) : (dups.data?.length ?? 0));

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-3">
          <Link to={isAdmin ? "/admin" : isOfficer ? "/officer" : "/reports"}><ArrowLeft /> {t("common.back")}</Link>
        </Button>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-muted-foreground">{r.reference_code}</span>
              <StatusBadge status={status} />
              <CategoryBadge category={cat(r)} />
              <SeverityBadge severity={r.ai_severity as Severity} />
              {r.is_demo && <Badge variant="warning">{t("common.demoData")}</Badge>}
            </div>
            <h1 className="mt-2 text-2xl font-semibold md:text-3xl">{r.title}</h1>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {r.area_name && <span className="inline-flex items-center gap-1"><MapPin className="size-4" /> {r.area_name}</span>}
              <span className="inline-flex items-center gap-1"><CalendarClock className="size-4" /> Reported {timeAgo(r.created_at)}</span>
              <span className="inline-flex items-center gap-1"><Layers className="size-4" /> {totalReports} report{totalReports === 1 ? "" : "s"} · {primary.data?.support_count ?? r.support_count} supporters</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PriorityPill score={r.effective_priority ?? r.priority_score} className="px-3 py-1 text-sm" />
            <SupportButton r={r} supported={supported} />
          </div>
        </div>
      </div>

      {!r.is_primary && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan/40 bg-cyan/5 p-4 text-sm">
          <span className="inline-flex items-center gap-2"><Layers className="size-4 text-cyan" /> This report was linked to an existing issue as a likely duplicate. Status updates follow the main issue.</span>
          <Button asChild size="sm" variant="cyan"><Link to="/issues/$id" params={{ id: primaryId }}>Open main issue</Link></Button>
        </div>
      )}

      <Panel bodyClassName="overflow-x-auto"><StatusPipeline status={status} /></Panel>
      {r.status_reason && ["rejected", "reopened"].includes(status) && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm"><strong>Explanation:</strong> {r.status_reason}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Original report" bodyClassName="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Before</div>
                <MediaImage path={r.image_url} alt={`Photo of ${r.title}`} className="aspect-[4/3] w-full rounded-xl" />
              </div>
              <div>
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">After repair</div>
                {latestEvidence ? (
                  <div>
                    <MediaImage path={latestEvidence.image_url} alt="After-repair evidence" className="aspect-[4/3] w-full rounded-xl" />
                    <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{latestEvidence.uploader_name ?? "Officer"} · {timeAgo(latestEvidence.created_at)}</span>
                      <Badge variant={latestEvidence.review_status === "approved" ? "success" : latestEvidence.review_status === "pending" ? "warning" : "danger"}>
                        {latestEvidence.review_status === "approved" ? "Verified" : latestEvidence.review_status === "pending" ? "Awaiting review" : "More evidence requested"}
                      </Badge>
                    </div>
                  </div>
                ) : (
                  <div className="grid aspect-[4/3] w-full place-items-center rounded-xl border border-dashed text-center text-xs text-muted-foreground">
                    <div><Camera className="mx-auto mb-2 size-5" /> Repair evidence will appear here</div>
                  </div>
                )}
              </div>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{r.description}</p>
            {r.notes && <p className="rounded-xl bg-muted p-3 text-sm"><strong>Notes:</strong> {r.notes}</p>}
            <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
              <div>Observed: {fmtDate(r.observed_at)}</div>
              <div>Citizen-selected category: {catLabel(r.category as Category)}</div>
              <div>Language: {r.language === "ta" ? "Tamil" : "English"}</div>
              {isStaff && <div className="inline-flex items-center gap-1"><User className="size-3" /> Reporter: {r.reporter_id ? (reporter.data?.full_name ?? "Citizen") : "Synthetic demo citizen"}{reporter.data?.phone ? ` · ${reporter.data.phone}` : ""}</div>}
            </div>
            {latestEvidence?.note && <p className="text-xs text-muted-foreground">Officer note: {latestEvidence.note}</p>}
            {latestEvidence?.review_note && latestEvidence.review_status === "more_evidence_requested" && <p className="text-xs text-destructive">Review note: {latestEvidence.review_note}</p>}
          </Panel>

          <Panel title={<span className="inline-flex items-center gap-2"><Sparkles className="size-4 text-cyan" /> {t("issue.aiAnalysis")}</span>} action={<AiModeBadge mode={r.ai_mode} />} bodyClassName="space-y-4">
            {r.ai_mode !== "ai" && <DemoNotice>This analysis used rule-based sample logic (keyword matching), not a real AI model. The photo was not analyzed.</DemoNotice>}
            <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
              <div><div className="text-xs text-muted-foreground">Predicted category</div><div className="mt-1 font-semibold">{catLabel(cat(r))}</div></div>
              <div><div className="text-xs text-muted-foreground">Severity</div><div className="mt-1"><SeverityBadge severity={r.ai_severity as Severity} /></div></div>
              <div><div className="text-xs text-muted-foreground">Confidence</div><div className="mt-1 font-semibold">{r.ai_confidence != null ? `${Math.round(Number(r.ai_confidence) * 100)}%` : "—"}</div></div>
            </div>
            {r.ai_explanation && <p className="text-sm text-muted-foreground">{r.ai_explanation}</p>}
            {r.ai_next_actions.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recommended next actions</div>
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">{r.ai_next_actions.map((a, i) => <li key={i}>{a}</li>)}</ol>
              </div>
            )}
            {r.impact_estimate && (
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">Impact prediction <Badge variant="info">{t("common.estimate")}</Badge> <span className="capitalize text-muted-foreground">{r.impact_level}</span></div>
                {r.impact_estimate}
              </div>
            )}
          </Panel>

          <Panel title={t("issue.duplicates")} bodyClassName="space-y-3">
            {r.duplicate_reason && <p className="text-xs text-muted-foreground">Match reason: {r.duplicate_reason}</p>}
            {(dups.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No duplicate reports linked. Nearby reports of the same category within 200 m are grouped automatically.</p>
            ) : (
              <ul className="divide-y rounded-xl border">
                {[...(r.is_primary ? [] : primary.data ? [primary.data] : []), ...(dups.data ?? [])].filter((d) => d.id !== r.id).map((d) => (
                  <li key={d.id}>
                    <Link to="/issues/$id" params={{ id: d.id }} className="flex items-center gap-3 p-3 hover:bg-muted/60">
                      <MediaImage path={d.image_url} alt={d.title} className="size-12 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{d.title}</div>
                        <div className="text-xs text-muted-foreground">{d.reference_code} · {timeAgo(d.created_at)}{d.is_primary ? " · main issue" : ""}</div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={t("issue.timeline")}>
            {hist.isLoading ? <LoadingState /> : <HistoryTimeline rows={hist.data ?? []} />}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={<span className="inline-flex items-center gap-2"><Gauge className="size-4 text-cyan" /> {t("issue.priority")}</span>} action={isAdmin && r.is_primary ? <PriorityAdjust r={r} /> : undefined}>
            <PriorityBreakdown r={r} />
          </Panel>

          <Panel title={<span className="inline-flex items-center gap-2"><Building2 className="size-4 text-cyan" /> Routing & assignment</span>} bodyClassName="space-y-4">
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Recommended</dt><dd className="text-right font-medium">{recDept?.name ?? "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Assigned department</dt><dd className="text-right font-medium">{dept?.name ?? "Not yet assigned"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Officer</dt><dd className="text-right font-medium">{off ? `${off.full_name} · ${off.designation}` : "—"}</dd></div>
            </dl>
            {isAdmin && r.is_primary && !["resolved", "rejected"].includes(status) && depts.data && officers.data && (
              <div className="border-t pt-4"><AssignPanel r={r} departments={depts.data} officers={officers.data} /></div>
            )}
          </Panel>

          <Panel title={<span className="inline-flex items-center gap-2"><Timer className="size-4 text-cyan" /> Resolution target</span>}>
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs text-muted-foreground">{sla.closed ? "Time to close" : "Elapsed"}</div>
                <div className="font-display text-2xl font-semibold">{fmtHours(sla.elapsed)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">Recommended target</div>
                <div className="font-semibold">{fmtHours(sla.target)}</div>
              </div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <div className={`h-full rounded-full ${sla.overdue ? "bg-destructive" : sla.pct > 75 ? "bg-warning" : "bg-success"}`} style={{ width: `${sla.pct}%` }} />
            </div>
            {sla.overdue && <p className="mt-2 text-xs font-semibold text-destructive">Overdue against the recommended target</p>}
            <p className="mt-2 text-[11px] text-muted-foreground">Targets are configurable recommendations based on department and severity — not official government deadlines.</p>
          </Panel>

          {managesHere && (
            <Panel title="Workflow actions">
              <WorkflowActions r={r} evidence={evidence} />
            </Panel>
          )}

          {isStaff && (
            <Panel title={<span className="inline-flex items-center gap-2"><StickyNote className="size-4 text-cyan" /> Internal notes</span>} bodyClassName="space-y-3">
              <InternalNoteForm reportId={primaryId} />
              {(notes.data ?? []).length === 0 ? (
                <p className="text-xs text-muted-foreground">No internal notes. Notes are visible to staff only.</p>
              ) : (
                <ul className="space-y-2">
                  {notes.data!.map((n) => (
                    <li key={n.id} className="rounded-xl bg-muted p-3 text-sm">
                      {n.body}
                      <div className="mt-1 text-[11px] text-muted-foreground">{n.author_name} · {timeAgo(n.created_at)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}

          {isReporter && ["verified", "resolved"].includes(status) && (
            <Panel title={t("issue.feedback")}>
              {myFeedback ? (
                <div className="text-sm">
                  <div>You rated this {myFeedback.rating}/5 — {myFeedback.issue_fixed ? "fixed" : "not fixed"}.</div>
                  {myFeedback.comment && <p className="mt-1 text-muted-foreground">"{myFeedback.comment}"</p>}
                </div>
              ) : (
                <FeedbackForm r={r} />
              )}
            </Panel>
          )}
          {!isReporter && issueFeedback.length > 0 && (
            <Panel title="Citizen feedback">
              {issueFeedback.map((f) => (
                <div key={f.id} className="text-sm">
                  <div className="font-medium">{f.rating}/5 · {f.issue_fixed ? "Fixed" : "Not fixed"}</div>
                  {f.comment && <p className="text-muted-foreground">"{f.comment}"</p>}
                </div>
              ))}
            </Panel>
          )}

          <Panel title="Location" bodyClassName="p-3">
            <IssueMap issues={[toMapIssue(r)]} className="h-56" linkable={false} />
            <div className="mt-2 px-1 font-mono text-xs text-muted-foreground">{r.lat.toFixed(5)}, {r.lng.toFixed(5)}</div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
