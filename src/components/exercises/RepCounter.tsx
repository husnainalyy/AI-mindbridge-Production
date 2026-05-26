"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  /** Suggested reps from MindBridge tool mode. */
  targetReps: number;
  /** Optional soft timer (seconds) — counts down while modal is open. */
  durationSeconds?: number;
  className?: string;
};

export function RepCounter({
  targetReps,
  durationSeconds,
  className,
}: Props) {
  const [reps, setReps] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    durationSeconds && durationSeconds > 0 ? durationSeconds : 0
  );

  useEffect(() => {
    if (!durationSeconds || durationSeconds <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [durationSeconds]);

  const pct = targetReps > 0 ? Math.min(100, (reps / targetReps) * 100) : 0;
  const metTarget = reps >= targetReps;

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            Your reps
          </p>
          <p
            className="font-serif text-3xl font-medium tabular-nums text-stone-900"
            aria-live="polite"
            aria-atomic="true"
          >
            {reps}
            <span className="text-lg font-normal text-stone-400">
              {" "}
              / {targetReps}
            </span>
          </p>
        </div>
        {durationSeconds && durationSeconds > 0 ? (
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Timer
            </p>
            <p className="font-mono text-lg tabular-nums text-stone-700">
              {Math.floor(secondsLeft / 60)
                .toString()
                .padStart(2, "0")}
              :{(secondsLeft % 60).toString().padStart(2, "0")}
            </p>
          </div>
        ) : null}
      </div>

      <div
        className="h-2.5 overflow-hidden rounded-full bg-stone-100"
        role="progressbar"
        aria-valuenow={reps}
        aria-valuemin={0}
        aria-valuemax={targetReps}
        aria-label="Reps progress"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-out",
            metTarget ? "bg-[#7fb89a]" : "bg-[#B86E8A]"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 rounded-full border-stone-200"
          onClick={() => setReps((r) => Math.max(0, r - 1))}
          aria-label="Remove one rep"
        >
          <Minus className="size-4" />
        </Button>
        <Button
          type="button"
          className="h-11 min-w-[8rem] rounded-full bg-[#222222] px-6 text-white hover:bg-black"
          onClick={() => setReps((r) => r + 1)}
        >
          <Plus className="mr-1 inline size-4 align-text-bottom" />
          Add rep
        </Button>
      </div>

      {metTarget ? (
        <p className="text-center text-sm font-medium text-emerald-800">
          Nice — you hit the suggested reps. Stop whenever feels right.
        </p>
      ) : (
        <p className="text-center text-xs text-stone-500">
          Tap “Add rep” each time you complete one movement. This is for you,
          not a test.
        </p>
      )}
    </div>
  );
}
