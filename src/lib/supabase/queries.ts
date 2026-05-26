import type {
  Message,
  MindGraphMode,
  SelectedModel,
  SessionRow,
  UserIntakeLogRow,
  UserIntakePayload,
} from "@/types";

import { createServiceClient } from "./service";

export async function getNextMessageIndex(sessionId: string): Promise<number> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("chat_logs")
    .select("message_index")
    .eq("session_id", sessionId)
    .order("message_index", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return (data?.message_index ?? -1) + 1;
}

export async function createSession(
  modelUsed: SelectedModel,
  userId?: string | null,
  title?: string | null
) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("sessions")
    .insert({
      model_used: modelUsed,
      user_id: userId ?? null,
      title: title ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function listSessionsForUser(
  userId: string,
  limit = 40
): Promise<SessionRow[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("sessions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as SessionRow[];
}

export async function insertChatLog(input: {
  sessionId: string;
  messageIndex: number;
  userMessage: string;
  botResponse: string;
  mode: MindGraphMode;
  modelUsed: SelectedModel;
  latencyMs: number;
  distressScore: number | null;
  sentimentShift: number | null;
  exerciseTriggered: string | null;
  flagged: boolean;
  flagReason: string | null;
}) {
  const supabase = createServiceClient();
  const { error } = await supabase.from("chat_logs").insert({
    session_id: input.sessionId,
    message_index: input.messageIndex,
    user_message: input.userMessage,
    bot_response: input.botResponse,
    mode: input.mode,
    model_used: input.modelUsed,
    latency_ms: input.latencyMs,
    distress_score: input.distressScore,
    sentiment_shift: input.sentimentShift,
    exercise_triggered: input.exerciseTriggered,
    flagged: input.flagged,
    flag_reason: input.flagReason,
  });
  if (error) throw error;
}

export async function incrementSessionMessageCount(sessionId: string) {
  const supabase = createServiceClient();
  const { data: row } = await supabase
    .from("sessions")
    .select("total_messages")
    .eq("id", sessionId)
    .single();
  const next = (row?.total_messages ?? 0) + 1;
  const { error } = await supabase
    .from("sessions")
    .update({ total_messages: next })
    .eq("id", sessionId);
  if (error) throw error;
  return next;
}

export async function patchSessionAfterTurn(input: {
  sessionId: string;
  firstDistressOfSession: number | null;
  latestDistress: number;
}) {
  const supabase = createServiceClient();
  const { data: session, error: fetchErr } = await supabase
    .from("sessions")
    .select("entry_distress")
    .eq("id", input.sessionId)
    .single();
  if (fetchErr) throw fetchErr;

  const updates: Record<string, unknown> = {
    exit_distress: input.latestDistress,
  };
  if (session?.entry_distress == null && input.firstDistressOfSession != null) {
    updates.entry_distress = input.firstDistressOfSession;
  }
  const entry =
    (session?.entry_distress as number | null) ?? input.firstDistressOfSession;
  if (entry != null) {
    updates.relief_delta = entry - input.latestDistress;
  }
  const { error } = await supabase
    .from("sessions")
    .update(updates)
    .eq("id", input.sessionId);
  if (error) throw error;
}

export type ChatLogRowDb = {
  id: string;
  session_id: string | null;
  message_index: number;
  user_message: string;
  bot_response: string;
  mode: string;
  model_used: string;
  latency_ms: number;
  distress_score: number | null;
  sentiment_shift: number | null;
  exercise_triggered: string | null;
  flagged: boolean;
  flag_reason: string | null;
  created_at: string;
};

export async function fetchChatLogsForSession(
  sessionId: string
): Promise<ChatLogRowDb[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("chat_logs")
    .select("*")
    .eq("session_id", sessionId)
    .order("message_index", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ChatLogRowDb[];
}

export function chatLogsToMessages(
  rows: Pick<ChatLogRowDb, "user_message" | "bot_response">[]
): Message[] {
  const messages: Message[] = [];
  for (const row of rows) {
    messages.push({ role: "user", content: row.user_message });
    messages.push({ role: "assistant", content: row.bot_response });
  }
  return messages;
}

export async function getModeCounts(sessionId: string): Promise<{
  mirrorCount: number;
  guideCount: number;
}> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("chat_logs")
    .select("mode")
    .eq("session_id", sessionId);
  if (error) throw error;
  let mirrorCount = 0;
  let guideCount = 0;
  for (const row of data ?? []) {
    if (row.mode === "mirror") mirrorCount++;
    if (row.mode === "guide") guideCount++;
  }
  return { mirrorCount, guideCount };
}

export async function listRecentSessions(
  limit = 50,
  userId?: string | null
): Promise<SessionRow[]> {
  const supabase = createServiceClient();
  let query = supabase
    .from("sessions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as SessionRow[];
}

export async function countFlaggedChatLogs(): Promise<number> {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("chat_logs")
    .select("id", { count: "exact", head: true })
    .eq("flagged", true);
  if (error) throw error;
  return count ?? 0;
}

export async function insertUserIntakeLog(input: {
  sessionId: string;
  intake: UserIntakePayload;
}) {
  const supabase = createServiceClient();
  const { error } = await supabase.from("user_intake_logs").insert({
    session_id: input.sessionId,
    mood: input.intake.mood,
    energy_level: input.intake.energyLevel,
    sleep_hours: input.intake.sleepHours,
    stressors: input.intake.stressors,
    preferred_support: input.intake.preferredSupport,
    notes: input.intake.notes || null,
  });
  if (error) throw error;
}

export async function listRecentIntakeLogs(limit = 120): Promise<UserIntakeLogRow[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("user_intake_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.warn("[MindBridge] listRecentIntakeLogs", error.message);
    return [];
  }
  return (data ?? []) as UserIntakeLogRow[];
}

/** Intake logs scoped to sessions that belong to a specific user. */
export async function listIntakeLogsForUser(
  userId: string,
  limit = 80
): Promise<UserIntakeLogRow[]> {
  const supabase = createServiceClient();
  // Join via session_id → sessions.user_id
  const { data, error } = await supabase
    .from("user_intake_logs")
    .select("*, sessions!inner(user_id)")
    .eq("sessions.user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.warn("[MindBridge] listIntakeLogsForUser", error.message);
    return [];
  }
  return (data ?? []) as UserIntakeLogRow[];
}

/** Recent chat logs for the admin view (all users). */
export async function listRecentChatLogs(limit = 100): Promise<ChatLogRowDb[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("chat_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as ChatLogRowDb[];
}

/** Count distinct users that have at least one session. */
export async function countActiveUsers(): Promise<number> {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("sessions")
    .select("user_id", { count: "exact", head: false });
  if (error) return 0;
  // count distinct — Supabase doesn't expose DISTINCT COUNT directly via JS client
  // so we fetch all user_ids and deduplicate
  const { data } = await supabase
    .from("sessions")
    .select("user_id")
    .not("user_id", "is", null);
  const unique = new Set((data ?? []).map((r: { user_id: string }) => r.user_id));
  return unique.size;
}
