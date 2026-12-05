import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { PageHeader, Panel, LoadingState } from "@/components/app/page";
import { TrustScoreTable } from "@/components/app/dept-performance";
import { supabase } from "@/integrations/supabase/client";
import { departmentsQuery, officersQuery, publicFeedbackSummaryQuery, reportsQuery, type Department, type Officer } from "@/lib/queries";
import { departmentPerformance } from "@/lib/civic/analytics";
import { reportToRow } from "@/lib/civic/rows";
import { linkOfficerAccount } from "@/lib/admin.functions";
import { useI18n } from "@/lib/i18n";
import type { Category } from "@/lib/civic/constants";

export const Route = createFileRoute("/_authenticated/admin/departments")({
  head: () => ({ meta: [{ title: "Departments — FixForward AI" }, { name: "description", content: "Manage departments, officers, workloads and resolution targets." }] }),
  component: DepartmentsPage,
});

function DepartmentsPage() {
  const depts = useQuery(departmentsQuery());
  const officers = useQuery(officersQuery());
  const reports = useQuery(reportsQuery());
  const fb = useQuery(publicFeedbackSummaryQuery());
  if (depts.isLoading || officers.isLoading) return <LoadingState />;
  const perf = departmentPerformance((reports.data ?? []).map(reportToRow), depts.data ?? [], (fb.data ?? []).map((f) => ({ ...f, department_id: f.department_id! })));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Authority" title="Department management" subtitle="Assign officers, set recommended resolution targets and monitor performance." />
      <Panel title="Performance — Civic Trust Score"><TrustScoreTable rows={perf} /></Panel>
      <div className="grid gap-6 lg:grid-cols-2">
        {(depts.data ?? []).map((d) => (
          <DeptCard key={d.id} d={d} officers={(officers.data ?? []).filter((o) => o.department_id === d.id)} open={perf.find((p) => p.id === d.id)?.open ?? 0} />
        ))}
      </div>
    </div>
  );
}

function DeptCard({ d, officers, open }: { d: Department; officers: Officer[]; open: number }) {
  const { cat } = useI18n();
  const qc = useQueryClient();
  const link = useServerFn(linkOfficerAccount);
  const [sla, setSla] = useState(String(d.sla_hours));
  const [name, setName] = useState("");
  const [desig, setDesig] = useState("Field Officer");
  const [busy, setBusy] = useState<string | null>(null);
  const [linkFor, setLinkFor] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const refresh = () => { qc.invalidateQueries({ queryKey: ["officers"] }); qc.invalidateQueries({ queryKey: ["departments"] }); };

  async function saveSla() {
    const n = Number(sla);
    if (!Number.isInteger(n) || n < 1 || n > 2160) return toast.error("Target must be 1–2160 hours");
    setBusy("sla");
    const { error } = await supabase.from("departments").update({ sla_hours: n }).eq("id", d.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Recommended target updated");
    refresh();
  }
  async function addOfficer(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error("Enter the officer's name");
    setBusy("add");
    const { error } = await supabase.from("officers").insert({ department_id: d.id, full_name: name.trim(), designation: desig.trim() || "Field Officer" });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Officer added");
    setName("");
    refresh();
  }
  async function toggle(o: Officer) {
    const { error } = await supabase.from("officers").update({ active: !o.active }).eq("id", o.id);
    if (error) return toast.error(error.message);
    refresh();
  }
  async function doLink(id: string) {
    setBusy("link");
    try {
      await link({ data: { officerId: id, email } });
      toast.success("Account linked — they now have officer access");
      setLinkFor(null);
      setEmail("");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not link");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Panel title={<span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: d.color ?? "var(--color-primary)" }} />{d.name}</span>} action={<Badge variant={open ? "warning" : "success"}>{open} open</Badge>} bodyClassName="space-y-4">
      {d.name_ta && <div className="text-xs text-muted-foreground">{d.name_ta}</div>}
      <p className="text-sm text-muted-foreground">{d.description}</p>
      <div className="flex flex-wrap gap-1.5">{d.categories.map((c) => <Badge key={c} variant="outline">{cat(c as Category)}</Badge>)}</div>
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label htmlFor={`sla-${d.id}`} className="text-xs text-muted-foreground">Recommended resolution target (hours, medium severity)</label>
          <Input id={`sla-${d.id}`} type="number" min={1} max={2160} value={sla} onChange={(e) => setSla(e.target.value)} className="mt-1" />
        </div>
        <Button variant="outline" onClick={saveSla} disabled={busy === "sla"}>{busy === "sla" && <Loader2 className="animate-spin" />} Save</Button>
      </div>
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Officers</div>
        <ul className="divide-y rounded-xl border">
          {officers.map((o) => (
            <li key={o.id} className="p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{o.full_name}</div>
                  <div className="text-xs text-muted-foreground">{o.designation} · {o.user_id ? "account linked" : "no login linked"}</div>
                </div>
                <div className="flex items-center gap-2">
                  {!o.user_id && <Button variant="ghost" size="sm" onClick={() => setLinkFor(linkFor === o.id ? null : o.id)}><Link2 /> Link</Button>}
                  <Switch checked={o.active} onCheckedChange={() => toggle(o)} aria-label={`${o.full_name} active`} />
                </div>
              </div>
              {linkFor === o.id && (
                <div className="mt-2 flex gap-2">
                  <Input placeholder="Officer's account email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  <Button size="sm" variant="hero" onClick={() => doLink(o.id)} disabled={busy === "link"}>{busy === "link" && <Loader2 className="animate-spin" />} Link</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={addOfficer} className="mt-3 flex gap-2">
          <Input placeholder="New officer name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Designation" value={desig} maxLength={80} onChange={(e) => setDesig(e.target.value)} className="max-w-40" />
          <Button type="submit" variant="outline" disabled={busy === "add"} aria-label="Add officer"><Plus /></Button>
        </form>
      </div>
    </Panel>
  );
}
