// Duplicate detection: category + geographic proximity + text similarity,
// optionally boosted by an AI photo comparison when one is available.
import type { Category, Status } from "./constants";
import { haversineMeters } from "./geo";

export const DUPLICATE_RADIUS_M = 200;
export const DUPLICATE_THRESHOLD = 0.55;

export interface DuplicateCandidate {
  id: string;
  title: string;
  description: string;
  category: Category;
  lat: number;
  lng: number;
  status: Status;
  is_primary: boolean;
  duplicate_of: string | null;
}

export interface DuplicateMatch {
  primaryId: string;
  candidateId: string;
  distanceM: number;
  textSimilarity: number;
  score: number;
  reason: string;
}

const STOP = new Set(["the", "a", "an", "and", "of", "on", "in", "near", "is", "at", "to", "for", "with", "this", "there"]);

export function tokens(s: string) {
  return new Set(
    s
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((t) => t.length > 2 && !STOP.has(t)),
  );
}

export function jaccard(a: string, b: string) {
  const A = tokens(a);
  const B = tokens(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return inter / (A.size + B.size - inter);
}

export function findDuplicate(
  report: { title: string; description: string; category: Category; lat: number; lng: number },
  candidates: DuplicateCandidate[],
): DuplicateMatch | null {
  let best: DuplicateMatch | null = null;
  for (const c of candidates) {
    if (c.category !== report.category) continue;
    if (["resolved", "rejected", "verified"].includes(c.status)) continue;
    const d = haversineMeters(report.lat, report.lng, c.lat, c.lng);
    if (d > DUPLICATE_RADIUS_M) continue;
    const proximity = 1 - d / DUPLICATE_RADIUS_M;
    const text = jaccard(`${report.title} ${report.description}`, `${c.title} ${c.description}`);
    // Same category inside the radius is already a strong signal.
    const score = 0.35 + 0.45 * proximity + 0.2 * text;
    if (score >= DUPLICATE_THRESHOLD && (!best || score > best.score)) {
      best = {
        primaryId: c.is_primary ? c.id : (c.duplicate_of ?? c.id),
        candidateId: c.id,
        distanceM: Math.round(d),
        textSimilarity: Math.round(text * 100) / 100,
        score: Math.round(score * 100) / 100,
        reason: `Same category, ${Math.round(d)} m away, ${Math.round(text * 100)}% wording overlap`,
      };
    }
  }
  return best;
}
