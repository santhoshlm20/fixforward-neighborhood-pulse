import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PublicLayout } from "@/components/app/public-chrome";
import { PageHeader, LoadingState, ErrorState } from "@/components/app/page";
import { InsightsBody } from "@/components/app/insights-body";
import { departmentsQuery, publicFeedQuery, publicFeedbackSummaryQuery } from "@/lib/queries";
import { publicToRow } from "@/lib/civic/rows";
import type { Category, Severity, Status } from "@/lib/civic/constants";

export const Route = createFileRoute("/transparency")({
  head: () => ({
    meta: [
      { title: "Transparency portal — FixForward AI" },
      { name: "description", content: "Public, anonymized statistics on civic issues, resolution progress, hotspots and department performance." },
      { property: "og:title", content: "Transparency portal — FixForward AI" },
      { property: "og:description", content: "Anonymized city-wide issue statistics, hotspots and department performance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransparencyPage,
});

function TransparencyPage() {
  const feed = useQuery(publicFeedQuery());
  const depts = useQuery(departmentsQuery());
  const fb = useQuery(publicFeedbackSummaryQuery());
  return (
    <PublicLayout>
      <div className="bg-hero">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
          <PageHeader
            eyebrow="Open data"
            title="Transparency portal"
            subtitle="How the city is responding to citizen reports. All data is anonymized: no names, contacts or exact locations (coordinates are rounded to ~100 m)."
            actions={
              <>
                <Badge variant="warning">Synthetic demo data</Badge>
                <Badge variant="cyan"><ShieldCheck className="size-3" /> No personal data</Badge>
              </>
            }
          />
          {feed.isLoading || depts.isLoading ? (
            <LoadingState />
          ) : feed.isError ? (
            <ErrorState error={feed.error} onRetry={() => feed.refetch()} />
          ) : (
            <InsightsBody
              rows={(feed.data ?? []).map(publicToRow)}
              depts={depts.data ?? []}
              feedback={(fb.data ?? []).map((f) => ({ ...f, department_id: f.department_id! }))}
              mapIssues={(feed.data ?? []).map((r) => ({
                id: r.id, lat: r.lat, lng: r.lng, title: "Anonymized issue", category: r.category as Category, severity: r.severity as Severity, status: r.status as Status, priority: r.priority, area: r.area_name, reports: 1,
              }))}
            />
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
