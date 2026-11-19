import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, SEVERITIES, STATUSES, type Category, type Severity, type Status } from "@/lib/civic/constants";
import { useI18n } from "@/lib/i18n";
import type { Report } from "@/lib/queries";
import { cat } from "./issue-parts";

export interface FilterState {
  q: string;
  category: Category | "all";
  status: Status | "all" | "open";
  severity: Severity | "all";
  area: string | "all";
  range: "all" | "7" | "30" | "90";
}
export const EMPTY_FILTERS: FilterState = { q: "", category: "all", status: "all", severity: "all", area: "all", range: "all" };

export function applyFilters(rows: Report[], f: FilterState) {
  const q = f.q.trim().toLowerCase();
  const since = f.range === "all" ? 0 : Date.now() - Number(f.range) * 86400000;
  return rows.filter((r) => {
    if (q && !`${r.title} ${r.description} ${r.reference_code} ${r.area_name ?? ""}`.toLowerCase().includes(q)) return false;
    if (f.category !== "all" && cat(r) !== f.category) return false;
    if (f.status === "open" && ["resolved", "verified", "rejected"].includes(r.status)) return false;
    if (f.status !== "all" && f.status !== "open" && r.status !== f.status) return false;
    if (f.severity !== "all" && r.ai_severity !== f.severity) return false;
    if (f.area !== "all" && r.area_name !== f.area) return false;
    if (since && new Date(r.created_at).getTime() < since) return false;
    return true;
  });
}

export function Filters({ value, onChange, areas, show = ["q", "category", "status", "severity", "area", "range"] }: { value: FilterState; onChange: (f: FilterState) => void; areas?: string[]; show?: (keyof FilterState)[] }) {
  const { cat: catLabel, status, sev, t } = useI18n();
  const set = <K extends keyof FilterState>(k: K, v: FilterState[K]) => onChange({ ...value, [k]: v });
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
      {show.includes("q") && (
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={value.q} onChange={(e) => set("q", e.target.value)} placeholder={`${t("common.search")} title, ref, area…`} className="pl-9" aria-label="Search issues" />
        </div>
      )}
      {show.includes("category") && (
        <Select value={value.category} onValueChange={(v) => set("category", v as FilterState["category"])}>
          <SelectTrigger aria-label="Filter by category"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{catLabel(c)}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {show.includes("status") && (
        <Select value={value.status} onValueChange={(v) => set("status", v as FilterState["status"])}>
          <SelectTrigger aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="open">Open only</SelectItem>
            {STATUSES.map((s) => <SelectItem key={s} value={s}>{status(s)}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {show.includes("severity") && (
        <Select value={value.severity} onValueChange={(v) => set("severity", v as FilterState["severity"])}>
          <SelectTrigger aria-label="Filter by severity"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            {SEVERITIES.map((s) => <SelectItem key={s} value={s}>{sev(s)}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {show.includes("area") && areas && (
        <Select value={value.area} onValueChange={(v) => set("area", v)}>
          <SelectTrigger aria-label="Filter by location"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All areas</SelectItem>
            {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      {show.includes("range") && (
        <Select value={value.range} onValueChange={(v) => set("range", v as FilterState["range"])}>
          <SelectTrigger aria-label="Filter by date"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any time</SelectItem>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

export function uniqueAreas(rows: Report[]) {
  return [...new Set(rows.map((r) => r.area_name).filter(Boolean) as string[])].sort();
}
