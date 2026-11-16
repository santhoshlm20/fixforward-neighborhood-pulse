// Explainable priority engine.
// score = severity (max 52) + public impact (max 15) + community reports (max 18) + location context (max 15)
// Each factor is reported separately so authorities can see exactly why an issue ranks where it does.
import type { Category, Severity } from "./constants";

export const SEVERITY_POINTS: Record<Severity, number> = {
  low: 12,
  medium: 26,
  high: 40,
  critical: 52,
};

export const CATEGORY_IMPACT_POINTS: Record<Category, number> = {
  water_leakage: 14,
  pothole: 12,
  damaged_road: 12,
  drainage: 12,
  streetlight: 10,
  garbage: 9,
  public_property: 6,
  other: 5,
};

export const MAX_POINTS = { severity: 52, impact: 15, community: 18, location: 15 } as const;

/** Places where an issue affects more (or more vulnerable) people. English + Tamil keywords. */
export const LOCATION_KEYWORDS: { label: string; words: string[] }[] = [
  { label: "school or college", words: ["school", "college", "university", "பள்ளி", "கல்லூரி"] },
  { label: "hospital or clinic", words: ["hospital", "clinic", "health centre", "மருத்துவமனை"] },
  { label: "busy junction or main road", words: ["junction", "signal", "main road", "highway", "flyover", "சந்திப்பு", "சாலை"] },
  { label: "transit stop", words: ["bus stop", "bus stand", "metro", "railway", "station", "பேருந்து", "நிலையம்"] },
  { label: "market or public gathering place", words: ["market", "temple", "church", "mosque", "park", "beach", "சந்தை", "கோயில்"] },
];

export interface PriorityInput {
  severity: Severity;
  category: Category;
  /** Total reports in the same issue cluster, including this one (>= 1). */
  reportCount: number;
  /** Citizens who pressed "I'm affected too". */
  supportCount: number;
  /** Free text used to detect sensitive locations (title, description, area). */
  locationText: string;
}

export interface PriorityFactor {
  points: number;
  max: number;
  detail: string;
}

export interface PriorityResult {
  score: number;
  factors: {
    severity: PriorityFactor;
    impact: PriorityFactor;
    community: PriorityFactor;
    location: PriorityFactor;
  };
  matchedLocations: string[];
  reason: string;
}

export function matchLocationContext(text: string): string[] {
  const lower = text.toLowerCase();
  return LOCATION_KEYWORDS.filter((g) => g.words.some((w) => lower.includes(w.toLowerCase()))).map(
    (g) => g.label,
  );
}

export function communityPoints(reportCount: number, supportCount: number) {
  const extraReports = Math.max(0, reportCount - 1);
  return Math.min(MAX_POINTS.community, extraReports * 4 + Math.max(0, supportCount) * 2);
}

export function locationPoints(matched: string[]) {
  return Math.min(MAX_POINTS.location, matched.length * 8);
}

export function computePriority(input: PriorityInput): PriorityResult {
  const sev = SEVERITY_POINTS[input.severity];
  const imp = CATEGORY_IMPACT_POINTS[input.category];
  const com = communityPoints(input.reportCount, input.supportCount);
  const matched = matchLocationContext(input.locationText);
  const loc = locationPoints(matched);
  const score = Math.max(0, Math.min(100, sev + imp + com + loc));

  const factors = {
    severity: { points: sev, max: MAX_POINTS.severity, detail: `${cap(input.severity)} severity` },
    impact: {
      points: imp,
      max: MAX_POINTS.impact,
      detail: `Public impact of ${input.category.replace(/_/g, " ")}`,
    },
    community: {
      points: com,
      max: MAX_POINTS.community,
      detail: `${input.reportCount} report${input.reportCount === 1 ? "" : "s"} and ${input.supportCount} supporter${input.supportCount === 1 ? "" : "s"}`,
    },
    location: {
      points: loc,
      max: MAX_POINTS.location,
      detail: matched.length ? `Near ${matched.join(", ")}` : "No sensitive location detected",
    },
  };

  const parts = [
    `${factors.severity.detail} (+${sev})`,
    `${factors.impact.detail} (+${imp})`,
  ];
  if (com > 0) parts.push(`${factors.community.detail} (+${com})`);
  if (loc > 0) parts.push(`${factors.location.detail} (+${loc})`);

  return { score, factors, matchedLocations: matched, reason: parts.join(" · ") };
}

export function priorityBand(score: number): "low" | "medium" | "high" | "critical" {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 40) return "medium";
  return "low";
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
