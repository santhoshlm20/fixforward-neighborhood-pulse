import { formatDistanceToNowStrict, format } from "date-fns";
import { recommendedTargetHours, type Severity, type Status } from "./constants";

export type BadgeTone = "info" | "cyan" | "success" | "warning" | "danger" | "muted" | "low" | "medium" | "high" | "critical";

export const STATUS_TONE: Record<Status, BadgeTone> = {
  submitted: "muted",
  ai_analyzed: "cyan",
  assigned: "info",
  in_progress: "warning",
  resolution_submitted: "cyan",
  verified: "success",
  resolved: "success",
  reopened: "danger",
  rejected: "muted",
};

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return "—";
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
}
export function fmtDate(iso: string | null | undefined, f = "d MMM yyyy, HH:mm") {
  if (!iso) return "—";
  return format(new Date(iso), f);
}
export function hoursBetween(a: string, b?: string | null) {
  return (new Date(b ?? Date.now()).getTime() - new Date(a).getTime()) / 3600000;
}
export function fmtHours(h: number) {
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${Math.round(h)} h`;
  return `${(h / 24).toFixed(1)} days`;
}

/** SLA status for an issue. Targets are configurable recommendations, not official deadlines. */
export function slaInfo(r: { created_at: string; resolved_at: string | null; status: Status; ai_severity: Severity }, deptSlaHours: number | null | undefined) {
  const target = recommendedTargetHours(deptSlaHours ?? 72, r.ai_severity);
  const closed = r.status === "resolved" || r.status === "verified" || r.status === "rejected";
  const elapsed = hoursBetween(r.created_at, closed ? (r.resolved_at ?? undefined) : undefined);
  return { target, elapsed, overdue: !closed && elapsed > target, closed, pct: Math.min(100, (elapsed / target) * 100) };
}
