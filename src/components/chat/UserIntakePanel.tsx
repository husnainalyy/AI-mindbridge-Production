"use client";

import type { SolutionPreference, UserIntakePayload, UserMood } from "@/types";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const moods: { id: UserMood; label: string }[] = [
  { id: "overwhelmed", label: "Overwhelmed" },
  { id: "anxious", label: "Anxious" },
  { id: "sad", label: "Sad" },
  { id: "angry", label: "Angry" },
  { id: "stressed", label: "Stressed" },
  { id: "okay", label: "Okay" },
];

const stressorOptions = [
  "work",
  "relationships",
  "sleep",
  "family",
  "study",
  "money",
];

const supportOptions: { id: SolutionPreference; label: string }[] = [
  { id: "plan", label: "Action plan" },
  { id: "breathing", label: "Breathing" },
  { id: "movement", label: "Movement" },
  { id: "mixed", label: "Mixed" },
];

type Props = {
  value: UserIntakePayload;
  disabled?: boolean;
  onChange: (next: UserIntakePayload) => void;
};

function toggleInList(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export function hasIntakeData(v: UserIntakePayload): boolean {
  return Boolean(
    v.mood ||
      v.energyLevel != null ||
      v.sleepHours != null ||
      v.stressors.length ||
      v.preferredSupport ||
      v.notes.trim()
  );
}

export function intakeSummary(v: UserIntakePayload): string {
  const parts = [
    v.mood ? `mood: ${v.mood}` : null,
    v.energyLevel != null ? `energy: ${v.energyLevel}/10` : null,
    v.sleepHours != null ? `sleep: ${v.sleepHours}h` : null,
    v.stressors.length ? `stressors: ${v.stressors.join(", ")}` : null,
    v.preferredSupport ? `support: ${v.preferredSupport}` : null,
  ].filter(Boolean);
  return parts.join(" · ");
}

export function UserIntakePanel({ value, disabled, onChange }: Props) {
  return (
    <div className="space-y-3 rounded-2xl border border-stone-100 bg-stone-50/60 p-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Quick check-in (optional)
        </p>
        <p className="text-xs text-stone-400">
          Select options to help MindBridge personalize support and dashboard insights.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-stone-500">Mood</p>
        <div className="flex flex-wrap gap-2">
          {moods.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({ ...value, mood: value.mood === m.id ? null : m.id })
              }
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                value.mood === m.id
                  ? "border-[#e85b3a]/30 bg-[#fff1eb] text-[#cc4f32]"
                  : "border-stone-200 bg-white text-stone-600"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="text-xs font-medium text-stone-500">Energy (1-10)</span>
          <Input
            type="number"
            disabled={disabled}
            min={1}
            max={10}
            value={value.energyLevel ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                energyLevel:
                  e.currentTarget.value === ""
                    ? null
                    : Math.min(10, Math.max(1, Number(e.currentTarget.value))),
              })
            }
            className="h-9 bg-white"
          />
        </label>
        <label className="space-y-1">
          <span className="text-xs font-medium text-stone-500">Sleep hours</span>
          <Input
            type="number"
            disabled={disabled}
            min={0}
            max={12}
            step={0.5}
            value={value.sleepHours ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                sleepHours:
                  e.currentTarget.value === ""
                    ? null
                    : Math.min(12, Math.max(0, Number(e.currentTarget.value))),
              })
            }
            className="h-9 bg-white"
          />
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-stone-500">Main stressors</p>
        <div className="flex flex-wrap gap-2">
          {stressorOptions.map((item) => (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({ ...value, stressors: toggleInList(value.stressors, item) })
              }
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs capitalize",
                value.stressors.includes(item)
                  ? "border-[#e85b3a]/30 bg-[#fff1eb] text-[#cc4f32]"
                  : "border-stone-200 bg-white text-stone-600"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-stone-500">Preferred support now</p>
        <div className="flex flex-wrap gap-2">
          {supportOptions.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              onClick={() =>
                onChange({
                  ...value,
                  preferredSupport:
                    value.preferredSupport === item.id ? null : item.id,
                })
              }
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs",
                value.preferredSupport === item.id
                  ? "border-[#e85b3a]/30 bg-[#fff1eb] text-[#cc4f32]"
                  : "border-stone-200 bg-white text-stone-600"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <label className="space-y-1">
        <span className="text-xs font-medium text-stone-500">Notes (optional)</span>
        <Textarea
          disabled={disabled}
          value={value.notes}
          onChange={(e) => onChange({ ...value, notes: e.currentTarget.value })}
          className="min-h-16 bg-white text-sm"
          placeholder="Any context you want the assistant to consider..."
        />
      </label>
    </div>
  );
}
