import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Loader2, Send, User, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, Panel } from "@/components/app/page";
import { askAssistant } from "@/lib/assistant.functions";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [{ title: "AI civic assistant — FixForward AI" }, { name: "description", content: "Ask about reporting issues, your report status, urgent issues and how priority works." }] }),
  component: AssistantPage,
});

type Msg = { role: "user" | "assistant"; content: string; mode?: "ai" | "demo" };

const SUGGESTIONS = [
  "How do I report a pothole?",
  "What is happening with my report?",
  "Which issues are most urgent in my area?",
  "How are complaints prioritized?",
  "Which department handles water leakage?",
];

function AssistantPage() {
  const { t, lang } = useI18n();
  const ask = useServerFn(askAssistant);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const res = await ask({ data: { language: lang, messages: next.slice(-12).map(({ role, content }) => ({ role, content })) } });
      setMsgs((m) => [...m, { role: "assistant", content: res.answer, mode: res.mode }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: `Sorry — I couldn't answer that right now. ${e instanceof Error ? e.message : ""}`, mode: "demo" }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("assistant.title")} subtitle="Answers come from live app data — your reports, open issues and department routing. If the data isn't there, it will say so." />
      <Panel bodyClassName="p-0">
        <div className="h-[calc(100vh-380px)] min-h-[360px] space-y-4 overflow-y-auto p-5" aria-live="polite">
          {msgs.length === 0 && (
            <div className="py-8 text-center">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-gradient-primary shadow-glow"><Bot className="size-7 text-primary-foreground" /></div>
              <p className="mt-4 text-sm text-muted-foreground">Try one of these:</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => <Button key={s} variant="glass" size="sm" onClick={() => send(s)}>{s}</Button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
              <div className={cn("grid size-8 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-gradient-cyan text-cyan-foreground" : "bg-primary/15 text-primary")}>
                {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
              </div>
              <div className={cn("max-w-[80%] rounded-2xl px-4 py-2.5 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-card")}>
                <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                {m.mode === "demo" && <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-warning"><FlaskConical className="size-3" /> rule-based demo answer</div>}
              </div>
            </div>
          ))}
          {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Thinking…</div>}
          <div ref={end} />
        </div>
        <form className="flex items-end gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder={t("assistant.placeholder")}
            maxLength={2000}
            rows={1}
            className="min-h-11 resize-none"
            aria-label="Message"
          />
          <Button type="submit" variant="hero" size="icon" className="size-11" disabled={busy || !input.trim()} aria-label="Send"><Send /></Button>
        </form>
      </Panel>
    </div>
  );
}
