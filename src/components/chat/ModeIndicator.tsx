"use client";

import type { MindGraphMode } from "@/types";
import { AlertTriangle } from "lucide-react";

type Props = {
  mode: MindGraphMode | null;
  distress: number | null;
  flagged?: boolean;
};

export function ModeIndicator({ mode, distress, flagged }: Props) {
  if (!mode && distress == null && !flagged) return null;
  return (
    <section
      aria-label="Session status"
      className="flex flex-col gap-1.5 sm:items-end"
    >
      <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-stone-400 sm:text-right">
        Session
      </p>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        {mode ? (
          <span className="inline-flex items-center rounded-full border border-[#ffe7df] bg-[#fff6f1] px-3 py-1.5 text-xs font-medium capitalize text-[#e85b3a]">
            {mode}
          </span>
        ) : null}
        {distress != null ? (
          <span
            className="inline-flex items-center rounded-full border border-stone-100 bg-stone-50 px-3 py-1.5 text-xs text-stone-600"
            title="Self-reported distress score from this turn"
          >
            Distress{" "}
            <span className="mx-0.5 font-semibold tabular-nums text-stone-900">
              {distress}
            </span>
            <span className="text-stone-400">/10</span>
          </span>
        ) : null}
        {flagged ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200/90 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-900">
            <AlertTriangle
              className="size-3.5 shrink-0 text-red-600"
              aria-hidden
            />
            Flagged — alert sent
          </span>
        ) : null}
      </div>
    </section>
  );
}
