/** Shared MindBridge types (Phase 1). */

export type ChatRole = "user" | "assistant";

export interface Message {
  role: ChatRole;
  content: string;
}

export type MindGraphMode = "mirror" | "guide" | "tool";

export type SelectedModel =
  | "gpt-4o"
  | "gpt-3.5-turbo"
  | "llama-3.3-70b"
  | "mixtral-8x7b"
  | "gemma2-9b";

export type ExerciseKey =
  | "jumping_jacks"
  | "pushups"
  | "squats"
  | "stretching";

/** Tool mode LLM JSON (Phase 2 / context.md). */
export interface ToolModePayload {
  message: string;
  exercise: ExerciseKey;
  reps: number;
  duration_seconds: number;
  reason: string;
}

export type UserMood =
  | "overwhelmed"
  | "anxious"
  | "sad"
  | "angry"
  | "stressed"
  | "okay";

export type SolutionPreference = "plan" | "breathing" | "movement" | "mixed";

export interface UserIntakePayload {
  mood: UserMood | null;
  energyLevel: number | null; // 1-10
  sleepHours: number | null; // 0-12
  stressors: string[];
  preferredSupport: SolutionPreference | null;
  notes: string;
}

/** Plain state shape for APIs / DB — mirrors context MindBridgeState. */
export interface MindBridgeSessionState {
  sessionId: string;
  messages: Message[];
  currentMode: MindGraphMode;
  messageCount: number;
  distressHistory: number[];
  currentDistress: number;
  mirrorCount: number;
  guideCount: number;
  exerciseTriggered: boolean;
  selectedModel: SelectedModel;
  turningPointMessage: number | null;
  flagged: boolean;
}

export interface SessionRow {
  id: string;
  created_at: string;
  user_id: string | null;
  title: string | null;
  model_used: string;
  entry_distress: number | null;
  exit_distress: number | null;
  relief_delta: number | null;
  total_messages: number;
  turning_point_message: number | null;
  user_satisfaction: number | null;
  completed: boolean;
}

export interface ChatLogRow {
  id: string;
  session_id: string | null;
  message_index: number;
  user_message: string;
  bot_response: string;
  mode: MindGraphMode;
  model_used: string;
  latency_ms: number;
  distress_score: number | null;
  sentiment_shift: number | null;
  exercise_triggered: string | null;
  flagged: boolean;
  flag_reason: string | null;
  created_at: string;
}

export interface ExerciseLogRow {
  id: string;
  session_id: string | null;
  exercise_type: string;
  reps_completed: number | null;
  duration_seconds: number | null;
  before_rating: number | null;
  after_rating: number | null;
  created_at: string;
}

export interface UserIntakeLogRow {
  id: string;
  session_id: string | null;
  mood: UserMood | null;
  energy_level: number | null;
  sleep_hours: number | null;
  stressors: string[] | null;
  preferred_support: SolutionPreference | null;
  notes: string | null;
  created_at: string;
}

/** One graph turn output for the chat API (Phase 3 will wire route). */
export interface GraphRunResult {
  response: string;
  mode: MindGraphMode;
  exercise: ToolModePayload | null;
  distressScore: number;
  sentimentShift: number | null;
  flagged: boolean;
  flagReason: string | null;
  relevanceScore: number | null;
}

/** POST /api/chat JSON response. */
export interface ChatApiResponse {
  response: string;
  mode: MindGraphMode;
  exercise: ToolModePayload | null;
  distressScore: number;
  sessionId: string;
  flagged: boolean;
  flagReason: string | null;
  latencyMs: number;
}
