import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Heart, Star, Upload, Play, ShieldCheck, RotateCcw, Ban, Lock, SlidersHorizontal, UserPlus, MessageSquarePlus, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Department, Evidence, Officer, Report } from "@/lib/queries";
import type { Status } from "@/lib/civic/constants";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { uploadMedia } from "@/lib/media";
import { supportReport } from "@/lib/reports.functions";
import { cn } from "@/lib/utils";

function useRefresh(id: string) {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["report", id] });
    qc.invalidateQueries({ queryKey: ["reports"] });
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };
}

async function setStatus(id: string, status: Status, reason: string, extra: Omit<Partial<Report>, "effective_priority"> = {}) {
  const { error } = await supabase.from("reports").update({ status, status_reason: reason, ...extra }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Reason dialog shared by reject / reopen / request evidence / priority. */
function ReasonDialog({ open, onOpenChange, title, description, confirm, onConfirm, extra }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; description: string; confirm: string; onConfirm: (reason: string) => Promise<void>; extra?: React.ReactNode }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {extra}
        <div>
          <Label htmlFor="reason">Reason (shared in the issue history)</Label>
          <Textarea id="reason" className="mt-1.5" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
          {err && <p className="mt-1 text-xs text-destructive">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            variant="hero"
            disabled={busy}
            onClick={async () => {
              if (reason.trim().length < 5) return setErr("Please write at least 5 characters.");
              setBusy(true);
              try {
                await onConfirm(reason.trim());
                setReason("");
                onOpenChange(false);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Action failed");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="animate-spin" />} {confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SupportButton({ r, supported }: { r: Report; supported: boolean }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const fn = useServerFn(supportReport);
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const closed = ["resolved", "rejected"].includes(r.status);
  if (r.reporter_id === user?.id || closed) return null;
  return (
    <Button
      variant={supported ? "secondary" : "cyan"}
      disabled={supported || busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fn({ data: { reportId: r.id } });
          toast.success("Thanks — your support was added", { description: "Community reports raise an issue's priority." });
          qc.invalidateQueries({ queryKey: ["supports"] });
          qc.invalidateQueries({ queryKey: ["report", r.duplicate_of ?? r.id] });
          qc.invalidateQueries({ queryKey: ["reports"] });
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Could not add support");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="animate-spin" /> : <Heart className={cn(supported && "fill-current")} />}
      {supported ? t("issue.supported") : t("issue.support")}
    </Button>
  );
}

export function AssignPanel({ r, departments, officers }: { r: Report; departments: Department[]; officers: Officer[] }) {
  const { user } = useAuth();
  const refresh = useRefresh(r.id);
  const [dept, setDept] = useState(r.department_id ?? r.recommended_department_id ?? "");
  const [officer, setOfficer] = useState(r.officer_id ?? "none");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const deptOfficers = officers.filter((o) => o.department_id === dept && o.active);

  async function assign() {
    if (!dept) return toast.error("Choose a department");
    setBusy(true);
    try {
      const d = departments.find((x) => x.id === dept)!;
      const o = officers.find((x) => x.id === officer);
      const canAdvance = ["submitted", "ai_analyzed", "reopened"].includes(r.status);
      const reason = `Assigned to ${d.name}${o ? ` — ${o.full_name}` : ""}${note.trim() ? `. ${note.trim()}` : ""}`;
      const patch = { department_id: dept, officer_id: o?.id ?? null };
      if (canAdvance) await setStatus(r.id, "assigned", reason, patch);
      else {
        const { error } = await supabase.from("reports").update(patch).eq("id", r.id);
        if (error) throw new Error(error.message);
      }
      const { error } = await supabase.from("assignments").insert({ report_id: r.id, department_id: dept, officer_id: o?.id ?? null, assigned_by: user!.id, note: note.trim() || null });
      if (error) throw new Error(error.message);
      toast.success(canAdvance ? "Issue assigned" : "Assignment updated");
      setNote("");
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Assignment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <Label>Department</Label>
        <Select value={dept} onValueChange={(v) => { setDept(v); setOfficer("none"); }}>
          <SelectTrigger className="mt-1.5"><SelectValue placeholder="Choose department" /></SelectTrigger>
          <SelectContent>
            {departments.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}{d.id === r.recommended_department_id ? " (recommended)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Officer</Label>
        <Select value={officer} onValueChange={setOfficer} disabled={!dept}>
          <SelectTrigger className="mt-1.5"><SelectValue placeholder="Choose officer" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Department queue (no specific officer)</SelectItem>
            {deptOfficers.map((o) => <SelectItem key={o.id} value={o.id}>{o.full_name} · {o.designation}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Input placeholder="Note for the team (optional)" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      <Button variant="hero" onClick={assign} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <UserPlus />} {r.department_id ? "Update assignment" : "Assign issue"}
      </Button>
    </div>
  );
}

export function PriorityAdjust({ r }: { r: Report }) {
  const refresh = useRefresh(r.id);
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState(String(r.effective_priority ?? r.priority_score));
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <SlidersHorizontal /> Adjust priority
      </Button>
      <ReasonDialog
        open={open}
        onOpenChange={setOpen}
        title="Adjust priority"
        description="Overrides the computed score. The original score and your reason stay on record."
        confirm="Save adjustment"
        extra={
          <div>
            <Label htmlFor="score">New priority (0–100)</Label>
            <Input id="score" type="number" min={0} max={100} className="mt-1.5" value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
        }
        onConfirm={async (reason) => {
          const n = Number(score);
          if (!Number.isInteger(n) || n < 0 || n > 100) throw new Error("Priority must be a whole number from 0 to 100");
          const { error } = await supabase.from("reports").update({ priority_override: n, priority_override_reason: reason }).eq("id", r.id);
          if (error) throw new Error(error.message);
          toast.success("Priority adjusted");
          refresh();
        }}
      />
    </>
  );
}

export function WorkflowActions({ r, evidence }: { r: Report; evidence: Evidence[] }) {
  const { user, profile, isAdmin, isOfficer, officer } = useAuth();
  const refresh = useRefresh(r.id);
  const [dialog, setDialog] = useState<null | "reject" | "reopen" | "more">(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [evFile, setEvFile] = useState<File | null>(null);
  const [evNote, setEvNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const status = r.status as Status;
  const myDept = isOfficer && officer?.department_id === r.department_id;
  const canWork = isAdmin || myDept;
  const pending = evidence.find((e) => e.review_status === "pending");

  async function run(key: string, fn: () => Promise<void>, ok: string) {
    setBusy(key);
    try {
      await fn();
      toast.success(ok);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  }

  async function submitEvidence() {
    if (!evFile) return toast.error("Choose an after-repair photo");
    await run("evidence", async () => {
      const path = await uploadMedia(user!.id, evFile, "evidence");
      const { error } = await supabase.from("verification_evidence").insert({ report_id: r.id, uploaded_by: user!.id, uploader_name: officer?.full_name ?? profile?.full_name ?? "Staff", image_url: path, note: evNote.trim() || null });
      if (error) throw new Error(error.message);
      await setStatus(r.id, "resolution_submitted", `After-repair evidence uploaded${evNote.trim() ? `: ${evNote.trim()}` : ""}`);
      setEvFile(null);
      setEvNote("");
    }, "Evidence submitted for verification");
  }

  if (!canWork) return null;

  return (
    <div className="grid gap-3">
      {["assigned", "reopened"].includes(status) && (
        <Button variant="hero" disabled={!!busy} onClick={() => run("start", () => setStatus(r.id, "in_progress", "Work started on site"), "Marked as in progress")}>
          {busy === "start" ? <Loader2 className="animate-spin" /> : <Play />} Start work
        </Button>
      )}

      {["assigned", "in_progress", "reopened"].includes(status) && r.department_id && (
        <div className="rounded-xl border p-3">
          <div className="text-sm font-semibold">Upload after-repair evidence</div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setEvFile(e.target.files?.[0] ?? null)} aria-label="After-repair photo" />
          <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => fileRef.current?.click()}>
            <ImagePlus /> {evFile ? evFile.name : "Choose photo"}
          </Button>
          <Input className="mt-2" placeholder="What was done? (optional)" value={evNote} maxLength={500} onChange={(e) => setEvNote(e.target.value)} />
          <Button variant="success" size="sm" className="mt-2 w-full" disabled={!!busy || !evFile} onClick={submitEvidence}>
            {busy === "evidence" ? <Loader2 className="animate-spin" /> : <Upload />} Submit resolution
          </Button>
        </div>
      )}

      {isAdmin && status === "resolution_submitted" && (
        <>
          <Button variant="success" disabled={!!busy} onClick={() => run("verify", async () => {
            if (pending) {
              const { error } = await supabase.from("verification_evidence").update({ review_status: "approved", reviewer_id: user!.id, reviewed_at: new Date().toISOString(), review_note: "Repair verified" }).eq("id", pending.id);
              if (error) throw new Error(error.message);
            }
            await setStatus(r.id, "verified", "Authority reviewed the evidence and verified the repair");
          }, "Repair verified")}>
            {busy === "verify" ? <Loader2 className="animate-spin" /> : <ShieldCheck />} Verify repair
          </Button>
          <Button variant="outline" onClick={() => setDialog("more")}><RotateCcw /> Request more evidence</Button>
        </>
      )}

      {isAdmin && status === "verified" && (
        <Button variant="hero" disabled={!!busy} onClick={() => run("close", () => setStatus(r.id, "resolved", "Issue closed by authority"), "Issue closed")}>
          {busy === "close" ? <Loader2 className="animate-spin" /> : <Lock />} Close issue
        </Button>
      )}

      {isAdmin && ["verified", "resolved"].includes(status) && (
        <Button variant="outline" onClick={() => setDialog("reopen")}><RotateCcw /> Reopen</Button>
      )}
      {isAdmin && !["resolved", "rejected", "verified"].includes(status) && (
        <Button variant="ghost" className="text-destructive" onClick={() => setDialog("reject")}><Ban /> Reject</Button>
      )}

      <ReasonDialog open={dialog === "reject"} onOpenChange={(v) => !v && setDialog(null)} title="Reject this issue" description="Explain why — the citizen will see this explanation." confirm="Reject issue"
        onConfirm={async (reason) => { await setStatus(r.id, "rejected", reason); toast.success("Issue rejected"); refresh(); }} />
      <ReasonDialog open={dialog === "reopen"} onOpenChange={(v) => !v && setDialog(null)} title="Reopen this issue" description="It returns to the department queue." confirm="Reopen"
        onConfirm={async (reason) => { await setStatus(r.id, "reopened", reason); toast.success("Issue reopened"); refresh(); }} />
      <ReasonDialog open={dialog === "more"} onOpenChange={(v) => !v && setDialog(null)} title="Request more evidence" description="The officer will be asked to upload clearer or additional proof." confirm="Send request"
        onConfirm={async (reason) => {
          if (pending) {
            const { error } = await supabase.from("verification_evidence").update({ review_status: "more_evidence_requested", reviewer_id: user!.id, reviewed_at: new Date().toISOString(), review_note: reason }).eq("id", pending.id);
            if (error) throw new Error(error.message);
          }
          await setStatus(r.id, "in_progress", `More evidence requested: ${reason}`);
          toast.success("Request sent to the department");
          refresh();
        }} />
    </div>
  );
}

export function InternalNoteForm({ reportId }: { reportId: string }) {
  const { user, profile } = useAuth();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim()) return;
        setBusy(true);
        const { error } = await supabase.from("internal_notes").insert({ report_id: reportId, author_id: user!.id, author_name: profile?.full_name ?? "Staff", body: body.trim() });
        setBusy(false);
        if (error) return toast.error(error.message);
        setBody("");
        qc.invalidateQueries({ queryKey: ["report", reportId, "notes"] });
      }}
    >
      <Input value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} placeholder="Add an internal note (staff only)" aria-label="Internal note" />
      <Button type="submit" variant="outline" disabled={busy || !body.trim()} aria-label="Add note">
        {busy ? <Loader2 className="animate-spin" /> : <MessageSquarePlus />}
      </Button>
    </form>
  );
}

export function FeedbackForm({ r }: { r: Report }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(0);
  const [fixed, setFixed] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function send() {
    if (!rating) return setErr("Choose a rating");
    if (fixed === null) return setErr("Tell us whether the issue was actually fixed");
    if (fixed === false && comment.trim().length < 5) return setErr("Please describe what is still wrong (5+ characters)");
    setErr("");
    setBusy(true);
    try {
      const { error } = await supabase.from("feedback").insert({ report_id: r.id, user_id: user!.id, rating, issue_fixed: fixed, comment: comment.trim() || null });
      if (error) throw new Error(error.code === "23505" ? "You already rated this issue." : error.message);
      if (!fixed) {
        const { error: e2 } = await supabase.rpc("citizen_reopen_report", { _report_id: r.id, _reason: comment.trim() });
        if (e2) throw new Error(e2.message);
        toast.success("Thanks — the issue was reopened for the department");
      } else toast.success("Thanks for your feedback");
      qc.invalidateQueries({ queryKey: ["feedback"] });
      qc.invalidateQueries({ queryKey: ["report", r.id] });
      qc.invalidateQueries({ queryKey: ["reports"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not send feedback");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div>
        <div className="text-sm font-medium">How was the resolution?</div>
        <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded p-0.5">
              <Star className={cn("size-6", n <= rating ? "fill-warning text-warning" : "text-muted-foreground")} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <div className="text-sm font-medium">Was the issue actually fixed?</div>
        <div className="mt-1.5 flex gap-2">
          <Button type="button" size="sm" variant={fixed === true ? "success" : "outline"} onClick={() => setFixed(true)}>Yes, it's fixed</Button>
          <Button type="button" size="sm" variant={fixed === false ? "destructive" : "outline"} onClick={() => setFixed(false)}>No, still a problem</Button>
        </div>
      </div>
      <Textarea placeholder={fixed === false ? "What is still wrong? (this reopens the issue)" : "Comment (optional)"} value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} />
      {err && <p className="text-xs text-destructive">{err}</p>}
      <Button variant="hero" onClick={send} disabled={busy}>{busy && <Loader2 className="animate-spin" />} Send feedback</Button>
    </div>
  );
}
