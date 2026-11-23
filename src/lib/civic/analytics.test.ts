import { describe, expect, it } from "vitest";
import { departmentPerformance, resolutionRate, monthlyTrend, type IssueRow } from "./analytics";

const base: IssueRow = { category: "pothole", severity: "medium", status: "resolved", priority: 50, area_name: "A", department_id: "d1", is_primary: true, created_at: "2026-11-01T00:00:00Z", resolved_at: "2026-11-02T00:00:00Z" };

describe("civic analytics", () => {
  it("excludes rejected issues from the resolution rate", () => {
    expect(resolutionRate([base, { ...base, status: "in_progress", resolved_at: null }, { ...base, status: "rejected", resolved_at: null }])).toBe(50);
  });
  it("computes trust score as 40% resolution + 30% on-time + 30% satisfaction", () => {
    const [d] = departmentPerformance([base], [{ id: "d1", name: "Roads", sla_hours: 72, color: null }], [{ department_id: "d1", ratings: 1, avg_rating: 4, fixed_pct: 100 }]);
    // 100% resolved, 24h <= 72h target so 100% on time, 4/5 = 80% satisfaction
    expect(d.trust).toBe(Math.round(0.4 * 100 + 0.3 * 100 + 0.3 * 80));
  });
  it("buckets reports by month", () => {
    const t = monthlyTrend([base], 2, new Date("2026-11-15T00:00:00Z"));
    expect(t.at(-1)?.reported).toBe(1);
  });
});
