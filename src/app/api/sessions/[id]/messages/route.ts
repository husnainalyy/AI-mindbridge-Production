import { createClient as createServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import type { ExerciseKey, ToolModePayload } from "@/types";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;

  // Verify the caller owns this session
  const supabaseAuth = await createServerClient();
  const { data: { user } } = await supabaseAuth.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = createServiceClient();

  // Confirm session belongs to this user.
  // Legacy sessions can have user_id NULL, which we allow for backward compatibility.
  const { data: session } = await db
    .from("sessions")
    .select("id, user_id")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session || (session.user_id != null && session.user_id !== user.id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const { data, error } = await db
    .from("chat_logs")
    .select("message_index, user_message, bot_response, mode, distress_score, exercise_triggered")
    .eq("session_id", sessionId)
    .order("message_index", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data: latestExerciseLog } = await db
    .from("exercise_logs")
    .select("exercise_type, reps_completed, duration_seconds")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const latestToolMessage = [...(data ?? [])]
    .reverse()
    .find((m) => m.mode === "tool");

  const exerciseKey = (latestExerciseLog?.exercise_type ??
    latestToolMessage?.exercise_triggered) as ExerciseKey | null;

  const latestExercise: ToolModePayload | null = exerciseKey
    ? {
        message: latestToolMessage?.bot_response ?? "",
        exercise: exerciseKey,
        reps: latestExerciseLog?.reps_completed ?? 10,
        duration_seconds: latestExerciseLog?.duration_seconds ?? 60,
        reason: latestToolMessage?.bot_response ?? "Suggested from prior tool response.",
      }
    : null;

  return NextResponse.json({ messages: data ?? [], latestExercise });
}
