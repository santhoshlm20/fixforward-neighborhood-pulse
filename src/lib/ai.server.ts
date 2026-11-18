// Server-only AI helpers. Modular so another vision model / LLM can be swapped in later.
import { generateResponse } from "@lovable.dev/ai-gateway";
import { CATEGORIES, SEVERITIES, type Category, type Severity } from "@/lib/civic/constants";

export const AI_MODEL = "openai/gpt-6-astra" as const;

export interface AiAnalysis {
  category: Category;
  severity: Severity;
  confidence: number;
  explanation: string;
  next_actions: string[];
  photo_matches_description: boolean | null;
}

type ContentPart =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "low" | "high" | "auto" };

function outputText(res: unknown): string {
  const r = res as { output?: { type: string; content?: { type: string; text?: string }[] }[] };
  for (const item of r.output ?? []) {
    if (item.type !== "message") continue;
    for (const c of item.content ?? []) if (c.type === "output_text" && c.text) return c.text;
  }
  throw new Error("AI returned no text");
}

export async function aiAnalyzeReport(input: {
  title: string;
  description: string;
  category: Category;
  notes?: string | null;
  imageDataUrl: string | null;
}): Promise<AiAnalysis> {
  const content: ContentPart[] = [
    {
      type: "input_text",
      text: [
        "You are a municipal infrastructure triage assistant for Chennai, India.",
        "Classify the citizen report below. The description may be in English or Tamil.",
        `Allowed categories: ${CATEGORIES.join(", ")}. Severity: low (cosmetic), medium (inconvenience), high (risk to people or property), critical (immediate danger e.g. live wires, sinkholes, flooding, injuries).`,
        input.imageDataUrl
          ? "A photo is attached: base your judgement on both the photo and the text, and say what the photo shows."
          : "No photo is attached: judge only from the text and say so in the explanation.",
        "Explanation: 1-2 plain sentences in English. next_actions: 2-4 short concrete steps for the authority.",
        "Return JSON.",
        "",
        `Citizen-selected category: ${input.category}`,
        `Title: ${input.title}`,
        `Description: ${input.description}`,
        input.notes ? `Notes: ${input.notes}` : "",
      ].join("\n"),
    },
  ];
  if (input.imageDataUrl) content.push({ type: "input_image", image_url: input.imageDataUrl, detail: "low" });

  const res = await generateResponse({
    model: AI_MODEL,
    input: [{ role: "user", content }],
    reasoning: { effort: "low" },
    text: {
      format: {
        type: "json_schema",
        name: "civic_issue_analysis",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["category", "severity", "confidence", "explanation", "next_actions", "photo_matches_description"],
          properties: {
            category: { type: "string", enum: [...CATEGORIES] },
            severity: { type: "string", enum: [...SEVERITIES] },
            confidence: { type: "number" },
            explanation: { type: "string" },
            next_actions: { type: "array", items: { type: "string" } },
            photo_matches_description: { type: ["boolean", "null"] },
          },
        },
      },
    },
  });
  const parsed = JSON.parse(outputText(res)) as AiAnalysis;
  if (!CATEGORIES.includes(parsed.category) || !SEVERITIES.includes(parsed.severity)) {
    throw new Error("AI returned an unexpected label");
  }
  parsed.confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0.6));
  parsed.next_actions = (parsed.next_actions ?? []).slice(0, 4).map((s) => String(s).slice(0, 160));
  parsed.explanation = String(parsed.explanation).slice(0, 600);
  return parsed;
}

/** Asks the model whether two photos show the same physical problem. */
export async function aiComparePhotos(a: string, b: string): Promise<{ same: boolean; confidence: number }> {
  const res = await generateResponse({
    model: AI_MODEL,
    reasoning: { effort: "low" },
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: "Do these two citizen photos most likely show the same physical infrastructure problem at the same spot? Return JSON." },
          { type: "input_image", image_url: a, detail: "low" },
          { type: "input_image", image_url: b, detail: "low" },
        ],
      },
    ],
    text: {
      format: {
        type: "json_schema",
        name: "photo_compare",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["same", "confidence"],
          properties: { same: { type: "boolean" }, confidence: { type: "number" } },
        },
      },
    },
  });
  const p = JSON.parse(outputText(res)) as { same: boolean; confidence: number };
  return { same: !!p.same, confidence: Math.max(0, Math.min(1, Number(p.confidence) || 0)) };
}

export async function aiChat(instructions: string, messages: { role: "user" | "assistant"; content: string }[]) {
  const res = await generateResponse({
    model: AI_MODEL,
    instructions,
    reasoning: { effort: "low" },
    input: messages.map((m) => ({ role: m.role, content: m.content })),
  });
  return outputText(res);
}

export function toDataUrl(bytes: ArrayBuffer, mime: string) {
  return `data:${mime};base64,${Buffer.from(bytes).toString("base64")}`;
}
