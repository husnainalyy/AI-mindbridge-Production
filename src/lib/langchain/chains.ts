import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { ChatGroq } from "@langchain/groq";
import { ChatOpenAI } from "@langchain/openai";

import type { Message, SelectedModel, ToolModePayload } from "@/types";

import { GUIDE_SYSTEM, MIRROR_SYSTEM, TOOL_SYSTEM } from "./prompts";

const GROQ_MODEL_MAP: Partial<Record<SelectedModel, string>> = {
  "llama-3.3-70b": "llama-3.3-70b-versatile",
  "mixtral-8x7b": "mixtral-8x7b-32768",
  "gemma2-9b": "gemma2-9b-it",
};

function getChatModel(selected: SelectedModel) {
  const groqModelName = GROQ_MODEL_MAP[selected];
  if (groqModelName) {
    return new ChatGroq({
      model: groqModelName,
      temperature: 0.7,
    });
  }
  const modelName = selected === "gpt-4o" ? "gpt-4o" : "gpt-3.5-turbo";
  return new ChatOpenAI({
    model: modelName,
    temperature: 0.7,
  });
}

function getToolModel(selected: SelectedModel) {
  const groqModelName = GROQ_MODEL_MAP[selected];
  if (groqModelName) {
    return new ChatGroq({
      model: groqModelName,
      temperature: 0.2,
    }).withConfig({ response_format: { type: "json_object" } });
  }
  const modelName = selected === "gpt-4o" ? "gpt-4o" : "gpt-3.5-turbo";
  return new ChatOpenAI({
    model: modelName,
    temperature: 0.2,
  }).withConfig({ response_format: { type: "json_object" } });
}

export function toCoreMessages(messages: Message[]) {
  return messages.map((m) =>
    m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
  );
}

export async function invokeMirrorChain(
  messages: Message[],
  selected: SelectedModel
): Promise<string> {
  const model = getChatModel(selected);
  const res = await model.invoke([
    new SystemMessage(MIRROR_SYSTEM),
    ...toCoreMessages(messages),
  ]);
  return typeof res.content === "string" ? res.content : String(res.content);
}

export async function invokeGuideChain(
  messages: Message[],
  selected: SelectedModel
): Promise<string> {
  const model = getChatModel(selected);
  const res = await model.invoke([
    new SystemMessage(GUIDE_SYSTEM),
    ...toCoreMessages(messages),
  ]);
  return typeof res.content === "string" ? res.content : String(res.content);
}

export async function invokeToolChain(
  messages: Message[],
  selected: SelectedModel
): Promise<string> {
  const model = getToolModel(selected);
  const res = await model.invoke([
    new SystemMessage(
      `${TOOL_SYSTEM}\nAlways output valid JSON only, no markdown.`
    ),
    ...toCoreMessages(messages),
  ]);
  return typeof res.content === "string" ? res.content : String(res.content);
}

export function parseToolPayload(raw: string): ToolModePayload {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const exercise = parsed.exercise;
  const valid = ["jumping_jacks", "pushups", "squats", "stretching"];
  const ex = typeof exercise === "string" && valid.includes(exercise)
    ? exercise
    : "jumping_jacks";
  return {
    message: String(parsed.message ?? "Let’s try one short movement together."),
    exercise: ex as ToolModePayload["exercise"],
    reps: Number(parsed.reps ?? 10),
    duration_seconds: Number(parsed.duration_seconds ?? 60),
    reason: String(
      parsed.reason ?? "Physical movement helps regulate stress hormones."
    ),
  };
}
