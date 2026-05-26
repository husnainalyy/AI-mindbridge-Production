import { hasCrisisKeyword, scoreDistress } from "@/lib/evaluation/sentiment";
import {
  invokeGuideChain,
  invokeMirrorChain,
  invokeToolChain,
  parseToolPayload,
} from "@/lib/langchain/chains";
import { getLastUserContent } from "@/lib/messages";
import {
  getNextMessageIndex,
  incrementSessionMessageCount,
  insertChatLog,
  patchSessionAfterTurn,
} from "@/lib/supabase/queries";

import type { MindBridgeGraphState } from "./state";

export async function classifyDistressNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  const text = getLastUserContent(state.messages);
  const score = await scoreDistress(text);
  return {
    traceUserInput: text,
    currentDistress: score,
    distressHistory: [score],
  };
}

export async function checkCrisisNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  const text = getLastUserContent(state.messages);
  const keyword = hasCrisisKeyword(text);
  const high = state.currentDistress > 9;
  if (keyword || high) {
    return {
      flagged: true,
      flagReason: keyword
        ? "Crisis keywords detected"
        : "Distress score above 9",
    };
  }
  return {};
}

export async function mirrorNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  const reply = await invokeMirrorChain(state.messages, state.selectedModel);
  return {
    botResponse: reply,
    messages: [{ role: "assistant", content: reply }],
    mirrorCount: state.mirrorCount + 1,
    currentMode: "mirror",
    exerciseTriggered: false,
    toolPayload: null,
  };
}

export async function guideNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  const reply = await invokeGuideChain(state.messages, state.selectedModel);
  return {
    botResponse: reply,
    messages: [{ role: "assistant", content: reply }],
    guideCount: state.guideCount + 1,
    currentMode: "guide",
    exerciseTriggered: false,
    toolPayload: null,
  };
}

const FALLBACK_TOOL = {
  message:
    "Let’s channel some of this energy into movement — one short exercise, together.",
  exercise: "jumping_jacks" as const,
  reps: 10,
  duration_seconds: 60,
  reason: "Rhythmic movement can help your body discharge stress hormones.",
};

export async function toolNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  let payload;
  try {
    const raw = await invokeToolChain(state.messages, state.selectedModel);
    payload = parseToolPayload(raw);
  } catch {
    payload = FALLBACK_TOOL;
  }
  return {
    botResponse: payload.message,
    messages: [{ role: "assistant", content: payload.message }],
    currentMode: "tool",
    exerciseTriggered: true,
    toolPayload: payload,
  };
}

export async function evaluateResponseNode(
  _state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  return { relevanceScore: 0.88 };
}

export async function logToSupabaseNode(
  state: MindBridgeGraphState
): Promise<Partial<MindBridgeGraphState>> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.warn("[MindBridge] logToSupabase skipped: no SUPABASE_SERVICE_ROLE_KEY");
    return {};
  }
  try {
    const userText =
      state.traceUserInput || getLastUserContent(state.messages);
    const prev =
      state.distressHistory.length > 1
        ? state.distressHistory[state.distressHistory.length - 2]
        : null;
    const shift =
      prev != null ? state.currentDistress - prev : null;

    const messageIndex = await getNextMessageIndex(state.sessionId);

    const latencyMs = Math.max(
      0,
      Date.now() - state.requestStartedAt
    );

    await insertChatLog({
      sessionId: state.sessionId,
      messageIndex,
      userMessage: userText,
      botResponse: state.botResponse,
      mode: state.currentMode,
      modelUsed: state.selectedModel,
      latencyMs,
      distressScore: state.currentDistress,
      sentimentShift: shift,
      exerciseTriggered: state.toolPayload?.exercise ?? null,
      flagged: state.flagged,
      flagReason: state.flagReason,
    });
    await incrementSessionMessageCount(state.sessionId);
    const firstDistress = state.distressHistory[0] ?? null;
    await patchSessionAfterTurn({
      sessionId: state.sessionId,
      firstDistressOfSession: firstDistress,
      latestDistress: state.currentDistress,
    });
  } catch (err) {
    console.error("[MindBridge] logToSupabaseNode", err);
  }
  return {};
}
