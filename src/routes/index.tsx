import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Camera, Bot, Layers, Gauge, Building2, BadgeCheck, MapPinned, Users, Timer, Languages, Flame, ShieldCheck, ArrowRight, UserRound, HardHat, Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PublicLayout } from "@/components/app/public-chrome";
import { publicFeedQuery } from "@/lib/queries";
import { useI18n } from "@/lib/i18n";
import { STATUS_FLOW } from "@/lib/civic/constants";
import heroCity from "@/assets/hero-city.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FixForward AI — Report It. Track It. Fix It." },
      { name: "description", content: "Report damaged roads, streetlights, garbage and leaks. AI prioritizes, groups duplicates and routes them to the right department — with verified fixes." },
      { property: "og:title", content: "FixForward AI — Report It. Track It. Fix It." },
      { property: "og:description", content: "AI-powered civic issue reporting, prioritization, routing and verified resolution for cities." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const STEPS = [
  { icon: Camera, title: "Report", body: "Snap a photo, drop a pin, describe it in English or Tamil." },
  { icon: Bot, title: "AI analyzes", body: "Category, severity, duplicates and an explainable priority score." },
  { icon: Building2, title: "Routed & fixed", body: "The right department is assigned and updates progress." },
  { icon: BadgeCheck, title: "Verified", body: "Before/after evidence is verified before the issue closes." },
];

const FEATURES = [
  { icon: Gauge, title: "Explainable priority", body: "Every 0–100 score shows severity, public impact, community reports and location context." },
  { icon: Layers, title: "Duplicate clustering", body: "Nearby reports of the same problem merge into one issue — every citizen voice still counts." },
  { icon: Flame, title: "Hotspot intelligence", body: "See where infrastructure keeps failing and how trends change month to month." },
  { icon: Users, title: "Community voice", body: "Support an existing report instead of filing a duplicate. Impact grows with every voice." },
  { icon: Timer, title: "Smart SLA monitor", body: "Recommended resolution targets, elapsed time and overdue alerts per department." },
  { icon: ShieldCheck, title: "Before & after proof", body: "Repairs close only after evidence is reviewed and verified by the authority." },
  { icon: MapPinned, title: "Live city map", body: "Severity-coded markers, filters and a heat view built on OpenStreetMap." },
  { icon: Languages, title: "English & தமிழ்", body: "Use the interface and submit descriptions in either language." },
];

function Landing() {
  const { t, status } = useI18n();
  const feed = useQuery(publicFeedQuery());
  const rows = feed.data ?? [];
  const primaries = rows.filter((r) => r.is_primary);
  const resolved = primaries.filter((r) => r.status === "resolved" || r.status === "verified").length;
  const stats = [
    { label: "Citizen reports", value: rows.length },
    { label: "Unique issues", value: primaries.length },
    { label: "Fixed & verified", value: resolved },
    { label: "Duplicates merged", value: rows.length - primaries.length },
  ];

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-hero">
        <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:px-6 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <Badge variant="cyan" className="mb-5">
              <Sparkles className="size-3" /> AI-powered civic infrastructure platform
            </Badge>
            <h1 className="text-4xl font-semibold leading-[1.05] md:text-6xl">
              Report It. Track It. <span className="text-gradient">Fix It.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              FixForward AI turns citizen complaints about potholes, dark streets, garbage and leaks into prioritized, routed and verifiable repairs.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="hero" size="xl">
                <Link to="/auth" search={{ mode: "signup" }}>
                  {t("nav.report")} <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/transparency">See city progress</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">No account? Try a one-click demo account on the sign-in page.</p>
          </div>
          <div className="relative">
            <div className="absolute -inset-6 rounded-[2rem] bg-gradient-cyan opacity-20 blur-3xl" aria-hidden />
            <img
              src={heroCity}
              alt="Illustrated city with glowing pins on roads, streetlights, water pipes and drains"
              width={1536}
              height={1152}
              className="relative aspect-[4/3] w-full rounded-[1.75rem] border object-cover shadow-card"
            />
            <div className="absolute -bottom-5 left-4 right-4 flex flex-wrap gap-2 rounded-2xl border bg-card/90 p-3 shadow-card backdrop-blur md:left-8 md:right-auto">
              {STATUS_FLOW.slice(1, 7).map((s, i) => (
                <span key={s} className="inline-flex items-center gap-1.5 text-xs font-medium">
                  {i > 0 && <ArrowRight className="size-3 text-muted-foreground" aria-hidden />}
                  {status(s)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Impact stats */}
      <section className="border-y bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
          <div className="mb-5 flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">Platform impact</h2>
            <Badge variant="warning">{t("common.demoData")} — synthetic sample</Badge>
          </div>
          <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <dt className="text-sm text-muted-foreground">{s.label}</dt>
                <dd className="mt-1 font-display text-4xl font-semibold tabular-nums">{feed.isLoading ? "—" : s.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan">How it works</div>
          <h2 className="mt-2 text-3xl font-semibold md:text-4xl">From complaint to verified repair in four steps</h2>
        </div>
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border bg-gradient-card p-6 shadow-card">
              <div className="flex items-center justify-between">
                <div className="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary">
                  <s.icon className="size-5" />
                </div>
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Features */}
      <section className="border-y bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan">AI capabilities</div>
            <h2 className="mt-2 text-3xl font-semibold md:text-4xl">Intelligence that authorities can explain</h2>
            <p className="mt-3 text-muted-foreground">
              When the AI model is unavailable, analysis runs in a clearly labelled demo mode using rule-based logic — it never pretends a photo was analyzed.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl border bg-card p-5 transition-colors hover:border-primary/50">
                <f.icon className="size-5 text-cyan" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Entry points */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border bg-gradient-card p-8 shadow-card">
            <UserRound className="size-7 text-cyan" />
            <h3 className="mt-4 text-2xl font-semibold">For citizens</h3>
            <p className="mt-2 text-muted-foreground">Report problems in a minute, support issues near you, and get notified until they're fixed.</p>
            <Button asChild variant="hero" className="mt-6">
              <Link to="/auth" search={{ mode: "signup" }}>Start reporting</Link>
            </Button>
          </div>
          <div className="rounded-3xl border bg-gradient-card p-8 shadow-card">
            <div className="flex gap-2">
              <ShieldCheck className="size-7 text-primary" />
              <HardHat className="size-7 text-primary" />
            </div>
            <h3 className="mt-4 text-2xl font-semibold">For authorities & officers</h3>
            <p className="mt-2 text-muted-foreground">A prioritized queue, department workloads, SLA monitoring and evidence-based verification.</p>
            <Button asChild variant="glass" className="mt-6">
              <Link to="/auth">Authority sign in</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 md:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-primary p-10 text-center shadow-glow md:p-14">
          <div className="absolute inset-0 bg-grid opacity-40" aria-hidden />
          <h2 className="relative text-3xl font-semibold text-primary-foreground md:text-4xl">Your street, fixed forward.</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-primary-foreground/80">Join your neighbours in making city infrastructure visible, accountable and repaired.</p>
          <Button asChild size="xl" variant="secondary" className="relative mt-7">
            <Link to="/auth" search={{ mode: "signup" }}>
              {t("nav.getStarted")} <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </PublicLayout>
  );
}
