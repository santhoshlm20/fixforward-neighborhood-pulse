// Shared civic domain constants: categories, statuses, departments.
// Pure data — safe to import from both browser and server code.

export const CATEGORIES = [
  "pothole",
  "damaged_road",
  "streetlight",
  "garbage",
  "water_leakage",
  "drainage",
  "public_property",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const STATUSES = [
  "submitted",
  "ai_analyzed",
  "assigned",
  "in_progress",
  "resolution_submitted",
  "verified",
  "resolved",
  "reopened",
  "rejected",
] as const;
export type Status = (typeof STATUSES)[number];

/** The main happy-path pipeline, in order. */
export const STATUS_FLOW: Status[] = [
  "submitted",
  "ai_analyzed",
  "assigned",
  "in_progress",
  "resolution_submitted",
  "verified",
  "resolved",
];

export const OPEN_STATUSES: Status[] = [
  "submitted",
  "ai_analyzed",
  "assigned",
  "in_progress",
  "resolution_submitted",
  "reopened",
];
export const CLOSED_STATUSES: Status[] = ["verified", "resolved", "rejected"];

export function isOpen(status: Status) {
  return OPEN_STATUSES.includes(status);
}

/** Department codes and which categories they handle by default. */
export const DEPARTMENT_FOR_CATEGORY: Record<Category, string> = {
  pothole: "ROADS",
  damaged_road: "ROADS",
  streetlight: "ELEC",
  garbage: "SANI",
  water_leakage: "WATER",
  drainage: "DRAIN",
  public_property: "DRAIN",
  other: "DRAIN",
};

/** Default recommended resolution targets in hours (configurable per department). */
export const DEFAULT_SLA_HOURS: Record<string, number> = {
  ROADS: 72,
  ELEC: 48,
  SANI: 24,
  WATER: 24,
  DRAIN: 72,
};

/** Severity scales the department's recommended target. */
export const SLA_SEVERITY_MULTIPLIER: Record<Severity, number> = {
  critical: 0.33,
  high: 0.66,
  medium: 1,
  low: 1.5,
};

export function recommendedTargetHours(departmentSlaHours: number, severity: Severity) {
  return Math.max(4, Math.round(departmentSlaHours * SLA_SEVERITY_MULTIPLIER[severity]));
}

export const CATEGORY_ICON: Record<Category, string> = {
  pothole: "CircleDot",
  damaged_road: "Construction",
  streetlight: "Lightbulb",
  garbage: "Trash2",
  water_leakage: "Droplets",
  drainage: "Waves",
  public_property: "Landmark",
  other: "HelpCircle",
};

export const DEMO_IMAGE_FOR_CATEGORY: Record<Category, string> = {
  pothole: "/images/demo/pothole.jpg",
  damaged_road: "/images/demo/damaged-road.jpg",
  streetlight: "/images/demo/streetlight.jpg",
  garbage: "/images/demo/garbage.jpg",
  water_leakage: "/images/demo/water-leak.jpg",
  drainage: "/images/demo/drainage.jpg",
  public_property: "/images/demo/public-property.jpg",
  other: "/images/demo/public-property.jpg",
};

/** Default map centre (Chennai) used for demo data and the location picker. */
export const DEFAULT_CENTER: [number, number] = [13.0475, 80.2209];
