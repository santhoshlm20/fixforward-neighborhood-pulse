import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid size-9 place-items-center rounded-xl bg-gradient-primary shadow-glow", className)} aria-hidden>
      <svg viewBox="0 0 24 24" className="size-5 text-primary-foreground" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12h9" />
        <path d="M11 6l6 6-6 6" />
        <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    </span>
  );
}

export function Brand({ to = "/", compact = false }: { to?: "/" | "/dashboard"; compact?: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 rounded-lg" aria-label="FixForward AI home">
      <BrandMark />
      {!compact && (
        <span className="font-display text-lg font-semibold tracking-tight">
          FixForward <span className="text-gradient">AI</span>
        </span>
      )}
    </Link>
  );
}
