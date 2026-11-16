import { describe, expect, it } from "vitest";
import { computePriority } from "./priority";
import { findDuplicate } from "./duplicates";
import { demoAnalyze } from "./demo-analysis";
import { recommendedTargetHours, DEPARTMENT_FOR_CATEGORY } from "./constants";

describe("priority engine", () => {
  it("scores a lone medium garbage report with no context at 35", () => {
    const r = computePriority({ severity: "medium", category: "garbage", reportCount: 1, supportCount: 0, locationText: "Street 4" });
    expect(r.score).toBe(26 + 9);
  });

  it("adds 4 points per extra report and 2 per supporter, capped at 18", () => {
    expect(computePriority({ severity: "low", category: "other", reportCount: 3, supportCount: 1, locationText: "" }).factors.community.points).toBe(10);
    expect(computePriority({ severity: "low", category: "other", reportCount: 10, supportCount: 10, locationText: "" }).factors.community.points).toBe(18);
  });

  it("adds location points near a school (English or Tamil)", () => {
    expect(computePriority({ severity: "low", category: "other", reportCount: 1, supportCount: 0, locationText: "near the school gate" }).factors.location.points).toBe(8);
    expect(computePriority({ severity: "low", category: "other", reportCount: 1, supportCount: 0, locationText: "பள்ளி அருகில்" }).factors.location.points).toBe(8);
  });

  it("caps each factor at its maximum and never exceeds 100", () => {
    const r = computePriority({ severity: "critical", category: "water_leakage", reportCount: 20, supportCount: 50, locationText: "school hospital junction metro market" });
    expect(r.score).toBe(52 + 14 + 18 + 15);
  });
});

describe("duplicate detection", () => {
  const base = { id: "a", title: "Deep pothole", description: "Deep pothole near bus stop", category: "pothole" as const, status: "assigned" as const, is_primary: true, duplicate_of: null };
  it("links same-category reports within 200 m", () => {
    const m = findDuplicate({ title: "Pothole", description: "big pothole near bus stop", category: "pothole", lat: 13.0001, lng: 80.0001 }, [{ ...base, lat: 13, lng: 80 }]);
    expect(m?.primaryId).toBe("a");
  });
  it("ignores reports more than 200 m away", () => {
    const m = findDuplicate({ title: "Pothole", description: "pothole", category: "pothole", lat: 13.003, lng: 80 }, [{ ...base, lat: 13, lng: 80 }]);
    expect(m).toBeNull();
  });
  it("ignores different categories and resolved issues", () => {
    expect(findDuplicate({ title: "x", description: "y", category: "garbage", lat: 13, lng: 80 }, [{ ...base, lat: 13, lng: 80 }])).toBeNull();
    expect(findDuplicate({ title: "x", description: "y", category: "pothole", lat: 13, lng: 80 }, [{ ...base, status: "resolved", lat: 13, lng: 80 }])).toBeNull();
  });
});

describe("demo analysis and routing", () => {
  it("flags live wires as critical", () => {
    expect(demoAnalyze({ title: "Pole", description: "live wire hanging from the street light pole", category: "streetlight" }).severity).toBe("critical");
  });
  it("routes water leakage to Water Supply and potholes to Roads", () => {
    expect(DEPARTMENT_FOR_CATEGORY.water_leakage).toBe("WATER");
    expect(DEPARTMENT_FOR_CATEGORY.pothole).toBe("ROADS");
  });
  it("shortens the recommended target for critical issues", () => {
    expect(recommendedTargetHours(72, "critical")).toBe(24);
    expect(recommendedTargetHours(24, "low")).toBe(36);
  });
});
