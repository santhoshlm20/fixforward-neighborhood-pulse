import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PageHeader, Panel } from "@/components/app/page";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n, type Lang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Profile & settings — FixForward AI" }, { name: "description", content: "Manage your profile, language and appearance." }] }),
  component: SettingsPage,
});

const schema = z.object({
  full_name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().max(20).regex(/^[0-9+\-\s]*$/, "Digits, spaces, + and - only").optional(),
  ward: z.string().trim().max(80).optional(),
});

function SettingsPage() {
  const { user, profile, roles, refresh, officer } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [form, setForm] = useState({ full_name: "", phone: "", ward: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name ?? "", phone: profile.phone ?? "", ward: profile.ward ?? "" });
  }, [profile]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const p = schema.safeParse(form);
    if (!p.success) return setErr(Object.fromEntries(p.error.issues.map((i) => [i.path[0], i.message])));
    setErr({});
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ ...p.data, preferred_language: lang, updated_at: new Date().toISOString() }).eq("id", user!.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    refresh();
  }

  async function chooseLang(l: Lang) {
    setLang(l);
    await supabase.from("profiles").update({ preferred_language: l }).eq("id", user!.id);
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title={t("nav.settings")} subtitle="Your details are only visible to you and to authorized staff handling your reports." />
      <div className="space-y-6">
        <Panel title="Profile">
          <form onSubmit={save} className="grid gap-4 md:grid-cols-2" noValidate>
            <div className="md:col-span-2">
              <Label htmlFor="fn">Full name</Label>
              <Input id="fn" className="mt-1.5" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              {err.full_name && <p className="mt-1 text-xs text-destructive">{err.full_name}</p>}
            </div>
            <div>
              <Label htmlFor="ph">Phone (optional)</Label>
              <Input id="ph" className="mt-1.5" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              {err.phone && <p className="mt-1 text-xs text-destructive">{err.phone}</p>}
            </div>
            <div>
              <Label htmlFor="wd">Ward / area (optional)</Label>
              <Input id="wd" className="mt-1.5" value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} />
            </div>
            <div className="flex items-center justify-between gap-3 md:col-span-2">
              <div className="text-xs text-muted-foreground">Signed in as {user?.email}</div>
              <Button type="submit" variant="hero" disabled={busy}>{busy && <Loader2 className="animate-spin" />} {t("common.save")}</Button>
            </div>
          </form>
        </Panel>
        <Panel title="Preferences">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-medium">{t("settings.language")}</div>
                <div className="text-sm text-muted-foreground">Interface language. You can write report descriptions in either language.</div>
              </div>
              <div className="flex gap-2">
                <Button variant={lang === "en" ? "default" : "outline"} size="sm" onClick={() => chooseLang("en")}>English</Button>
                <Button variant={lang === "ta" ? "default" : "outline"} size="sm" onClick={() => chooseLang("ta")}>தமிழ்</Button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-medium">{t("settings.theme")}</div>
                <div className="text-sm text-muted-foreground">Currently {theme} mode.</div>
              </div>
              <Button variant="outline" size="sm" onClick={toggle}>Switch to {theme === "dark" ? "light" : "dark"}</Button>
            </div>
          </div>
        </Panel>
        <Panel title="Access">
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => <Badge key={r} variant="info">{r}</Badge>)}
          </div>
          {officer && <p className="mt-3 text-sm text-muted-foreground">Linked officer profile: {officer.full_name}</p>}
          <p className="mt-3 text-xs text-muted-foreground">Roles are managed by administrators and cannot be changed here.</p>
        </Panel>
      </div>
    </div>
  );
}
