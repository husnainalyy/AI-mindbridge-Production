"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { ToolModePayload } from "@/types";
import { EXERCISE_LABEL } from "@/lib/exercises/lottie-map";
import { LottieExercise } from "./LottieExercise";
import { RepCounter } from "./RepCounter";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercise: ToolModePayload;
  /** Bumps when the user starts a new guided rep session (remounts rep counter). */
  repSessionKey: number;
};

export function ExerciseModal({
  open,
  onOpenChange,
  exercise,
  repSessionKey,
}: Props) {
  const title = EXERCISE_LABEL[exercise.exercise] ?? exercise.exercise;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="max-h-[min(92vh,640px)] max-w-[calc(100%-1.5rem)] gap-0 overflow-y-auto p-0 sm:max-w-lg"
      >
        <DialogHeader className="border-b border-stone-100 bg-white/90 px-5 pb-4 pt-5 text-left">
          <DialogTitle className="font-serif text-xl text-stone-900">
            Guided movement · {title}
          </DialogTitle>
          <DialogDescription className="text-[15px] leading-relaxed text-stone-600">
            {exercise.message ? (
              <span className="block text-stone-700">{exercise.message}</span>
            ) : null}
            <span className="mt-2 block text-sm text-stone-500">
              Suggested {exercise.reps} reps · about {exercise.duration_seconds}s
              total pace.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-5 py-5">
          <LottieExercise exercise={exercise.exercise} />
          {exercise.reason ? (
            <p className="rounded-xl border border-stone-100 bg-stone-50/80 px-4 py-3 text-sm leading-relaxed text-stone-700">
              {exercise.reason}
            </p>
          ) : null}
          <RepCounter
            key={repSessionKey}
            targetReps={exercise.reps}
            durationSeconds={exercise.duration_seconds}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-stone-100 bg-stone-50/50 px-5 py-4">
          <Button
            type="button"
            variant="outline"
            className="rounded-full border-stone-200"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
