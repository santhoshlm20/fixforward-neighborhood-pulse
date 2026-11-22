import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { Camera, ImagePlus, Loader2, LocateFixed, ArrowLeft, ArrowRight, CheckCircle2, Bot, FlaskConical, Layers, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel } from "@/components/app/page";
import { LocationPicker } from "@/components/app/location-picker";
import { CategoryIcon } from "@/components/app/category-icon";
import { PriorityPill, SeverityBadge } from "@/components/app/badges";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { uploadMedia } from "@/lib/media";
import { submitReport } from "@/lib/reports.functions";
import { CATEGORIES, DEFAULT_CENTER, type Category, type Severity } from "@/lib/civic/constants";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [{ title: "Report an issue — FixForward AI" }, { name: "description", content: "Report a pothole, broken streetlight, garbage, leak or drainage problem." }] }),
  component: ReportPage,
});

type Result = Awaited<ReturnType<typeof submitReport>>;

function ReportPage() {
  const { user } = useAuth();
  const { t, cat, lang } = useI18n();
  const submit = useServerFn(submitReport);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [observedAt, setObservedAt] = useState(() => format(new Date(), "yyyy-MM-dd'T'HH:mm"));
  const [notes, setNotes] = useState("");
  const [pos, setPos] = useState<[number, number]>(DEFAULT_CENTER);
  const [pinned, setPinned] = useState(false);
  const [area, setArea] = useState("");
  const [gpsBusy, setGpsBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<null | "upload" | "analyze">(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Suggest an area name from OpenStreetMap when the pin moves (best effort).
  useEffect(() => {
    if (!pinned) return;
    const ctl = new AbortController();
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&zoom=16&lat=${pos[0]}&lon=${pos[1]}`, { signal: ctl.signal, headers: { "Accept-Language": lang } });
        const j = await r.json();
        const a = j.address ?? {};
        const name = [a.road, a.suburb ?? a.neighbourhood ?? a.city_district].filter(Boolean).join(", ");
        if (name) setArea((cur) => (cur ? cur : name));
      } catch {
        /* optional */
      }
    }, 700);
    return () => { clearTimeout(id); ctl.abort(); };
  }, [pos, pinned, lang]);

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Please choose an image file.");
    if (f.size > 8 * 1024 * 1024) return toast.error("Image must be 8 MB or smaller.");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function useGps() {
    if (!("geolocation" in navigator)) return toast.error("Location is not available on this device.");
    setGpsBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos([p.coords.latitude, p.coords.longitude]); setPinned(true); setGpsBusy(false); toast.success("Location set from GPS"); },
      () => { setGpsBusy(false); toast.error("Couldn't get your location. Place the pin on the map instead."); },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (title.trim().length < 4) e.title = "Title must be at least 4 characters";
      if (title.trim().length > 140) e.title = "Keep the title under 140 characters";
      if (description.trim().length < 10) e.description = "Please describe the issue in at least 10 characters";
      if (description.length > 2000) e.description = "Keep it under 2000 characters";
      if (!category) e.category = "Choose a category";
      if (!observedAt || new Date(observedAt).getTime() > Date.now() + 5 * 60000) e.observedAt = "Date can't be in the future";
      if (notes.length > 1000) e.notes = "Keep notes under 1000 characters";
    }
    if (s === 2 && !pinned) e.location = "Place the pin on the map or use your location";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function next() {
    if (validate(step)) setStep((s) => Math.min(3, s + 1));
  }

  async function onSubmit() {
    if (!validate(1) || !validate(2)) return;
    try {
      let imagePath: string | null = null;
      if (file) {
        setBusy("upload");
        imagePath = await uploadMedia(user!.id, file);
      }
      setBusy("analyze");
      const res = await submit({
        data: {
          title: title.trim(),
          description: description.trim(),
          category: category!,
          imagePath,
          lat: pos[0],
          lng: pos[1],
          areaName: area.trim(),
          observedAt: new Date(observedAt).toISOString(),
          notes: notes.trim(),
          language: /[\u0B80-\u0BFF]/.test(description) ? "ta" : "en",
        },
      });
      setResult(res);
      qc.invalidateQueries({ queryKey: ["reports"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
      toast.success(`Report ${res.referenceCode} submitted`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not submit the report");
    } finally {
      setBusy(null);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-3xl border bg-gradient-card p-8 text-center shadow-card animate-fade-up">
          <CheckCircle2 className="mx-auto size-12 text-success" />
          <h1 className="mt-4 text-2xl font-semibold">Report {result.referenceCode} submitted</h1>
          <p className="mt-2 text-sm text-muted-foreground">You'll get notifications as it moves through the workflow.</p>
          <div className="mt-6 grid gap-3 rounded-2xl border bg-card p-4 text-left text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Analysis</span>
              {result.mode === "ai" ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-cyan"><Bot className="size-4" /> AI model</span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-warning"><FlaskConical className="size-4" /> Demo mode (rule-based)</span>
              )}
            </div>
            <div className="flex items-center justify-between"><span className="text-muted-foreground">Category</span><span className="font-medium">{cat(result.category as Category)}</span></div>
            <div className="flex items-center justify-between"><span className="text-muted-foreground">Severity</span><SeverityBadge severity={result.severity as Severity} /></div>
            <div className="flex items-center justify-between"><span className="text-muted-foreground">Priority</span><PriorityPill score={result.priority} /></div>
            {result.duplicateOf && (
              <div className="flex items-start gap-2 rounded-xl bg-cyan/10 p-3 text-xs">
                <Layers className="mt-0.5 size-4 shrink-0 text-cyan" />
                <span>A similar issue was already reported nearby. Your report was linked to it — your voice raises its priority and you'll get the same updates.</span>
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button variant="hero" onClick={() => navigate({ to: "/issues/$id", params: { id: result.id } })}>View report</Button>
            <Button variant="outline" onClick={() => window.location.reload()}>Report another</Button>
          </div>
        </div>
      </div>
    );
  }

  const steps = [t("report.step.photo"), t("report.step.details"), t("report.step.location"), t("report.step.review")];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t("report.title")} subtitle={t("report.subtitle")} />
      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Progress">
        {steps.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => (i < step || (i === step + 1 && validate(step))) && setStep(i)}
              className={cn("w-full rounded-xl border px-3 py-2 text-left text-xs transition-colors", i === step ? "border-primary bg-primary/10" : i < step ? "bg-card" : "bg-muted/40 text-muted-foreground")}
              aria-current={i === step ? "step" : undefined}
            >
              <div className="font-mono text-[10px] opacity-70">STEP {i + 1}</div>
              <div className="font-semibold">{s}</div>
            </button>
          </li>
        ))}
      </ol>

      <Panel>
        {step === 0 && (
          <div>
            <Label className="text-base">{t("report.photo")}</Label>
            <p className="mt-1 text-sm text-muted-foreground">{t("report.photoHint")}</p>
            <input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} aria-label="Upload photo" />
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} aria-label="Take photo" />
            {preview ? (
              <div className="relative mt-4 overflow-hidden rounded-2xl border">
                <img src={preview} alt="Selected issue photo" className="max-h-[420px] w-full object-cover" />
                <Button variant="glass" size="sm" className="absolute right-3 top-3" onClick={() => { setFile(null); setPreview(null); }}>
                  <X /> Remove
                </Button>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-10 text-sm hover:border-primary hover:bg-primary/5">
                  <ImagePlus className="size-7 text-primary" /> Upload a photo
                </button>
                <button type="button" onClick={() => camRef.current?.click()} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-10 text-sm hover:border-cyan hover:bg-cyan/5">
                  <Camera className="size-7 text-cyan" /> Take a photo
                </button>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">A photo is optional but strongly recommended.</p>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-5">
            <div>
              <Label htmlFor="title">{t("report.fieldTitle")}</Label>
              <Input id="title" className="mt-1.5" value={title} maxLength={140} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Deep pothole near the bus stop" />
              {errors.title && <p className="mt-1 text-xs text-destructive">{errors.title}</p>}
            </div>
            <div>
              <Label htmlFor="desc">{t("report.fieldDescription")}</Label>
              <Textarea id="desc" className="mt-1.5 min-h-28" value={description} maxLength={2000} onChange={(e) => setDescription(e.target.value)} placeholder="What's wrong, how big is it, how long has it been there, who is affected?" />
              <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>{t("report.descHint")}</span><span>{description.length}/2000</span></div>
              {errors.description && <p className="mt-1 text-xs text-destructive">{errors.description}</p>}
            </div>
            <fieldset>
              <legend className="text-sm font-medium">{t("report.fieldCategory")}</legend>
              <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    aria-pressed={category === c}
                    className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors", category === c ? "border-primary bg-primary/10 font-semibold" : "hover:bg-muted")}
                  >
                    <CategoryIcon category={c} className={cn("size-4 shrink-0", category === c ? "text-primary" : "text-muted-foreground")} />
                    {cat(c)}
                  </button>
                ))}
              </div>
              {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category}</p>}
            </fieldset>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="when">{t("report.fieldWhen")}</Label>
                <Input id="when" type="datetime-local" className="mt-1.5" value={observedAt} max={format(new Date(), "yyyy-MM-dd'T'HH:mm")} onChange={(e) => setObservedAt(e.target.value)} />
                {errors.observedAt && <p className="mt-1 text-xs text-destructive">{errors.observedAt}</p>}
              </div>
              <div>
                <Label htmlFor="notes">{t("report.fieldNotes")}</Label>
                <Input id="notes" className="mt-1.5" value={notes} maxLength={1000} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Worse after rain" />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{t("report.pinHint")}</p>
              <Button variant="outline" size="sm" onClick={useGps} disabled={gpsBusy}>
                {gpsBusy ? <Loader2 className="animate-spin" /> : <LocateFixed />} {t("report.useGps")}
              </Button>
            </div>
            <LocationPicker value={pos} onChange={(v) => { setPos(v); setPinned(true); }} className="h-[380px]" />
            <div className="grid gap-4 md:grid-cols-[1fr_auto]">
              <div>
                <Label htmlFor="area">{t("report.fieldArea")}</Label>
                <Input id="area" className="mt-1.5" value={area} maxLength={120} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Near Anna Nagar 2nd Avenue school" />
                <p className="mt-1 text-xs text-muted-foreground">Mention nearby schools, hospitals or junctions — it helps prioritise.</p>
              </div>
              <div className="self-end font-mono text-xs text-muted-foreground">{pos[0].toFixed(5)}, {pos[1].toFixed(5)}</div>
            </div>
            {errors.location && <p className="text-xs text-destructive">{errors.location}</p>}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-5 md:grid-cols-[220px_1fr]">
            {preview ? <img src={preview} alt="Issue photo" className="aspect-square w-full rounded-xl object-cover" /> : <div className="grid aspect-square place-items-center rounded-xl bg-muted text-sm text-muted-foreground">No photo</div>}
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">Title</dt><dd className="font-semibold">{title}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Description</dt><dd className="whitespace-pre-wrap">{description}</dd></div>
              <div className="flex gap-6">
                <div><dt className="text-xs text-muted-foreground">Category</dt><dd>{category && cat(category)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Observed</dt><dd>{observedAt.replace("T", " ")}</dd></div>
              </div>
              <div><dt className="text-xs text-muted-foreground">Location</dt><dd>{area || "—"} <span className="font-mono text-xs text-muted-foreground">({pos[0].toFixed(4)}, {pos[1].toFixed(4)})</span></dd></div>
              {notes && <div><dt className="text-xs text-muted-foreground">Notes</dt><dd>{notes}</dd></div>}
              <p className="rounded-xl bg-muted p-3 text-xs text-muted-foreground">
                On submit, FixForward analyzes the photo and text (AI model when available, otherwise a clearly labelled rule-based demo mode), checks for nearby duplicates, scores priority and recommends a department.
              </p>
            </dl>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t pt-5">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || !!busy}>
            <ArrowLeft /> {t("common.back")}
          </Button>
          {step < 3 ? (
            <Button variant="hero" onClick={next}>Continue <ArrowRight /></Button>
          ) : (
            <Button variant="hero" size="lg" onClick={onSubmit} disabled={!!busy}>
              {busy ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
              {busy === "upload" ? "Uploading photo…" : busy === "analyze" ? t("report.analyzing") : t("report.submit")}
            </Button>
          )}
        </div>
      </Panel>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        <Link to="/map" className="hover:text-foreground">Check the map</Link> — if your issue is already reported, press "{t("issue.support")}" instead.
      </p>
    </div>
  );
}
