"use client";

import { cn } from "@/lib/utils";

type Props = {
  className?: string;
};

export function ThinkingIndicator({ className }: Props) {
  return (
    <div
      className={cn(
        "flex max-w-[min(92%,34rem)] items-center gap-3 rounded-[1.35rem] border border-stone-100 bg-white/90 px-4 py-3.5 text-sm text-stone-500 shadow-sm backdrop-blur-sm",
        className
      )}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="sr-only">MindBridge is preparing a reply.</span>
      <span className="flex gap-1" aria-hidden>
        {[0, 120, 240].map((delay) => (
          <span
            key={delay}
            className="size-2 rounded-full bg-[#e85b3a]/55 motion-reduce:opacity-80 motion-safe:animate-bounce"
            style={{ animationDelay: `${delay}ms`, animationDuration: "0.9s" }}
          />
        ))}
      </span>
      <span className="font-medium text-stone-600">MindBridge is thinking…</span>
    </div>
  );
}
