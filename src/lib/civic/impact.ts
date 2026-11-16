// Rough public-impact estimate. Always shown with an "estimate" label in the UI.
import type { Category, Severity } from "./constants";

const BASE_PEOPLE_PER_DAY: Record<Category, number> = {
  pothole: 1500,
  damaged_road: 1200,
  streetlight: 600,
  garbage: 400,
  water_leakage: 800,
  drainage: 700,
  public_property: 200,
  other: 150,
};

const SEVERITY_FACTOR: Record<Severity, number> = { low: 0.5, medium: 1, high: 1.6, critical: 2.2 };

const RISKS: Record<Category, string> = {
  pothole: "risk of two-wheeler falls and vehicle damage",
  damaged_road: "slower traffic and accident risk",
  streetlight: "reduced night-time safety for pedestrians",
  garbage: "odour, stray animals and disease-vector risk",
  water_leakage: "drinking-water loss and possible contamination",
  drainage: "waterlogging and mosquito breeding during rain",
  public_property: "unsafe or unusable public space",
  other: "local inconvenience",
};

export type ImpactLevel = "low" | "moderate" | "high" | "severe";

export function estimateImpact(category: Category, severity: Severity, locationMatches: number) {
  const people = Math.round(
    (BASE_PEOPLE_PER_DAY[category] * SEVERITY_FACTOR[severity] * (1 + 0.3 * locationMatches)) / 50,
  ) * 50;
  const level: ImpactLevel =
    people >= 2500 ? "severe" : people >= 1200 ? "high" : people >= 400 ? "moderate" : "low";
  return {
    level,
    peoplePerDay: people,
    text: `Estimated ~${people.toLocaleString("en-IN")} people/day affected; ${RISKS[category]}. (Estimate based on issue type, severity and location keywords — not a measured figure.)`,
  };
}
