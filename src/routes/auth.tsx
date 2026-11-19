import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, ShieldCheck, HardHat, UserRound, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth, homePathFor, type Role } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { ensureDemoAccount } from "@/lib/demo.functions";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, type DemoRole } from "@/lib/demo-accounts";
import { Brand } from "@/components/app/brand";
import { LanguageToggle, ThemeToggle } from "@/components/app/toggles";
import heroCity from "@/assets/hero-city.jpg";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signin" | "signup"; redirect?: string } => ({
    mode: s.mode === "signup" ? "signup" : s.mode === "signin" ? "signin" : undefined,
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — FixForward AI" },
      { name: "description", content: "Sign in or create a FixForward AI account to report and track civic issues, or try a demo account." },
      { property: "og:title", content: "Sign in — FixForward AI" },
      { property: "og:description", content: "Sign in or create an account to report and track civic issues in your city." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({ email: z.string().trim().email("Enter a valid email"), password: z.string().min(1, "Enter your password") });
const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

function safeRedirect(r?: string) {
  if (!r) return null;
  try {
    const u = new URL(r, window.location.origin);
    if (u.origin !== window.location.origin || u.pathname.startsWith("/auth")) return null;
    return u.pathname + u.search;
  } catch {
    return null;
  }
}

async function rolesFor(userId: string): Promise<Role> {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  const r = (data ?? []).map((x) => x.role);
  return r.includes("admin") ? "admin" : r.includes("officer") ? "officer" : "citizen";
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready, primaryRole } = useAuth();
  const { lang } = useI18n();
  const [tab, setTab] = useState<"signin" | "signup">(search.mode === "signup" ? "signup" : "signin");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentTo, setSentTo] = useState<string | null>(null);
  const demo = useServerFn(ensureDemoAccount);

  useEffect(() => {
    if (ready && user) {
      const dest = safeRedirect(search.redirect) ?? homePathFor(primaryRole);
      navigate({ to: dest, replace: true });
    }
  }, [ready, user, primaryRole, navigate, search.redirect]);

  async function goHome(userId: string) {
    const dest = safeRedirect(search.redirect) ?? homePathFor(await rolesFor(userId));
    navigate({ to: dest, replace: true });
  }

  async function onSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signInSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
    setErrors({});
    setBusy("signin");
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(null);
    if (error) return toast.error(error.message === "Invalid login credentials" ? "Email or password is incorrect." : error.message);
    toast.success("Signed in");
    await goHome(data.user.id);
  }

  async function onSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = signUpSchema.safeParse({ fullName: fd.get("fullName"), email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
    setErrors({});
    setBusy("signup");
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: parsed.data.fullName, preferred_language: lang } },
    });
    setBusy(null);
    if (error) return toast.error(error.message);
    if (data.session) {
      toast.success("Account created");
      await goHome(data.session.user.id);
    } else setSentTo(parsed.data.email);
  }

  async function onGoogle() {
    setBusy("google");
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/auth" });
    if (res.error) {
      setBusy(null);
      toast.error("Google sign-in failed. Please try again.");
      return;
    }
    if (res.redirected) return;
    const { data } = await supabase.auth.getUser();
    setBusy(null);
    if (data.user) await goHome(data.user.id);
  }

  async function onDemo(role: DemoRole) {
    setBusy(`demo-${role}`);
    try {
      await demo({ data: { role } });
      const { data, error } = await supabase.auth.signInWithPassword({ email: DEMO_ACCOUNTS[role].email, password: DEMO_PASSWORD });
      if (error) throw error;
      toast.success(`Signed in as demo ${role}`, { description: "You are using synthetic demo data." });
      await goHome(data.user.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not open the demo account");
    } finally {
      setBusy(null);
    }
  }

  const err = (k: string) => errors[k] && <p className="mt-1 text-xs text-destructive">{errors[k]}</p>;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src={heroCity} alt="Illustrated smart city with highlighted infrastructure points" className="absolute inset-0 size-full object-cover" width={1536} height={1152} />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        <div className="absolute bottom-0 p-10">
          <h2 className="max-w-md text-3xl font-semibold">Every report becomes a tracked, verified repair.</h2>
          <p className="mt-3 max-w-md text-muted-foreground">AI triage, duplicate grouping, explainable priority and before/after proof — in one place.</p>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between p-5">
          <Brand />
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-12">
          {sentTo ? (
            <div className="rounded-2xl border bg-gradient-card p-8 text-center shadow-card">
              <MailCheck className="mx-auto size-10 text-cyan" />
              <h1 className="mt-4 text-xl font-semibold">Check your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                We sent a confirmation link to <strong className="text-foreground">{sentTo}</strong>. Open it to activate your account, then sign in.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => { setSentTo(null); setTab("signin"); }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold">{tab === "signin" ? "Welcome back" : "Create your account"}</h1>
              <p className="mt-1 text-sm text-muted-foreground">Report civic issues and follow them until they're fixed.</p>

              <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")} className="mt-6">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin">Sign in</TabsTrigger>
                  <TabsTrigger value="signup">Sign up</TabsTrigger>
                </TabsList>
                <TabsContent value="signin">
                  <form onSubmit={onSignIn} className="mt-4 space-y-4" noValidate>
                    <div>
                      <Label htmlFor="si-email">Email</Label>
                      <Input id="si-email" name="email" type="email" autoComplete="email" className="mt-1.5" />
                      {err("email")}
                    </div>
                    <div>
                      <Label htmlFor="si-pass">Password</Label>
                      <Input id="si-pass" name="password" type="password" autoComplete="current-password" className="mt-1.5" />
                      {err("password")}
                    </div>
                    <Button type="submit" variant="hero" className="w-full" disabled={!!busy}>
                      {busy === "signin" && <Loader2 className="animate-spin" />} Sign in
                    </Button>
                  </form>
                </TabsContent>
                <TabsContent value="signup">
                  <form onSubmit={onSignUp} className="mt-4 space-y-4" noValidate>
                    <div>
                      <Label htmlFor="su-name">Full name</Label>
                      <Input id="su-name" name="fullName" autoComplete="name" className="mt-1.5" />
                      {err("fullName")}
                    </div>
                    <div>
                      <Label htmlFor="su-email">Email</Label>
                      <Input id="su-email" name="email" type="email" autoComplete="email" className="mt-1.5" />
                      {err("email")}
                    </div>
                    <div>
                      <Label htmlFor="su-pass">Password</Label>
                      <Input id="su-pass" name="password" type="password" autoComplete="new-password" className="mt-1.5" />
                      {err("password")}
                    </div>
                    <p className="text-xs text-muted-foreground">New accounts are citizen accounts. Authority and officer access is granted by an administrator.</p>
                    <Button type="submit" variant="hero" className="w-full" disabled={!!busy}>
                      {busy === "signup" && <Loader2 className="animate-spin" />} Create account
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>

              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
              </div>
              <GoogleButton onClick={onGoogle} busy={busy === "google"} disabled={!!busy} />

              <div className="mt-8 rounded-2xl border border-cyan/30 bg-cyan/5 p-4">
                <div className="text-sm font-semibold">Try a demo account</div>
                <p className="mt-0.5 text-xs text-muted-foreground">One click, no sign-up. Uses synthetic data — nothing here is a real government action.</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {([
                    ["citizen", "Citizen", UserRound],
                    ["admin", "Authority", ShieldCheck],
                    ["officer", "Officer", HardHat],
                  ] as const).map(([role, label, Icon]) => (
                    <Button key={role} variant="glass" onClick={() => onDemo(role)} disabled={!!busy} className="justify-start sm:justify-center">
                      {busy === `demo-${role}` ? <Loader2 className="animate-spin" /> : <Icon />} {label}
                    </Button>
                  ))}
                </div>
              </div>
              <p className="mt-6 text-center text-xs text-muted-foreground">
                <Link to="/" className="hover:text-foreground">← Back to home</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function GoogleButton({ onClick, busy, disabled }: { onClick: () => void; busy: boolean; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="google-btn flex h-11 w-full items-center justify-center gap-2.5 rounded-lg px-3 text-sm font-medium disabled:opacity-60"
    >
      {busy ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      )}
      Continue with Google
    </button>
  );
}
