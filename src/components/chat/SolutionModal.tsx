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
import { LottieExercise } from "@/components/exercises/LottieExercise";
import { EXERCISE_LABEL } from "@/lib/exercises/lottie-map";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  solutionText: string;
  exercise: ToolModePayload | null;
};

export function SolutionModal({
  open,
  onOpenChange,
  solutionText,
  exercise,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className="max-h-[90vh] max-w-[calc(100%-1.5rem)] overflow-y-auto p-0 sm:max-w-2xl"
      >
        <DialogHeader className="border-b border-stone-100 bg-white/90 px-5 pb-4 pt-5 text-left">
          <DialogTitle className="font-serif text-xl text-stone-900">
            Your personalized solution
          </DialogTitle>
          <DialogDescription className="text-sm text-stone-500">
            Review this guidance and follow what feels safe and useful for you.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 px-5 py-5">
          <section className="rounded-xl border border-stone-100 bg-stone-50/60 p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
              Action guidance
            </h3>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-stone-700">
              {solutionText || "No solution has been generated yet."}
            </p>
          </section>

          {exercise ? (
            <section className="space-y-3 rounded-xl border border-[#FBC2D1]/40 bg-[#FFF8FA] p-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9d5a78]">
                  Optional movement support
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  {EXERCISE_LABEL[exercise.exercise]} · {exercise.reps} reps ·{" "}
                  {exercise.duration_seconds}s
                </p>
              </div>
              <LottieExercise
                exercise={exercise.exercise}
                className="min-h-[180px] bg-white"
              />
              <p className="text-sm text-stone-600">{exercise.reason}</p>
            </section>
          ) : null}
        </div>

        <div className="flex justify-end border-t border-stone-100 bg-stone-50/50 px-5 py-4">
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
