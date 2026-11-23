import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { PageHeader, LoadingState, ErrorState } from "@/components/app/page";
import { InsightsBody } from "@/components/app/insights-body";
import { duplicateCounts, toMapIssue } from "@/components/app/issue-parts";
import { departmentsQuery, publicFeedbackSummaryQuery, reportsQuery } from "@/lib/queries";
import { reportToRow } from "@/lib/civic/rows";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({ meta: [{ title: "Civic insights — FixForward AI" }, { name: "description", content: "Trends, resolution rates, hotspots and department performance." }] }),
  component: InsightsPage,
});

function InsightsPage() {
  const { t } = useI18n();
  const reports = useQuery(reportsQuery());
  const depts = useQuery(departmentsQuery());
  const fb = useQuery(publicFeedbackSummaryQuery());
  if (reports.isLoading || depts.isLoading) return <LoadingState />;
  if (reports.isError) return <ErrorState error={reports.error} onRetry={() => reports.refetch()} />;
  const all = reports.data ?? [];
  const dups = duplicateCounts(all);
  const urgent = all
    .filter((r) => r.is_primary && !["resolved", "verified", "rejected"].includes(r.status))
    .sort((a, b) => (b.effective_priority ?? 0) - (a.effective_priority ?? 0))
    .slice(0, 8)
    .map((r) => ({ id: r.id, ref: r.reference_code, title: r.title, area: r.area_name, priority: r.effective_priority ?? r.priority_score }));
  return (
    <div>
      <PageHeader title={t("nav.insights")} subtitle="All figures are calculated live from reports in the system." actions={<Badge variant="warning">Includes synthetic demo data</Badge>} />
      <InsightsBody
        rows={all.map(reportToRow)}
        depts={depts.data ?? []}
        feedback={(fb.data ?? []).map((f) => ({ ...f, department_id: f.department_id! }))}
        mapIssues={all.map((r) => toMapIssue(r, r.is_primary ? dups.get(r.id) : 0)).map((m) => ({ ...m, reports: 1 }))}
        urgent={urgent}
      />
    </div>
  );
}
