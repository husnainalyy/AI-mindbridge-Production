import type { ExerciseKey } from "@/types";

/** Maps API `ExerciseKey` → files in `/public/animations` (names differ slightly). */
export const EXERCISE_LOTTIE_SRC: Record<ExerciseKey, string> = {
  jumping_jacks: "/animations/jumpingjack.lottie",
  pushups: "/animations/Pushups.lottie",
  squats: "/animations/squat.lottie",
  stretching: "/animations/stretching.lottie",
};

export const EXERCISE_LABEL: Record<ExerciseKey, string> = {
  jumping_jacks: "Jumping jacks",
  pushups: "Pushups",
  squats: "Squats",
  stretching: "Stretching",
};

export function getExerciseLottieSrc(key: ExerciseKey): string {
  return EXERCISE_LOTTIE_SRC[key];
}
