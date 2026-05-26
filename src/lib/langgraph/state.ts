import { Annotation } from "@langchain/langgraph";

import type { Message, MindGraphMode, SelectedModel, ToolModePayload } from "@/types";

export const MindBridgeAnnotation = Annotation.Root({
  sessionId: Annotation<string>(),
  /** Transcript including the latest user turn. */
  messages: Annotation<Message[]>({
    reducer: (left, right) => [
      ...left,
      ...(Array.isArray(right) ? right : [right]),
    ],
    default: () => [],
  }),
  /** Latest user text (for logging) — set in classifyDistress. */
  traceUserInput: Annotation<string>(),
  selectedModel: Annotation<SelectedModel>(),
  mirrorCount: Annotation<number>(),
  guideCount: Annotation<number>(),
  currentDistress: Annotation<number>(),
  distressHistory: Annotation<number[]>({
    reducer: (left, right) => [
      ...left,
      ...(Array.isArray(right) ? right : [right as number]),
    ],
    default: () => [],
  }),
  exerciseTriggered: Annotation<boolean>(),
  turningPointMessage: Annotation<number | null>(),
  flagged: Annotation<boolean>(),
  flagReason: Annotation<string | null>(),
  crisisEmailSent: Annotation<boolean>(),
  currentMode: Annotation<MindGraphMode>(),
  botResponse: Annotation<string>(),
  toolPayload: Annotation<ToolModePayload | null>(),
  relevanceScore: Annotation<number | null>(),
  /** Client / API wall time for latency logging (ms since epoch). */
  requestStartedAt: Annotation<number>(),
});

export type MindBridgeGraphState = typeof MindBridgeAnnotation.State;
