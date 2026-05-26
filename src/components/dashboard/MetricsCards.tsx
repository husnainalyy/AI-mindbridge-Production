"use client";

import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Flag,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type DashboardMetrics = {
  sessionCount: number;
  totalMessages: number;
  avgReliefDelta: number | null;
  flaggedTurns: number;
  completedSessions: number;
  activeSessions: number;
  avgMessagesPerSession: number;
  highReliefSessions: number;
};

type Props = {
  metrics: DashboardMetrics;
  isLoading?: boolean;
};

function Card({
  label,
  value,
  hint,
  icon: Icon,
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: typeof Activity;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-stone-100 bg-white/90 p-5 shadow-sm backdrop-blur-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
            {label}
          </p>
          <p className="mt-2 font-serif text-2xl font-medium tabular-nums tracking-tight text-stone-900">
            {value}
          </p>
          {hint ? (
            <p className="mt-1.5 text-xs leading-snug text-stone-500">{hint}</p>
          ) : null}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fff6f1] text-[#e85b3a] ring-1 ring-[#ffd9cc]/60">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
      </div>
    </div>
  );
}

export function MetricsCards({ metrics, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-[7.25rem] animate-pulse rounded-2xl border border-stone-100 bg-stone-100/60"
          />
        ))}
      </div>
    );
  }

  const relief =
    metrics.avgReliefDelta != null
      ? metrics.avgReliefDelta.toFixed(1)
      : "—";

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card
        label="Total Sessions"
        value={String(metrics.sessionCount)}
        hint="Loaded from recent Supabase logs"
        icon={Sparkles}
      />
      <Card
        label="Total Messages"
        value={String(metrics.totalMessages)}
        hint="User + assistant messages in sessions"
        icon={MessageSquare}
      />
      <Card
        label="Avg Relief Δ"
        value={relief}
        hint="Average entry distress − exit distress"
        icon={Activity}
      />
      <Card
        label="Flagged turns"
        value={String(metrics.flaggedTurns)}
        hint="Safety flags across chat logs"
        icon={Flag}
        className="border-red-100/80 bg-red-50/30"
      />
      <Card
        label="Completed Sessions"
        value={String(metrics.completedSessions)}
        hint="Sessions marked completed"
        icon={CheckCircle2}
      />
      <Card
        label="Active Sessions"
        value={String(metrics.activeSessions)}
        hint="In-progress or not finalized"
        icon={Clock3}
      />
      <Card
        label="Avg Messages / Session"
        value={metrics.avgMessagesPerSession.toFixed(1)}
        hint="Conversation depth benchmark"
        icon={TrendingUp}
      />
      <Card
        label="High Relief Sessions"
        value={String(metrics.highReliefSessions)}
        hint="Relief delta >= 2 points"
        icon={AlertTriangle}
        className="bg-emerald-50/30 border-emerald-100/80"
      />
    </div>
  );
}
