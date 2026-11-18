import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import type { Category, Severity, Status } from "@/lib/civic/constants";
import { STATUS_TONE } from "@/lib/civic/format";
import { priorityBand } from "@/lib/civic/priority";
import { CategoryIcon } from "./category-icon";
import { Bot, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: Status }) {
  const { status: label } = useI18n();
  return <Badge variant={STATUS_TONE[status]}>{label(status)}</Badge>;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const { sev } = useI18n();
  return (
    <Badge variant={severity}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {sev(severity)}
    </Badge>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  const { cat } = useI18n();
  return (
    <Badge variant="outline" className="font-medium">
      <CategoryIcon category={category} className="size-3.5" />
      {cat(category)}
    </Badge>
  );
}

export function PriorityPill({ score, className }: { score: number; className?: string }) {
  const band = priorityBand(score);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums",
        band === "critical" && "bg-sev-critical/15 text-sev-critical",
        band === "high" && "bg-sev-high/15 text-sev-high",
        band === "medium" && "bg-sev-medium/15 text-sev-medium",
        band === "low" && "bg-sev-low/15 text-sev-low",
        className,
      )}
      title="Priority score (0–100)"
    >
      P{score}
    </span>
  );
}

export function AiModeBadge({ mode }: { mode: string }) {
  return mode === "ai" ? (
    <Badge variant="cyan">
      <Bot className="size-3" /> AI model
    </Badge>
  ) : (
    <Badge variant="warning" title="Rule-based sample logic — not a real AI model">
      <FlaskConical className="size-3" /> Demo analysis
    </Badge>
  );
}
