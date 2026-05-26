import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

import { sendCrisisAlert } from "@/lib/email/alerts";
import { runMindBridgeTurn } from "@/lib/langgraph/graph";
import {
  chatLogsToMessages,
  createSession,
  fetchChatLogsForSession,
  getModeCounts,
  insertUserIntakeLog,
} from "@/lib/supabase/queries";
import type {
  ChatApiResponse,
  Message,
  SelectedModel,
  SolutionPreference,
  UserIntakePayload,
  UserMood,
} from "@/types";

export const runtime = "nodejs";

function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id
  );
}

export async function POST(request: Request) {
  const started = Date.now();
  try {
    const body = (await request.json()) as {
      message?: string;
      sessionId?: string | null;
      modelSelected?: string;
      intake?: UserIntakePayload | null;
    };

    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 12000) {
      return NextResponse.json(
        { error: "message is required (max 12000 chars)" },
        { status: 400 }
      );
    }

    const VALID_MODELS: SelectedModel[] = [
      "gpt-4o",
      "gpt-3.5-turbo",
      "llama-3.3-70b",
      "mixtral-8x7b",
      "gemma2-9b",
    ];
    const modelSelected = body.modelSelected as SelectedModel | undefined;
    if (!modelSelected || !VALID_MODELS.includes(modelSelected)) {
      return NextResponse.json(
        { error: `modelSelected must be one of: ${VALID_MODELS.join(", ")}` },
        { status: 400 }
      );
    }

    // Resolve authenticated user (optional — chat still works unauthenticated)
    let userId: string | null = null;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    } catch {
      // Ignore — user might not be logged in yet
    }

    let sessionId = body.sessionId?.trim() || null;
    if (sessionId && !isUuid(sessionId)) {
      return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
    }

    if (!sessionId) {
      // Derive a title from the first message (first 60 chars)
      const titlePreview = message.slice(0, 60) + (message.length > 60 ? "…" : "");
      sessionId = await createSession(modelSelected, userId, titlePreview);
    }

    const intakeRaw =
      body.intake && typeof body.intake === "object" ? body.intake : null;
    const allowedMoods: UserMood[] = [
      "overwhelmed",
      "anxious",
      "sad",
      "angry",
      "stressed",
      "okay",
    ];
    const allowedSupport: SolutionPreference[] = [
      "plan",
      "breathing",
      "movement",
      "mixed",
    ];

    const intake: UserIntakePayload | null = intakeRaw
      ? {
          mood:
            typeof intakeRaw.mood === "string" &&
            allowedMoods.includes(intakeRaw.mood as UserMood)
              ? (intakeRaw.mood as UserMood)
              : null,
          energyLevel:
            typeof intakeRaw.energyLevel === "number"
              ? intakeRaw.energyLevel
              : null,
          sleepHours:
            typeof intakeRaw.sleepHours === "number" ? intakeRaw.sleepHours : null,
          stressors: Array.isArray(intakeRaw.stressors)
            ? intakeRaw.stressors.filter((s): s is string => typeof s === "string")
            : [],
          preferredSupport:
            typeof intakeRaw.preferredSupport === "string" &&
            allowedSupport.includes(intakeRaw.preferredSupport as SolutionPreference)
              ? (intakeRaw.preferredSupport as SolutionPreference)
              : null,
          notes: typeof intakeRaw.notes === "string" ? intakeRaw.notes : "",
        }
      : null;

    if (intake) {
      try {
        await insertUserIntakeLog({ sessionId, intake });
      } catch (e) {
        console.error("[MindBridge] intake log", e);
      }
    }

    const intakeContext = intake
      ? [
          intake.mood ? `Mood: ${intake.mood}` : null,
          intake.energyLevel != null ? `Energy: ${intake.energyLevel}/10` : null,
          intake.sleepHours != null ? `Sleep: ${intake.sleepHours}h` : null,
          intake.stressors.length ? `Stressors: ${intake.stressors.join(", ")}` : null,
          intake.preferredSupport ? `Preferred support: ${intake.preferredSupport}` : null,
          intake.notes ? `Notes: ${intake.notes}` : null,
        ]
          .filter(Boolean)
          .join(" | ")
      : "";

    const userInputForModel = intakeContext
      ? `${message}\n\n[Structured check-in]\n${intakeContext}`
      : message;

    const priorLogs = await fetchChatLogsForSession(sessionId);
    const history = chatLogsToMessages(priorLogs);
    const transcript: Message[] = [
      ...history,
      { role: "user", content: userInputForModel },
    ];

    const { mirrorCount, guideCount } = await getModeCounts(sessionId);

    const graphStarted = Date.now();
    const endState = await runMindBridgeTurn({
      sessionId,
      messages: transcript,
      selectedModel: modelSelected,
      mirrorCount,
      guideCount,
      requestStartedAt: graphStarted,
    });

    if (endState.flagged) {
      try {
        await sendCrisisAlert(sessionId, message);
      } catch (e) {
        console.error("[MindBridge] crisis alert", e);
      }
    }

    const payload: ChatApiResponse = {
      response: endState.botResponse,
      mode: endState.currentMode,
      exercise: endState.toolPayload,
      distressScore: endState.currentDistress,
      sessionId,
      flagged: endState.flagged,
      flagReason: endState.flagReason,
      latencyMs: Date.now() - started,
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[MindBridge] POST /api/chat", err);
    const msg = err instanceof Error ? err.message : "Chat failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
