import { END, START, StateGraph } from "@langchain/langgraph";

import type { Message, SelectedModel } from "@/types";

import {
  checkCrisisNode,
  classifyDistressNode,
  evaluateResponseNode,
  guideNode,
  logToSupabaseNode,
  mirrorNode,
  toolNode,
} from "./nodes";
import { determineModeTransition } from "./edges";
import { MindBridgeAnnotation } from "./state";

function buildMindBridgeGraph() {
  return new StateGraph(MindBridgeAnnotation)
    .addNode("classifyDistress", classifyDistressNode)
    .addNode("checkCrisis", checkCrisisNode)
    .addNode("mirrorNode", mirrorNode)
    .addNode("guideNode", guideNode)
    .addNode("toolNode", toolNode)
    .addNode("evaluateResponse", evaluateResponseNode)
    .addNode("logToSupabase", logToSupabaseNode)
    .addEdge(START, "classifyDistress")
    .addEdge("classifyDistress", "checkCrisis")
    .addConditionalEdges("checkCrisis", determineModeTransition, {
      mirror: "mirrorNode",
      guide: "guideNode",
      tool: "toolNode",
    })
    .addEdge("mirrorNode", "evaluateResponse")
    .addEdge("guideNode", "evaluateResponse")
    .addEdge("toolNode", "evaluateResponse")
    .addEdge("evaluateResponse", "logToSupabase")
    .addEdge("logToSupabase", END)
    .compile();
}

let compiled: ReturnType<typeof buildMindBridgeGraph> | null = null;

/** Compiled once per process — reuse in API routes (context.md). */
export function getMindBridgeGraph() {
  if (!compiled) {
    compiled = buildMindBridgeGraph();
  }
  return compiled;
}

export async function runMindBridgeTurn(input: {
  sessionId: string;
  messages: Message[];
  selectedModel: SelectedModel;
  mirrorCount?: number;
  guideCount?: number;
  requestStartedAt: number;
}) {
  const graph = getMindBridgeGraph();
  return graph.invoke({
    sessionId: input.sessionId,
    messages: input.messages,
    selectedModel: input.selectedModel,
    mirrorCount: input.mirrorCount ?? 0,
    guideCount: input.guideCount ?? 0,
    traceUserInput: "",
    currentDistress: 5,
    distressHistory: [],
    exerciseTriggered: false,
    turningPointMessage: null,
    flagged: false,
    flagReason: null,
    crisisEmailSent: false,
    currentMode: "mirror",
    botResponse: "",
    toolPayload: null,
    relevanceScore: null,
    requestStartedAt: input.requestStartedAt,
  });
}
