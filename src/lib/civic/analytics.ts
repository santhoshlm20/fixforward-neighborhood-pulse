// Pure analytics over issue rows. Used by Civic Insights (staff/citizens) and the public Transparency portal.
import { format, startOfMonth, subMonths } from "date-fns";
import { recommendedTargetHours, type Category, type Severity, type Status } from "./constants";

export interface IssueRow {
  category: Category;
  severity: Severity;
  status: Status;
  priority: number;
  area_name: string | null;
  department_id: string | null;
  is_primary: boolean;
  created_at: string;
  resolved_at: string | null;
}

const DONE: Status[] = ["resolved", "verified"];

export function categoryCounts(rows: IssueRow[]) {
  const m = new Map<Category, number>();
  for (const r of rows) m.set(r.category, (m.get(r.category) ?? 0) + 1);
  return [...m.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count);
}

export function monthlyTrend(rows: IssueRow[], months = 6, now = new Date()) {
  const buckets = Array.from({ length: months }, (_, i) => {
    const d = startOfMonth(subMonths(now, months - 1 - i));
    return { key: format(d, "yyyy-MM"), month: format(d, "MMM"), reported: 0, resolved: 0 };
  });
  const idx = new Map(buckets.map((b, i) => [b.key, i]));
  for (const r of rows) {
    const a = idx.get(format(new Date(r.created_at), "yyyy-MM"));
    if (a != null) buckets[a].reported++;
    if (r.resolved_at) {
      const b = idx.get(format(new Date(r.resolved_at), "yyyy-MM"));
      if (b != null) buckets[b].resolved++;
    }
  }
  return buckets;
}

export function resolutionRate(rows: IssueRow[]) {
  const considered = rows.filter((r) => r.status !== "rejected");
  if (!considered.length) return 0;
  return Math.round((considered.filter((r) => DONE.includes(r.status)).length / considered.length) * 100);
}

export function avgResolutionHours(rows: IssueRow[]) {
  const done = rows.filter((r) => r.resolved_at);
  if (!done.length) return null;
  return done.reduce((s, r) => s + (new Date(r.resolved_at!).getTime() - new Date(r.created_at).getTime()) / 3600000, 0) / done.length;
}

export function areaCounts(rows: IssueRow[]) {
  const m = new Map<string, { total: number; open: number }>();
  for (const r of rows) {
    if (!r.area_name) continue;
    const c = m.get(r.area_name) ?? { total: 0, open: 0 };
    c.total++;
    if (!DONE.includes(r.status) && r.status !== "rejected") c.open++;
    m.set(r.area_name, c);
  }
  return [...m.entries()].map(([area, c]) => ({ area, ...c })).sort((a, b) => b.total - a.total);
}

export interface DeptRef { id: string; name: string; sla_hours: number; color: string | null }
export interface FeedbackSummary { department_id: string; ratings: number; avg_rating: number | null; fixed_pct: number | null }

/**
 * Civic Trust Score (0–100), transparent formula:
 *   40% resolution rate + 30% on-time rate (closed within the recommended target) + 30% citizen satisfaction (avg rating / 5).
 * Satisfaction defaults to neutral (60%) when no ratings exist.
 */
export function departmentPerformance(rows: IssueRow[], depts: DeptRef[], feedback: FeedbackSummary[], now = Date.now()) {
  return depts.map((d) => {
    const mine = rows.filter((r) => r.department_id === d.id && r.is_primary);
    const closed = mine.filter((r) => r.resolved_at);
    const open = mine.filter((r) => !DONE.includes(r.status) && r.status !== "rejected");
    const onTime = closed.filter((r) => (new Date(r.resolved_at!).getTime() - new Date(r.created_at).getTime()) / 3600000 <= recommendedTargetHours(d.sla_hours, r.severity)).length;
    const overdue = open.filter((r) => (now - new Date(r.created_at).getTime()) / 3600000 > recommendedTargetHours(d.sla_hours, r.severity)).length;
    const rate = resolutionRate(mine);
    const onTimePct = closed.length ? Math.round((onTime / closed.length) * 100) : 0;
    const fb = feedback.find((f) => f.department_id === d.id);
    const satisfaction = fb?.avg_rating != null ? Math.round((Number(fb.avg_rating) / 5) * 100) : 60;
    const trust = Math.round(0.4 * rate + 0.3 * onTimePct + 0.3 * satisfaction);
    return {
      id: d.id,
      name: d.name,
      color: d.color,
      sla: d.sla_hours,
      total: mine.length,
      open: open.length,
      resolved: closed.length,
      overdue,
      rate,
      onTimePct,
      avgHours: avgResolutionHours(mine),
      avgRating: fb?.avg_rating != null ? Number(fb.avg_rating) : null,
      ratings: fb?.ratings ?? 0,
      trust,
    };
  });
}
