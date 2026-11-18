import { lazy, Suspense } from "react";
import { ClientOnly, useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MapIssue } from "./map-types";

const Inner = lazy(() => import("./issue-map-inner"));

export function IssueMap({ issues, mode = "markers", className, linkable = true }: { issues: MapIssue[]; mode?: "markers" | "hotspots"; className?: string; linkable?: boolean }) {
  const navigate = useNavigate();
  const { status, cat } = useI18n();
  const fallback = <div className={cn("animate-pulse rounded-2xl bg-muted", className)} />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <Inner
          issues={issues}
          mode={mode}
          className={cn("overflow-hidden rounded-2xl border", className)}
          labels={{ status, category: cat, open: "Open issue →" }}
          onOpen={linkable ? (id) => navigate({ to: "/issues/$id", params: { id } }) : undefined}
        />
      </Suspense>
    </ClientOnly>
  );
}

export function MapLegend() {
  const { sev } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {(["low", "medium", "high", "critical"] as const).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className="ff-marker" data-sev={s} style={{ width: 12, height: 12, borderWidth: 1, animation: "none" }} />
          {sev(s)}
        </span>
      ))}
      <span>· number = priority · faded = closed</span>
    </div>
  );
}
