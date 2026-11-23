import { Link } from "@tanstack/react-router";
import type { Department, Report } from "@/lib/queries";
import type { Severity, Status } from "@/lib/civic/constants";
import { fmtHours, slaInfo, timeAgo } from "@/lib/civic/format";
import { useI18n } from "@/lib/i18n";
import { PriorityPill, SeverityBadge, StatusBadge } from "./badges";
import { CategoryIcon } from "./category-icon";
import { cat } from "./issue-parts";

export function IssueTable({ rows, depts, dups, empty = "No issues" }: { rows: Report[]; depts: Department[]; dups: Map<string, number>; empty?: string }) {
  const { cat: catLabel } = useI18n();
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Priority</th>
            <th className="px-3 py-2 font-medium">Issue</th>
            <th className="px-3 py-2 font-medium">Severity</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium">Department</th>
            <th className="px-3 py-2 font-medium">Reports</th>
            <th className="px-3 py-2 font-medium">Target</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const d = depts.find((x) => x.id === (r.department_id ?? r.recommended_department_id));
            const sla = slaInfo({ ...r, status: r.status as Status, ai_severity: r.ai_severity as Severity }, d?.sla_hours);
            return (
              <tr key={r.id} className="border-b transition-colors last:border-0 hover:bg-muted/50">
                <td className="py-3 pr-3"><PriorityPill score={r.effective_priority ?? r.priority_score} /></td>
                <td className="max-w-[320px] px-3 py-3">
                  <Link to="/issues/$id" params={{ id: r.id }} className="font-medium hover:text-primary">
                    <span className="line-clamp-1">{r.title}</span>
                  </Link>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CategoryIcon category={cat(r)} className="size-3" /> {catLabel(cat(r))} · {r.reference_code} · {r.area_name} · {timeAgo(r.created_at)}
                  </div>
                </td>
                <td className="px-3 py-3"><SeverityBadge severity={r.ai_severity as Severity} /></td>
                <td className="px-3 py-3"><StatusBadge status={r.status as Status} /></td>
                <td className="px-3 py-3 text-xs">{r.department_id ? d?.name : <span className="text-muted-foreground">Suggested: {d?.name ?? "—"}</span>}</td>
                <td className="px-3 py-3 font-mono text-xs">{1 + (dups.get(r.id) ?? 0)} · ♥{r.support_count}</td>
                <td className="px-3 py-3 text-xs">
                  {sla.closed ? <span className="text-muted-foreground">Closed</span> : (
                    <span className={sla.overdue ? "font-semibold text-destructive" : sla.pct > 75 ? "text-warning" : "text-muted-foreground"}>
                      {fmtHours(sla.elapsed)} / {fmtHours(sla.target)}{sla.overdue ? " · overdue" : ""}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
