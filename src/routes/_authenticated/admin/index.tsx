import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Inbox, Flame, UserCheck, CheckCircle2, Clock, Layers, AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Panel, StatCard, LoadingState, ErrorState } from "@/components/app/page";
import { IssueMap, MapLegend } from "@/components/app/issue-map";
import { IssueTable } from "@/components/app/issue-table";
import { Filters, applyFilters, EMPTY_FILTERS, uniqueAreas, type FilterState } from "@/components/app/filters";
import { duplicateCounts, toMapIssue } from "@/components/app/issue-parts";
import { HBarChart } from "@/components/app/charts";
import { departmentsQuery, reportsQuery } from "@/lib/queries";
import { avgResolutionHours } from "@/lib/civic/analytics";
import { reportToRow } from "@/lib/civic/rows";
import { fmtHours, slaInfo, timeAgo } from "@/lib/civic/format";
import type { Severity, Status } from "@/lib/civic/constants";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Authority dashboard — FixForward AI" }, { name: "description", content: "Prioritized city issue queue, workloads and SLA monitoring." }] }),
  component: AdminDashboard,
});

const PENDING: Status[] = ["submitted", "ai_analyzed", "reopened"];
const CLOSED: Status[] = ["resolved", "verified", "rejected"];

function AdminDashboard() {
  const reports = useQuery(reportsQuery());
  const depts = useQuery(departmentsQuery());
  const [f, setF] = useState<FilterState>({ ...EMPTY_FILTERS, status: "open" });
  const all = reports.data ?? [];
  const primaries = useMemo(() => all.filter((r) => r.is_primary), [all]);
  const dups = useMemo(() => duplicateCounts(all), [all]);

  if (reports.isLoading || depts.isLoading) return <LoadingState />;
  if (reports.isError) return <ErrorState error={reports.error} onRetry={() => reports.refetch()} />;

  const D = depts.data ?? [];
  const pending = primaries.filter((r) => PENDING.includes(r.status as Status));
  const open = primaries.filter((r) => !CLOSED.includes(r.status as Status));
  const high = open.filter((r) => (r.effective_priority ?? 0) >= 60);
  const assigned = primaries.filter((r) => ["assigned", "in_progress", "resolution_submitted"].includes(r.status));
  const resolved = primaries.filter((r) => r.status === "resolved" || r.status === "verified");
  const avg = avgResolutionHours(primaries.map(reportToRow));
  const awaiting = primaries.filter((r) => r.status === "resolution_submitted");
  const overdue = open
    .map((r) => ({ r, s: slaInfo({ ...r, status: r.status as Status, ai_severity: r.ai_severity as Severity }, D.find((d) => d.id === (r.department_id ?? r.recommended_department_id))?.sla_hours) }))
    .filter((x) => x.s.overdue);
  const workload = D.map((d) => ({ label: d.name.split(" and ")[0], value: open.filter((r) => r.department_id === d.id).length }));
  const queue = applyFilters(primaries, f).sort((a, b) => (b.effective_priority ?? 0) - (a.effective_priority ?? 0));

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Authority" title="Authority dashboard" subtitle="Review AI-triaged issues, assign departments and verify repairs." actions={<Badge variant="warning">Demo environment — not official government actions</Badge>} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total issues" value={primaries.length} hint={`${all.length} reports`} icon={<Layers />} />
        <StatCard label="Pending review" value={pending.length} icon={<Inbox />} tone="warning" />
        <StatCard label="High priority" value={high.length} hint="Open, P60+" icon={<Flame />} tone="danger" />
        <StatCard label="Assigned" value={assigned.length} icon={<UserCheck />} tone="cyan" />
        <StatCard label="Resolved" value={resolved.length} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Avg. resolution" value={avg != null ? fmtHours(avg) : "—"} icon={<Clock />} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="City issue map" action={<MapLegend />} bodyClassName="p-3">
          <IssueMap issues={open.map((r) => toMapIssue(r, dups.get(r.id)))} className="h-[380px]" />
        </Panel>
        <div className="space-y-6">
          <Panel title="Department workload (open issues)"><HBarChart data={workload} height={200} name="Open issues" /></Panel>
          <Panel title={<span className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-cyan" /> Awaiting verification</span>} bodyClassName="p-0">
            {awaiting.length === 0 ? <p className="p-5 text-sm text-muted-foreground">Nothing waiting for review.</p> : (
              <ul className="divide-y">
                {awaiting.map((r) => (
                  <li key={r.id}><Link to="/issues/$id" params={{ id: r.id }} className="flex justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/60"><span className="truncate">{r.title}</span><span className="shrink-0 text-xs text-muted-foreground">{timeAgo(r.updated_at)}</span></Link></li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <Panel title="Priority issue queue" bodyClassName="space-y-4">
        <Filters value={f} onChange={setF} areas={uniqueAreas(primaries)} />
        <IssueTable rows={queue} depts={D} dups={dups} empty="No issues match these filters." />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={<span className="inline-flex items-center gap-2"><AlertTriangle className="size-4 text-destructive" /> Smart SLA monitor — overdue</span>} bodyClassName="p-0">
          {overdue.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No issues past their recommended target.</p> : (
            <ul className="divide-y">
              {overdue.sort((a, b) => b.s.elapsed / b.s.target - a.s.elapsed / a.s.target).slice(0, 8).map(({ r, s }) => (
                <li key={r.id}><Link to="/issues/$id" params={{ id: r.id }} className="flex justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/60"><span className="truncate">{r.title}</span><span className="shrink-0 font-mono text-xs text-destructive">{fmtHours(s.elapsed)} / {fmtHours(s.target)}</span></Link></li>
              ))}
            </ul>
          )}
          <p className="border-t px-5 py-2 text-[11px] text-muted-foreground">Targets are configurable recommendations per department and severity, not official deadlines.</p>
        </Panel>
        <Panel title="Recent submissions" bodyClassName="p-0">
          <ul className="divide-y">
            {all.slice(0, 8).map((r) => (
              <li key={r.id}><Link to="/issues/$id" params={{ id: r.id }} className="flex justify-between gap-3 px-5 py-3 text-sm hover:bg-muted/60"><span className="truncate">{r.reference_code} · {r.title}{!r.is_primary && <span className="text-xs text-cyan"> · duplicate</span>}</span><span className="shrink-0 text-xs text-muted-foreground">{timeAgo(r.created_at)}</span></Link></li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
