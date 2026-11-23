import { Badge } from "@/components/ui/badge";
import { fmtHours } from "@/lib/civic/format";
import type { departmentPerformance } from "@/lib/civic/analytics";
import { cn } from "@/lib/utils";

type Row = ReturnType<typeof departmentPerformance>[number];

export function TrustScoreTable({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-sm">
        <thead>
          <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
            <th className="py-2 pr-3 font-medium">Department</th>
            <th className="px-3 py-2 font-medium">Trust score</th>
            <th className="px-3 py-2 font-medium">Resolution rate</th>
            <th className="px-3 py-2 font-medium">On time</th>
            <th className="px-3 py-2 font-medium">Avg. time</th>
            <th className="px-3 py-2 font-medium">Satisfaction</th>
            <th className="px-3 py-2 font-medium">Open / overdue</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.id} className="border-b last:border-0">
              <td className="py-3 pr-3 font-medium">
                <span className="mr-2 inline-block size-2.5 rounded-full align-middle" style={{ background: d.color ?? "var(--color-primary)" }} aria-hidden />
                {d.name}
              </td>
              <td className="px-3 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-20 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", d.trust >= 75 ? "bg-success" : d.trust >= 55 ? "bg-warning" : "bg-destructive")} style={{ width: `${d.trust}%` }} /></div>
                  <span className="font-mono font-semibold">{d.trust}</span>
                </div>
              </td>
              <td className="px-3 py-3 font-mono">{d.rate}%</td>
              <td className="px-3 py-3 font-mono">{d.resolved ? `${d.onTimePct}%` : "—"}</td>
              <td className="px-3 py-3 font-mono">{d.avgHours != null ? fmtHours(d.avgHours) : "—"}</td>
              <td className="px-3 py-3 font-mono">{d.avgRating != null ? `${d.avgRating.toFixed(1)}/5 (${d.ratings})` : "No ratings"}</td>
              <td className="px-3 py-3">
                <span className="font-mono">{d.open}</span>
                {d.overdue > 0 && <Badge variant="danger" className="ml-2">{d.overdue} overdue</Badge>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">
        Trust score = 40% resolution rate + 30% closed within the recommended target + 30% citizen satisfaction (neutral 60% when unrated). Targets are configurable recommendations, not official deadlines. Individual citizens are never ranked.
      </p>
    </div>
  );
}
