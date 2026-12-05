import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Hammer, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, Panel, StatCard, LoadingState, EmptyState } from "@/components/app/page";
import { IssueTable } from "@/components/app/issue-table";
import { duplicateCounts } from "@/components/app/issue-parts";
import { departmentsQuery, reportsQuery } from "@/lib/queries";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/officer/")({
  head: () => ({ meta: [{ title: "Officer workspace — FixForward AI" }, { name: "description", content: "Your department's assigned issues, progress updates and repair evidence." }] }),
  component: OfficerPage,
});

const GROUPS = [
  { key: "todo", label: "To start", statuses: ["assigned", "reopened"] },
  { key: "doing", label: "In progress", statuses: ["in_progress"] },
  { key: "review", label: "Awaiting verification", statuses: ["resolution_submitted"] },
  { key: "done", label: "Completed", statuses: ["verified", "resolved"] },
];

function OfficerPage() {
  const { officer, isAdmin } = useAuth();
  const reports = useQuery(reportsQuery());
  const depts = useQuery(departmentsQuery());
  const [pick, setPick] = useState<string>("");
  if (reports.isLoading || depts.isLoading) return <LoadingState />;
  const deptId = officer?.department_id ?? pick ?? "";
  const dept = depts.data?.find((d) => d.id === deptId);
  const all = reports.data ?? [];
  const dups = duplicateCounts(all);
  const mine = all.filter((r) => r.is_primary && r.department_id === deptId).sort((a, b) => (b.effective_priority ?? 0) - (a.effective_priority ?? 0));
  const by = (s: string[]) => mine.filter((r) => s.includes(r.status));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Department"
        title="Officer workspace"
        subtitle={officer ? `${officer.full_name} · ${dept?.name ?? ""}. Open an issue to start work or upload after-repair evidence.` : "Admins can view any department's workspace."}
        actions={!officer && isAdmin && (
          <Select value={pick} onValueChange={setPick}>
            <SelectTrigger className="w-64"><SelectValue placeholder="Choose a department" /></SelectTrigger>
            <SelectContent>{(depts.data ?? []).map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
      />
      {!deptId ? (
        <EmptyState title={officer ? "No department linked" : "Choose a department"} body="Your account must be linked to an officer profile by an administrator." />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="To start" value={by(GROUPS[0].statuses).length} icon={<ClipboardList />} tone="warning" />
            <StatCard label="In progress" value={by(GROUPS[1].statuses).length} icon={<Hammer />} />
            <StatCard label="Awaiting verification" value={by(GROUPS[2].statuses).length} icon={<ShieldCheck />} tone="cyan" />
            <StatCard label="Completed" value={by(GROUPS[3].statuses).length} icon={<CheckCircle2 />} tone="success" />
          </div>
          <Panel>
            <Tabs defaultValue="todo">
              <TabsList>{GROUPS.map((g) => <TabsTrigger key={g.key} value={g.key}>{g.label} ({by(g.statuses).length})</TabsTrigger>)}</TabsList>
              {GROUPS.map((g) => (
                <TabsContent key={g.key} value={g.key} className="mt-4">
                  <IssueTable rows={by(g.statuses)} depts={depts.data ?? []} dups={dups} empty="Nothing here right now." />
                </TabsContent>
              ))}
            </Tabs>
          </Panel>
        </>
      )}
    </div>
  );
}
