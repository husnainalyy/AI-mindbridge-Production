"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SelectedModel } from "@/types";

type Props = {
  value: SelectedModel;
  onChange: (m: SelectedModel) => void;
  disabled?: boolean;
  /** Sits beside other footer controls; label is screen-reader only. */
  variant?: "default" | "inline";
};

export function ModelSelector({
  value,
  onChange,
  disabled,
  variant = "default",
}: Props) {
  const inline = variant === "inline";

  return (
    <div
      className={
        inline
          ? "flex min-w-0 shrink-0 items-center"
          : "flex w-full flex-col gap-1.5 sm:w-auto sm:max-w-none"
      }
    >
      <label
        htmlFor="chat-model-select"
        className={
          inline
            ? "sr-only"
            : "text-[0.65rem] font-semibold uppercase tracking-wider text-stone-400"
        }
      >
        Model
      </label>
      <Select
        disabled={disabled}
        value={value}
        onValueChange={(v) => onChange(v as SelectedModel)}
      >
        <SelectTrigger
          id="chat-model-select"
          className={
            inline
              ? "h-10 min-h-[44px] w-[min(100%,11rem)] max-w-full rounded-full border-stone-200 bg-stone-50/80 px-3 text-left text-xs text-stone-800 shadow-none sm:w-[min(100%,12.5rem)] sm:text-sm"
              : "h-10 w-full min-h-[44px] rounded-full border-stone-200 bg-white text-left text-stone-800 shadow-sm sm:w-[200px] hover:bg-stone-50/90 focus-visible:border-[#e85b3a]/35 focus-visible:ring-[#ffd9cc]/60"
          }
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent
          className="rounded-xl border-stone-100"
          side={inline ? "top" : "bottom"}
          sideOffset={inline ? 6 : 4}
          align={inline ? "start" : "center"}
          alignItemWithTrigger={!inline}
          positionMethod={inline ? "fixed" : undefined}
          collisionBoundary={
            typeof document !== "undefined"
              ? document.documentElement
              : undefined
          }
          collisionPadding={12}
        >
          <SelectItem value="gpt-4o">GPT-4o · recommended</SelectItem>
          <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo · faster</SelectItem>
          <SelectItem value="llama-3.3-70b">Llama 3.3 70B · open-source</SelectItem>
          <SelectItem value="mixtral-8x7b">Mixtral 8×7B · open-source</SelectItem>
          <SelectItem value="gemma2-9b">Gemma 2 9B · open-source</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
