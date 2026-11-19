import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth, homePathFor } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Brand } from "./brand";
import { LanguageToggle, ThemeToggle } from "./toggles";

export function PublicHeader() {
  const { user, primaryRole } = useAuth();
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/75 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:px-6">
        <Brand />
        <nav className="ml-6 hidden items-center gap-1 text-sm md:flex" aria-label="Site">
          <Link to="/transparency" className="rounded-lg px-3 py-2 text-muted-foreground hover:text-foreground" activeProps={{ className: "text-foreground" }}>
            {t("nav.transparency")}
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <LanguageToggle />
          <ThemeToggle />
          {user ? (
            <Button asChild variant="hero" size="sm" className="ml-2">
              <Link to={homePathFor(primaryRole)}>{t("nav.dashboard")}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm" className="ml-1 hidden sm:inline-flex">
                <Link to="/auth">{t("nav.signIn")}</Link>
              </Button>
              <Button asChild variant="hero" size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>
                  {t("nav.getStarted")}
                </Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4 md:px-6">
        <div className="md:col-span-2">
          <Brand />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Report It. Track It. Fix It. An AI-assisted platform that turns civic complaints into prioritized, trackable and verifiable infrastructure repairs.
          </p>
          <p className="mt-3 max-w-sm text-xs text-muted-foreground">
            Demonstration platform. Sample data is synthetic and actions here are not official government actions.
          </p>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold">Platform</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/auth" className="hover:text-foreground">Citizen sign in</Link></li>
            <li><Link to="/auth" className="hover:text-foreground">Authority sign in</Link></li>
            <li><Link to="/transparency" className="hover:text-foreground">Transparency portal</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold">Map data</div>
          <p className="text-sm text-muted-foreground">Maps © OpenStreetMap contributors.</p>
        </div>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
