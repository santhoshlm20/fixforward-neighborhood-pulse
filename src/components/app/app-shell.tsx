import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, PlusCircle, FileText, Map, Bot, BarChart3, Globe2, Settings, ShieldCheck, Building2, HardHat, Menu, LogOut, User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { LanguageToggle, ThemeToggle } from "./toggles";
import { NotificationsBell } from "./notifications-bell";

type NavItem = { to: string; key: TKey; icon: typeof Map; exact?: boolean };

const CITIZEN: NavItem[] = [
  { to: "/dashboard", key: "nav.dashboard", icon: LayoutDashboard },
  { to: "/report", key: "nav.report", icon: PlusCircle },
  { to: "/reports", key: "nav.myReports", icon: FileText },
  { to: "/map", key: "nav.map", icon: Map },
  { to: "/assistant", key: "nav.assistant", icon: Bot },
];
const ADMIN: NavItem[] = [
  { to: "/admin", key: "nav.admin", icon: ShieldCheck, exact: true },
  { to: "/admin/departments", key: "nav.departments", icon: Building2 },
];
const OFFICER: NavItem[] = [{ to: "/officer", key: "nav.officer", icon: HardHat }];
const SHARED: NavItem[] = [
  { to: "/insights", key: "nav.insights", icon: BarChart3 },
  { to: "/transparency", key: "nav.transparency", icon: Globe2 },
  { to: "/settings", key: "nav.settings", icon: Settings },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const { isAdmin, isOfficer } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const sections: { label: string; items: NavItem[] }[] = [];
  if (isAdmin) sections.push({ label: "Authority", items: [...ADMIN, ...OFFICER] });
  else if (isOfficer) sections.push({ label: "Department", items: OFFICER });
  sections.push({ label: isAdmin || isOfficer ? "Citizen view" : "Citizen", items: CITIZEN });
  sections.push({ label: "City", items: SHARED });

  return (
    <nav className="flex flex-col gap-5" aria-label="Main">
      {sections.map((s) => (
        <div key={s.label}>
          <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{s.label}</div>
          <ul className="flex flex-col gap-0.5">
            {s.items.map((i) => {
              const active = i.exact ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + "/");
              const Icon = i.icon;
              return (
                <li key={i.to}>
                  <Link
                    to={i.to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      active && "bg-sidebar-accent text-sidebar-accent-foreground shadow-soft",
                    )}
                  >
                    <Icon className={cn("size-4", active && "text-cyan")} />
                    {t(i.key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { user, profile, primaryRole } = useAuth();
  const { t } = useI18n();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const roleLabel = primaryRole === "admin" ? "Authority admin" : primaryRole === "officer" ? "Department officer" : "Citizen";

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar px-4 py-5 lg:flex">
        <div className="mb-7 px-1">
          <Brand to="/dashboard" />
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <Button asChild variant="hero" className="mt-4 w-full">
          <Link to="/report">
            <PlusCircle /> {t("dash.quickReport")}
          </Link>
        </Button>
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-sidebar p-5">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="mb-6">
            <Brand to="/dashboard" />
          </div>
          <NavLinks onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/80 px-4 backdrop-blur md:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <div className="lg:hidden">
            <Brand to="/dashboard" compact />
          </div>
          <div className="ml-auto flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
            <NotificationsBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="ml-1 gap-2 px-2" aria-label="Account menu">
                  <span className="grid size-8 place-items-center rounded-full bg-gradient-cyan text-xs font-bold text-cyan-foreground">
                    {(profile?.full_name || user?.email || "?").slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-36 truncate text-left text-sm md:block">{profile?.full_name || user?.email}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-1">
                  <div className="truncate text-sm">{profile?.full_name || "Account"}</div>
                  <div className="truncate text-xs font-normal text-muted-foreground">{user?.email}</div>
                  <Badge variant="info">{roleLabel}</Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings">
                    <UserIcon /> {t("nav.settings")}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={signOut}>
                  <LogOut /> {t("nav.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-8">{children}</main>
      </div>
    </div>
  );
}
