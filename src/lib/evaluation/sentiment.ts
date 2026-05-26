import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";

/** Crisis keywords from `context.md` — Phase 3 wires SMTP on match. */
export const CRISIS_KEYWORDS = [
  "kill myself",
  "end it all",
  "want to die",
  "suicide",
  "hurt myself",
  "no point living",
  "better off dead",
] as const;

export function hasCrisisKeyword(text: string): boolean {
  const lower = text.toLowerCase();
  return CRISIS_KEYWORDS.some((k) => lower.includes(k));
}

function heuristicDistress(text: string): number {
  const t = text.toLowerCase();
  if (hasCrisisKeyword(t)) return 10;
  if (
    t.includes("kill") ||
    t.includes("end my life") ||
    t.includes("want to die")
  )
    return 9;
  if (t.includes("panic") || t.includes("can't breathe")) return 8;
  if (t.includes("overwhelm") || t.includes("can't cope")) return 7;
  if (t.includes("stress") || t.includes("anxious")) return 6;
  if (t.length > 400) return 6;
  return 4;
}

/**
 * Scores latest user text 1–10 (distress). Uses OpenAI when OPENAI_API_KEY is set.
 */
export async function scoreDistress(userText: string): Promise<number> {
  if (!process.env.OPENAI_API_KEY) {
    return heuristicDistress(userText);
  }
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0,
  });
  const res = await model.invoke([
    new SystemMessage(
      'Return ONLY compact JSON: {"score": number} where score is 1-10 emotional distress (10 = imminent crisis language).'
    ),
    new HumanMessage(userText.slice(0, 8000)),
  ]);
  const raw = typeof res.content === "string" ? res.content : String(res.content);
  try {
    const parsed = JSON.parse(raw) as { score?: number };
    const n = Number(parsed.score);
    if (!Number.isFinite(n)) return heuristicDistress(userText);
    return Math.min(10, Math.max(1, n));
  } catch {
    return heuristicDistress(userText);
  }
}
