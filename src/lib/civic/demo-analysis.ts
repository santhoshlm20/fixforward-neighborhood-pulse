// Demo-mode analysis: deterministic keyword rules. Used when the AI model is
// unavailable. Results are always labelled "demo mode" — it never looks at the photo.
import { CATEGORIES, type Category, type Severity } from "./constants";

const CATEGORY_KEYWORDS: Record<Category, string[]> = {
  pothole: ["pothole", "pot hole", "crater", "hole in road", "குழி"],
  damaged_road: ["crack", "broken road", "damaged road", "road damage", "uneven", "asphalt", "சாலை சேதம்"],
  streetlight: ["streetlight", "street light", "lamp", "light not working", "dark", "bulb", "தெருவிளக்கு", "விளக்கு"],
  garbage: ["garbage", "trash", "waste", "dump", "bin", "litter", "smell", "குப்பை"],
  water_leakage: ["leak", "pipe", "burst", "water supply", "tap", "wastage", "குழாய்", "தண்ணீர்"],
  drainage: ["drain", "sewage", "clog", "blocked", "stagnant", "overflow", "manhole", "கால்வாய்", "சாக்கடை"],
  public_property: ["bench", "park", "railing", "bus shelter", "signboard", "toilet", "wall", "vandal"],
  other: [],
};

const CRITICAL_WORDS = ["accident", "injur", "electric shock", "live wire", "sparking", "sinkhole", "collapsed", "flooded", "flood", "child fell", "விபத்து", "மின்சாரம்"];
const HIGH_WORDS = ["deep", "large", "huge", "dangerous", "burst", "entire street", "whole street", "for weeks", "days", "overflowing", "children", "elderly", "night", "ஆபத்து"];
const LOW_WORDS = ["minor", "small", "slight", "cosmetic", "little"];

export interface DemoAnalysis {
  category: Category;
  severity: Severity;
  confidence: number;
  explanation: string;
}

export function demoAnalyze(input: { title: string; description: string; category: Category }): DemoAnalysis {
  const text = `${input.title} ${input.description}`.toLowerCase();
  let bestCat: Category = input.category;
  let bestHits = 0;
  for (const c of CATEGORIES) {
    const hits = CATEGORY_KEYWORDS[c].filter((k) => text.includes(k.toLowerCase())).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestCat = c;
    }
  }
  // Prefer the citizen's choice when it also has keyword support.
  const citizenHits = CATEGORY_KEYWORDS[input.category].filter((k) => text.includes(k.toLowerCase())).length;
  if (citizenHits > 0 && citizenHits >= bestHits) bestCat = input.category;

  const crit = CRITICAL_WORDS.filter((w) => text.includes(w)).length;
  const high = HIGH_WORDS.filter((w) => text.includes(w)).length;
  const low = LOW_WORDS.filter((w) => text.includes(w)).length;
  const severity: Severity = crit > 0 ? "critical" : high >= 2 ? "high" : high === 1 ? "medium" : low > 0 ? "low" : "medium";

  const confidence = Math.min(0.8, 0.5 + bestHits * 0.1);
  const catNote =
    bestCat === input.category
      ? `matches the category you selected`
      : `keywords suggest "${bestCat.replace(/_/g, " ")}" rather than "${input.category.replace(/_/g, " ")}"`;
  const sevNote =
    crit > 0
      ? "safety-critical words were found (e.g. accident, live wire, flooding)"
      : high > 0
        ? "words indicating size, danger or duration were found"
        : low > 0
          ? "the description mentions a minor problem"
          : "no strong severity signals were found, so medium is assumed";

  return {
    category: bestCat,
    severity,
    confidence,
    explanation: `Demo mode (rule-based keyword matching, not a real AI model; the photo was not analyzed): the description ${catNote}; ${sevNote}.`,
  };
}

export function recommendedActions(category: Category, severity: Severity): string[] {
  const base: Record<Category, string[]> = {
    pothole: ["Barricade or mark the pothole for road users", "Schedule cold-mix patching", "Inspect surrounding surface for spreading damage"],
    damaged_road: ["Inspect the stretch and mark hazards", "Plan resurfacing of the damaged section", "Check drainage that may be weakening the road"],
    streetlight: ["Dispatch electrician to inspect the fixture", "Replace lamp or faulty wiring", "Check neighbouring poles on the same circuit"],
    garbage: ["Send a collection vehicle to clear the waste", "Review pickup frequency for this point", "Consider an additional bin"],
    water_leakage: ["Isolate the valve to stop water loss", "Repair or replace the damaged pipe section", "Test water quality nearby for contamination"],
    drainage: ["Desilt and clear the blockage", "Inspect the drain line downstream", "Schedule pre-monsoon cleaning for the area"],
    public_property: ["Inspect and secure the damaged property", "Repair or replace the damaged item", "Log for vandalism prevention review"],
    other: ["Inspect the reported location", "Route to the appropriate team after inspection"],
  };
  const acts = [...base[category]];
  if (severity === "critical") acts.unshift("Immediate site safety response recommended (within hours)");
  return acts;
}
