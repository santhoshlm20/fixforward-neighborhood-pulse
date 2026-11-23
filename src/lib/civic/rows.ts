import type { Category, Severity, Status } from "./constants";
import type { IssueRow } from "./analytics";
import type { PublicIssue, Report } from "@/lib/queries";

export const reportToRow = (r: Report): IssueRow => ({
  category: (r.ai_category ?? r.category) as Category,
  severity: r.ai_severity as Severity,
  status: r.status as Status,
  priority: r.effective_priority ?? r.priority_score,
  area_name: r.area_name,
  department_id: r.department_id,
  is_primary: r.is_primary,
  created_at: r.created_at,
  resolved_at: r.resolved_at,
});

export const publicToRow = (r: PublicIssue): IssueRow => ({
  category: r.category as Category,
  severity: r.severity as Severity,
  status: r.status as Status,
  priority: r.priority,
  area_name: r.area_name,
  department_id: r.department_id,
  is_primary: r.is_primary,
  created_at: r.created_at,
  resolved_at: r.resolved_at,
});
