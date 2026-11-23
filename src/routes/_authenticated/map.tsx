import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Map as MapIcon, List, Flame } from "lucide-react";
import { PageHeader, Panel, LoadingState, ErrorState, EmptyState } from "@/components/app/page";
import { IssueMap, MapLegend } from "@/components/app/issue-map";
import { ReportRow, duplicateCounts, toMapIssue } from "@/components/app/issue-parts";
import { Filters, applyFilters, EMPTY_FILTERS, uniqueAreas, type FilterState } from "@/components/app/filters";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { reportsQuery } from "@/lib/queries";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/map")({
  head: () => ({ meta: [{ title: "Issue map — FixForward AI" }, { name: "description", content: "Interactive map of reported civic issues with filters and hotspots." }] }),
  component: MapPage,
});

function MapPage() {
  const { t } = useI18n();
  const q = useQuery(reportsQuery());
  const [view, setView] = useState<"map" | "list" | "hotspots">("map");
  const [f, setF] = useState<FilterState>({ ...EMPTY_FILTERS, status: "open" });
  const primaries = useMemo(() => (q.data ?? []).filter((r) => r.is_primary), [q.data]);
  const dups = useMemo(() => duplicateCounts(q.data ?? []), [q.data]);
  const rows = applyFilters(primaries, f).sort((a, b) => (b.effective_priority ?? 0) - (a.effective_priority ?? 0));
  const mapIssues = useMemo(() => rows.map((r) => toMapIssue(r, dups.get(r.id))), [rows, dups]);

  return (
    <div>
      <PageHeader
        title={t("map.title")}
        subtitle="Markers are colored by severity and labelled with priority. Click a marker for details."
        actions={
          <ToggleGroup type="single" value={view} onValueChange={(v) => v && setView(v as typeof view)} className="rounded-xl border p-1" aria-label="View">
            <ToggleGroupItem value="map" aria-label={t("map.map")}><MapIcon className="size-4" /> {t("map.map")}</ToggleGroupItem>
            <ToggleGroupItem value="hotspots" aria-label={t("map.hotspots")}><Flame className="size-4" /> {t("map.hotspots")}</ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label={t("map.list")}><List className="size-4" /> {t("map.list")}</ToggleGroupItem>
          </ToggleGroup>
        }
      />
      <Filters value={f} onChange={setF} areas={uniqueAreas(primaries)} />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground" aria-live="polite">
        <span>{q.data ? `${rows.length} issue${rows.length === 1 ? "" : "s"} shown` : ""}</span>
        {view !== "list" && <MapLegend />}
      </div>
      <div className="mt-4">
        {q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : view === "list" ? (
          rows.length === 0 ? (
            <EmptyState title="No issues match these filters" action={<Button variant="outline" onClick={() => setF(EMPTY_FILTERS)}>Clear filters</Button>} />
          ) : (
            <div className="space-y-3">{rows.map((r) => <ReportRow key={r.id} r={r} dupCount={dups.get(r.id) ?? 0} />)}</div>
          )
        ) : (
          <Panel bodyClassName="p-2">
            <IssueMap issues={mapIssues} mode={view === "hotspots" ? "hotspots" : "markers"} className="h-[calc(100vh-320px)] min-h-[440px]" />
            {view === "hotspots" && <p className="px-2 pt-2 text-xs text-muted-foreground">Larger, warmer circles show areas with more repeated reports (including duplicates). Tip: set status to "All statuses" to include past issues and reveal recurring problem areas.</p>}
          </Panel>
        )}
      </div>
    </div>
  );
}
