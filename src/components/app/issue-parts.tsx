import { Link } from "@tanstack/react-router";
import { Check, MapPin, Users, Layers, X, RotateCcw } from "lucide-react";
import type { Report, HistoryRow } from "@/lib/queries";
import type { Category, Severity, Status } from "@/lib/civic/constants";
import { STATUS_FLOW } from "@/lib/civic/constants";
import { MAX_POINTS } from "@/lib/civic/priority";
import { fmtDate, timeAgo } from "@/lib/civic/format";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CategoryBadge, PriorityPill, SeverityBadge, StatusBadge } from "./badges";
import { MediaImage } from "./media-image";
import type { MapIssue } from "./map-types";

export const cat = (r: Pick<Report, "ai_category" | "category">) => (r.ai_category ?? r.category) as Category;

export function toMapIssue(r: Report, dupCount = 0): MapIssue {
  return {
    id: r.id,
    lat: r.lat,
    lng: r.lng,
    title: r.title,
    ref: r.reference_code,
    category: cat(r),
    severity: r.ai_severity as Severity,
    status: r.status as Status,
    priority: r.effective_priority ?? r.priority_score,
    area: r.area_name,
    supporters: r.support_count,
    reports: 1 + dupCount,
  };
}

/** Count duplicates per primary id. */
export function duplicateCounts(reports: Report[]) {
  const m = new Map<string, number>();
  for (const r of reports) if (r.duplicate_of) m.set(r.duplicate_of, (m.get(r.duplicate_of) ?? 0) + 1);
  return m;
}

export function ReportRow({ r, dupCount = 0, showReporterHint = false }: { r: Report; dupCount?: number; showReporterHint?: boolean }) {
  return (
    <Link
      to="/issues/$id"
      params={{ id: r.id }}
      className="group flex gap-4 rounded-xl border bg-card p-3 transition-all hover:border-primary/50 hover:shadow-soft"
    >
      <MediaImage path={r.image_url} alt={r.title} className="size-20 shrink-0 rounded-lg md:size-24" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">{r.reference_code}</span>
          <StatusBadge status={r.status as Status} />
          {!r.is_primary && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Layers className="size-3" /> linked duplicate
            </span>
          )}
        </div>
        <div className="mt-1 line-clamp-1 font-semibold group-hover:text-primary">{r.title}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <CategoryBadge category={cat(r)} />
          <SeverityBadge severity={r.ai_severity as Severity} />
          {r.area_name && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3" /> {r.area_name}
            </span>
          )}
          {(dupCount > 0 || r.support_count > 0) && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Users className="size-3" /> {1 + dupCount} report{dupCount ? "s" : ""} · {r.support_count} supporter{r.support_count === 1 ? "" : "s"}
            </span>
          )}
          {showReporterHint && r.is_demo && <span className="text-xs text-warning">demo</span>}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between">
        <PriorityPill score={r.effective_priority ?? r.priority_score} />
        <span className="text-xs text-muted-foreground">{timeAgo(r.created_at)}</span>
      </div>
    </Link>
  );
}

type Factor = { points: number; max: number; detail: string };

export function PriorityBreakdown({ r }: { r: Report }) {
  const f = (r.priority_factors ?? {}) as Record<string, Factor>;
  const rows: [string, Factor | undefined, number][] = [
    ["Severity", f.severity, MAX_POINTS.severity],
    ["Public impact", f.impact, MAX_POINTS.impact],
    ["Community reports", f.community, MAX_POINTS.community],
    ["Location context", f.location, MAX_POINTS.location],
  ];
  const score = r.effective_priority ?? r.priority_score;
  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="font-display text-5xl font-semibold tabular-nums">{score}</div>
        <div className="pb-1.5 text-sm text-muted-foreground">/ 100</div>
        {r.priority_override != null && (
          <span className="mb-2 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning">
            Adjusted from {r.priority_score}
          </span>
        )}
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-gradient-cyan transition-all" style={{ width: `${score}%` }} />
      </div>
      <ul className="mt-5 space-y-3">
        {rows.map(([label, v, max]) => (
          <li key={label}>
            <div className="flex justify-between text-xs">
              <span className="font-medium">{label}</span>
              <span className="font-mono text-muted-foreground">
                +{v?.points ?? 0} / {max}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${((v?.points ?? 0) / max) * 100}%` }} />
            </div>
            {v?.detail && <div className="mt-0.5 text-xs text-muted-foreground">{v.detail}</div>}
          </li>
        ))}
      </ul>
      {r.priority_override_reason && (
        <p className="mt-4 rounded-lg bg-warning/10 p-3 text-xs">
          <strong>Admin adjustment:</strong> {r.priority_override_reason}
        </p>
      )}
    </div>
  );
}

export function StatusPipeline({ status }: { status: Status }) {
  const { status: label } = useI18n();
  const special = status === "reopened" || status === "rejected";
  const idx = STATUS_FLOW.indexOf(status);
  return (
    <div>
      <ol className="flex flex-wrap items-center gap-y-3" aria-label="Workflow progress">
        {STATUS_FLOW.map((s, i) => {
          const done = !special && i <= idx;
          const current = !special && i === idx;
          return (
            <li key={s} className="flex items-center">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-full border text-[11px] font-bold",
                    done ? "border-transparent bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    current && "animate-pulse-ring bg-cyan text-cyan-foreground",
                  )}
                  aria-current={current ? "step" : undefined}
                >
                  {done && !current ? <Check className="size-3.5" /> : i + 1}
                </span>
                <span className={cn("text-xs", done ? "font-semibold" : "text-muted-foreground")}>{label(s)}</span>
              </div>
              {i < STATUS_FLOW.length - 1 && <span className={cn("mx-2 h-px w-4 md:w-6", done && i < idx ? "bg-primary" : "bg-border")} />}
            </li>
          );
        })}
      </ol>
      {special && (
        <div className={cn("mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold", status === "reopened" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground")}>
          {status === "reopened" ? <RotateCcw className="size-3.5" /> : <X className="size-3.5" />} {label(status)}
        </div>
      )}
    </div>
  );
}

export function HistoryTimeline({ rows }: { rows: HistoryRow[] }) {
  const { status } = useI18n();
  if (!rows.length) return <p className="text-sm text-muted-foreground">No history yet.</p>;
  return (
    <ol className="relative space-y-5 border-l pl-5">
      {rows.map((h) => (
        <li key={h.id} className="relative">
          <span
            className={cn(
              "absolute -left-[26px] top-1 size-3 rounded-full border-2 border-background",
              h.kind === "priority" ? "bg-warning" : h.to_status === "reopened" || h.to_status === "rejected" ? "bg-destructive" : "bg-primary",
            )}
            aria-hidden
          />
          <div className="text-sm font-semibold">
            {h.kind === "priority" ? "Priority adjusted" : h.to_status ? status(h.to_status as Status) : "Update"}
          </div>
          {h.note && <p className="mt-0.5 text-sm text-muted-foreground">{h.note}</p>}
          <div className="mt-1 text-xs text-muted-foreground">
            {h.actor_label ?? "System"} · {fmtDate(h.created_at)}
          </div>
        </li>
      ))}
    </ol>
  );
}
