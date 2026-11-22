import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, Loader, CheckCircle2, Heart, PlusCircle, Bell, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, Panel, StatCard, EmptyState, LoadingState, ErrorState } from "@/components/app/page";
import { IssueMap, MapLegend } from "@/components/app/issue-map";
import { ReportRow, duplicateCounts, toMapIssue } from "@/components/app/issue-parts";
import { myReportsQuery, mySupportsQuery, notificationsQuery, reportsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { isOpen, type Status } from "@/lib/civic/constants";
import { timeAgo } from "@/lib/civic/format";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — FixForward AI" }, { name: "description", content: "Your civic reports, updates and issues around the city." }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user, profile } = useAuth();
  const { t } = useI18n();
  const uid = user!.id;
  const mine = useQuery(myReportsQuery(uid));
  const all = useQuery(reportsQuery());
  const supports = useQuery(mySupportsQuery(uid));
  const notes = useQuery(notificationsQuery(uid));

  const my = mine.data ?? [];
  const inProgress = my.filter((r) => isOpen(r.status as Status)).length;
  const resolved = my.filter((r) => r.status === "resolved" || r.status === "verified").length;
  const dups = duplicateCounts(all.data ?? []);
  const mapIssues = (all.data ?? []).filter((r) => r.is_primary).map((r) => toMapIssue(r, dups.get(r.id)));

  return (
    <div>
      <PageHeader
        eyebrow={t("app.tagline")}
        title={`${t("dash.welcome")}, ${(profile?.full_name || "citizen").split(" (")[0]}`}
        subtitle={t("dash.subtitle")}
        actions={
          <Button asChild variant="hero" size="lg">
            <Link to="/report">
              <PlusCircle /> {t("dash.quickReport")}
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label={t("dash.total")} value={mine.isLoading ? "—" : my.length} icon={<FileText />} />
        <StatCard label={t("dash.inProgress")} value={mine.isLoading ? "—" : inProgress} icon={<Loader />} tone="warning" />
        <StatCard label={t("dash.resolved")} value={mine.isLoading ? "—" : resolved} icon={<CheckCircle2 />} tone="success" />
        <StatCard label={t("dash.supported")} value={supports.isLoading ? "—" : (supports.data?.length ?? 0)} icon={<Heart />} tone="cyan" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel
          title={t("dash.nearby")}
          action={
            <Link to="/map" className="text-xs font-semibold text-primary hover:underline">
              {t("map.title")} →
            </Link>
          }
          bodyClassName="space-y-3"
        >
          {all.isError ? <ErrorState error={all.error} onRetry={() => all.refetch()} /> : <IssueMap issues={mapIssues} className="h-[380px]" />}
          <MapLegend />
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Bell className="size-4 text-cyan" /> {t("dash.recent")}
            </span>
          }
          action={<Link to="/notifications" className="text-xs font-semibold text-primary hover:underline">{t("common.viewAll")}</Link>}
          bodyClassName="p-0"
        >
          {notes.isLoading ? (
            <LoadingState />
          ) : (notes.data ?? []).length === 0 ? (
            <div className="p-5">
              <EmptyState title="No updates yet" body="You'll see submission, assignment and repair updates here." />
            </div>
          ) : (
            <ul className="divide-y">
              {notes.data!.slice(0, 6).map((n) => (
                <li key={n.id}>
                  <Link to={n.report_id ? "/issues/$id" : "/notifications"} params={{ id: n.report_id ?? "" }} className="flex gap-3 px-5 py-3.5 hover:bg-muted/60">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read ? "bg-muted-foreground/40" : "bg-cyan"}`} aria-hidden />
                    <div className="min-w-0">
                      <div className="text-sm font-medium">{n.title}</div>
                      {n.body && <div className="line-clamp-1 text-xs text-muted-foreground">{n.body}</div>}
                      <div className="mt-0.5 text-[11px] text-muted-foreground">{timeAgo(n.created_at)}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title={t("nav.myReports")}
        action={
          <Link to="/reports" className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            {t("common.viewAll")} <ArrowRight className="size-3" />
          </Link>
        }
        bodyClassName="space-y-3"
      >
        {mine.isLoading ? (
          <LoadingState />
        ) : my.length === 0 ? (
          <EmptyState
            title={t("reports.empty")}
            body="Spotted a pothole, dark street or leak? Report it in about a minute."
            action={<Button asChild variant="hero"><Link to="/report">{t("dash.quickReport")}</Link></Button>}
          />
        ) : (
          my.slice(0, 4).map((r) => <ReportRow key={r.id} r={r} dupCount={dups.get(r.id) ?? 0} />)
        )}
      </Panel>
    </div>
  );
}
