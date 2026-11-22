import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { PageHeader, EmptyState, LoadingState, ErrorState } from "@/components/app/page";
import { ReportRow, duplicateCounts } from "@/components/app/issue-parts";
import { Filters, applyFilters, EMPTY_FILTERS, uniqueAreas, type FilterState } from "@/components/app/filters";
import { myReportsQuery, reportsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "My reports — FixForward AI" }, { name: "description", content: "Every civic issue you have reported and its current status." }] }),
  component: MyReports,
});

function MyReports() {
  const { user } = useAuth();
  const { t } = useI18n();
  const mine = useQuery(myReportsQuery(user!.id));
  const all = useQuery(reportsQuery());
  const [f, setF] = useState<FilterState>(EMPTY_FILTERS);
  const rows = applyFilters(mine.data ?? [], f);
  const dups = duplicateCounts(all.data ?? []);

  return (
    <div>
      <PageHeader title={t("nav.myReports")} subtitle="Track every report you've submitted. Filter by status, category, severity, area or date." actions={<Button asChild variant="hero"><Link to="/report">{t("nav.report")}</Link></Button>} />
      <Filters value={f} onChange={setF} areas={uniqueAreas(mine.data ?? [])} />
      <div className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {mine.data ? `${rows.length} of ${mine.data.length} reports` : ""}
      </div>
      <div className="mt-4 space-y-3">
        {mine.isLoading ? (
          <LoadingState />
        ) : mine.isError ? (
          <ErrorState error={mine.error} onRetry={() => mine.refetch()} />
        ) : (mine.data ?? []).length === 0 ? (
          <EmptyState title={t("reports.empty")} action={<Button asChild variant="hero"><Link to="/report">{t("nav.report")}</Link></Button>} />
        ) : rows.length === 0 ? (
          <EmptyState title="No reports match these filters" action={<Button variant="outline" onClick={() => setF(EMPTY_FILTERS)}>Clear filters</Button>} />
        ) : (
          rows.map((r) => <ReportRow key={r.id} r={r} dupCount={dups.get(r.id) ?? 0} />)
        )}
      </div>
    </div>
  );
}
