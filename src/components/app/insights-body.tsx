import { Link } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Panel, StatCard } from "@/components/app/page";
import { DonutChart, HBarChart, TrendChart } from "@/components/app/charts";
import { TrustScoreTable } from "@/components/app/dept-performance";
import { IssueMap } from "@/components/app/issue-map";
import type { MapIssue } from "@/components/app/map-types";
import { areaCounts, avgResolutionHours, categoryCounts, departmentPerformance, monthlyTrend, resolutionRate, type DeptRef, type FeedbackSummary, type IssueRow } from "@/lib/civic/analytics";
import { fmtHours } from "@/lib/civic/format";
import { useI18n } from "@/lib/i18n";
import { BarChart3, CheckCircle2, Clock, Flame } from "lucide-react";

/** Shared analytics layout. `urgent` items render only when provided (signed-in view). */
export function InsightsBody({ rows, depts, feedback, mapIssues, urgent }: { rows: IssueRow[]; depts: DeptRef[]; feedback: FeedbackSummary[]; mapIssues: MapIssue[]; urgent?: { id: string; ref: string; title: string; area: string | null; priority: number }[] }) {
  const { cat, status } = useI18n();
  const primaries = rows.filter((r) => r.is_primary);
  const perf = departmentPerformance(rows, depts, feedback);
  const areas = areaCounts(rows).slice(0, 8);
  const avg = avgResolutionHours(primaries);
  const openHigh = primaries.filter((r) => r.priority >= 60 && !["resolved", "verified", "rejected"].includes(r.status)).length;
  const statusMix = [
    { name: status("resolved") + " / " + status("verified"), value: primaries.filter((r) => r.status === "resolved" || r.status === "verified").length, color: "var(--color-chart-3)" },
    { name: "In workflow", value: primaries.filter((r) => ["assigned", "in_progress", "resolution_submitted"].includes(r.status)).length, color: "var(--color-chart-1)" },
    { name: "Awaiting review", value: primaries.filter((r) => ["submitted", "ai_analyzed", "reopened"].includes(r.status)).length, color: "var(--color-chart-4)" },
    { name: status("rejected"), value: primaries.filter((r) => r.status === "rejected").length, color: "var(--color-muted-foreground)" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Unique issues" value={primaries.length} hint={`${rows.length} citizen reports`} icon={<BarChart3 />} />
        <StatCard label="Resolution rate" value={`${resolutionRate(primaries)}%`} icon={<CheckCircle2 />} tone="success" />
        <StatCard label="Avg. resolution time" value={avg != null ? fmtHours(avg) : "—"} icon={<Clock />} tone="cyan" />
        <StatCard label="High-priority open" value={openHigh} hint="Priority 60+" icon={<Flame />} tone="danger" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Monthly report trends"><TrendChart data={monthlyTrend(rows)} /></Panel>
        <Panel title="Most common issue categories"><HBarChart data={categoryCounts(rows).map((c) => ({ label: cat(c.category), value: c.count }))} name="Reports" /></Panel>
        <Panel title="Resolution status"><DonutChart data={statusMix} /></Panel>
        <Panel title="Repeated issue locations"><HBarChart data={areas.map((a) => ({ label: a.area, value: a.total }))} color="var(--color-chart-2)" name="Reports" /></Panel>
      </div>
      <Panel title="Civic hotspot intelligence" action={<Badge variant="cyan">Heat view</Badge>} bodyClassName="space-y-2">
        <IssueMap issues={mapIssues} mode="hotspots" className="h-[380px]" linkable={false} />
        <p className="text-xs text-muted-foreground">
          Recurring problem areas: {areas.filter((a) => a.total >= 3).map((a) => `${a.area} (${a.total})`).join(", ") || "none yet"}.
        </p>
      </Panel>
      <Panel title="Department performance — Civic Trust Score"><TrustScoreTable rows={perf} /></Panel>
      {urgent && (
        <Panel title="High-priority unresolved issues" bodyClassName="p-0">
          <ul className="divide-y">
            {urgent.map((u) => (
              <li key={u.id}>
                <Link to="/issues/$id" params={{ id: u.id }} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/60">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{u.title}</div>
                    <div className="text-xs text-muted-foreground">{u.ref} · {u.area}</div>
                  </div>
                  <span className="font-mono text-sm font-bold text-sev-critical">P{u.priority}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
