"use client";

import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import type { ExerciseKey } from "@/types";
import { getExerciseLottieSrc } from "@/lib/exercises/lottie-map";
import { cn } from "@/lib/utils";

type Props = {
  exercise: ExerciseKey;
  className?: string;
  loop?: boolean;
  autoplay?: boolean;
};

export function LottieExercise({
  exercise,
  className,
  loop = true,
  autoplay = true,
}: Props) {
  const src = getExerciseLottieSrc(exercise);

  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#FFF8FA] to-stone-50 ring-1 ring-stone-100",
        className
      )}
    >
      <DotLottieReact
        src={src}
        loop={loop}
        autoplay={autoplay}
        className="size-full max-h-[min(52vw,260px)] min-h-[200px] w-full object-contain"
        aria-hidden
      />
    </div>
  );
}
