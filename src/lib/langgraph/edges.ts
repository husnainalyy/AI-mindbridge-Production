import type { MindBridgeGraphState } from "./state";

const READY_KEYWORDS = [
  "what can i do",
  "help me",
  "i need something",
  "fix this",
  "make it stop",
] as const;

/**
 * Mode routing from `context.md` — evaluated in order; LLM cannot override.
 */
export function determineModeTransition(
  state: MindBridgeGraphState
): "mirror" | "guide" | "tool" {
  const { mirrorCount, guideCount, currentDistress, messages } = state;
  const lastMessage = messages.length
    ? messages[messages.length - 1].content.toLowerCase()
    : "";

  if (mirrorCount < 2) return "mirror";
  if (currentDistress > 7) return "mirror";
  if (mirrorCount >= 2 && currentDistress > 4) return "guide";
  if (guideCount >= 2 && currentDistress <= 6) return "tool";
  if (READY_KEYWORDS.some((k) => lastMessage.includes(k))) return "tool";
  return "guide";
}
