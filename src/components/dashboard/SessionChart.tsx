"use client";

import type { SessionRow, UserIntakeLogRow } from "@/types";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Props = {
  sessions: SessionRow[];
  intakeLogs: UserIntakeLogRow[];
  className?: string;
};

function shortDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function dayKey(iso: string) {
  return new Date(iso).toISOString().slice(0, 10);
}

export function SessionChart({ sessions, intakeLogs, className }: Props) {
  const ordered = [...sessions]
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

  const latest = [...ordered].reverse();
  const recent = ordered.slice(-7);

  const trendByDay = Array.from(
    ordered.reduce((acc, s) => {
      const key = dayKey(s.created_at);
      const cur = acc.get(key) ?? { key, messages: 0, sessions: 0 };
      cur.messages += s.total_messages ?? 0;
      cur.sessions += 1;
      acc.set(key, cur);
      return acc;
    }, new Map<string, { key: string; messages: number; sessions: number }>())
  )
    .map(([, v]) => v)
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-7)
    .map((d) => ({
      label: shortDate(d.key),
      messages: d.messages,
      sessions: d.sessions,
    }));

  const modelMix = Array.from(
    ordered.reduce((acc, s) => {
      const key = s.model_used || "unknown";
      acc.set(key, (acc.get(key) ?? 0) + 1);
      return acc;
    }, new Map<string, number>())
  ).map(([name, value]) => ({ name, value }));

  const distressData = recent.map((s) => ({
    label: shortDate(s.created_at),
    entry: s.entry_distress ?? 0,
    exit: s.exit_distress ?? 0,
    id: s.id.slice(0, 8),
  }));

  const statusMix = [
    {
      name: "completed",
      value: ordered.filter((s) => s.completed).length,
      color: "#7fb89a",
    },
    {
      name: "active",
      value: ordered.filter((s) => !s.completed).length,
      color: "#e85b3a",
    },
  ];

  const moodCounts = Array.from(
    intakeLogs.reduce((acc, row) => {
      const key = row.mood ?? "unknown";
      acc.set(key, (acc.get(key) ?? 0) + 1);
      return acc;
    }, new Map<string, number>())
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (ordered.length === 0) {
    return (
      <div
        className={`flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-stone-200 bg-white/60 text-sm text-stone-500 ${className ?? ""}`}
      >
        No sessions yet — chat on the home flow to see activity here.
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className ?? ""}`}>
      <div className="grid gap-4 xl:grid-cols-12">
        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-8">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Lead Trend (Last 7 Days)
            </h3>
            <p className="text-xs text-stone-500">
              Session count and message volume over time.
            </p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendByDay} margin={{ left: -8, right: 12, top: 8 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  className="stroke-stone-200/80"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e7e5e4", fontSize: "12px" }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="messages"
                  name="Messages"
                  stroke="#e85b3a"
                  fill="#ffd9cc"
                  fillOpacity={0.55}
                />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  name="Sessions"
                  stroke="#222222"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-4">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">Status Mix</h3>
            <p className="text-xs text-stone-500">Completed vs active sessions.</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusMix}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={54}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {statusMix.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e7e5e4", fontSize: "12px" }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-7">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Distress Shift
            </h3>
            <p className="text-xs text-stone-500">
              Entry vs exit distress for recent sessions.
            </p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={distressData} margin={{ left: -8, right: 12, top: 8 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  className="stroke-stone-200/80"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 10]}
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e7e5e4", fontSize: "12px" }}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload as { id?: string } | undefined;
                    return row?.id ? `Session …${row.id}` : "";
                  }}
                />
                <Legend iconSize={10} wrapperStyle={{ fontSize: "12px" }} />
                <Line
                  type="monotone"
                  dataKey="entry"
                  name="Entry distress"
                  stroke="#d97706"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="exit"
                  name="Exit distress"
                  stroke="#7fb89a"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-5">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">Model Usage</h3>
            <p className="text-xs text-stone-500">Distribution by model.</p>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelMix} margin={{ left: 0, right: 12, top: 8 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                  className="stroke-stone-200/80"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#78716c" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: "12px", border: "1px solid #e7e5e4", fontSize: "12px" }}
                />
                <Bar dataKey="value" name="Sessions" fill="#e85b3a" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-7">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Top Sessions
            </h3>
            <p className="text-xs text-stone-500">
              Most recent sessions with core health metrics.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-2 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-stone-400">
                  <th className="px-2 py-1">Session</th>
                  <th className="px-2 py-1">Date</th>
                  <th className="px-2 py-1">Messages</th>
                  <th className="px-2 py-1">Relief Δ</th>
                  <th className="px-2 py-1">Status</th>
                </tr>
              </thead>
              <tbody>
                {latest.slice(0, 8).map((s) => (
                  <tr key={s.id} className="rounded-xl bg-stone-50/70 text-stone-700">
                    <td className="rounded-l-xl px-2 py-2 font-mono text-xs text-stone-600">
                      …{s.id.slice(0, 8)}
                    </td>
                    <td className="px-2 py-2">{shortDate(s.created_at)}</td>
                    <td className="px-2 py-2 tabular-nums">{s.total_messages ?? 0}</td>
                    <td className="px-2 py-2 tabular-nums">
                      {s.relief_delta != null ? s.relief_delta.toFixed(1) : "—"}
                    </td>
                    <td className="rounded-r-xl px-2 py-2">
                      <span
                        className={
                          s.completed
                            ? "rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700"
                            : "rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-700"
                        }
                      >
                        {s.completed ? "completed" : "active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-5">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Relief Pipeline
            </h3>
            <p className="text-xs text-stone-500">
              Sessions bucketed by relief performance.
            </p>
          </div>
          <div className="space-y-2">
            {[
              {
                label: "High relief (>= 2.0)",
                count: ordered.filter((s) => (s.relief_delta ?? 0) >= 2).length,
                bar: "bg-emerald-400",
              },
              {
                label: "Moderate relief (0 - 1.9)",
                count: ordered.filter((s) => (s.relief_delta ?? 0) > 0 && (s.relief_delta ?? 0) < 2).length,
                bar: "bg-amber-400",
              },
              {
                label: "No relief (<= 0)",
                count: ordered.filter((s) => (s.relief_delta ?? 0) <= 0).length,
                bar: "bg-rose-400",
              },
            ].map((row) => {
              const pct = ordered.length > 0 ? (row.count / ordered.length) * 100 : 0;
              return (
                <div key={row.label} className="rounded-xl border border-stone-100 p-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-stone-600">
                    <span>{row.label}</span>
                    <span className="tabular-nums">{row.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div className={`h-full ${row.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-7">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              User Check-in Data
            </h3>
            <p className="text-xs text-stone-500">
              Structured answers submitted by users from chat options.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-2 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-stone-400">
                  <th className="px-2 py-1">Session</th>
                  <th className="px-2 py-1">Mood</th>
                  <th className="px-2 py-1">Energy</th>
                  <th className="px-2 py-1">Sleep</th>
                  <th className="px-2 py-1">Stressors</th>
                </tr>
              </thead>
              <tbody>
                {intakeLogs.slice(0, 8).map((row) => (
                  <tr key={row.id} className="rounded-xl bg-stone-50/70 text-stone-700">
                    <td className="rounded-l-xl px-2 py-2 font-mono text-xs text-stone-600">
                      …{(row.session_id ?? "").slice(0, 8) || "n/a"}
                    </td>
                    <td className="px-2 py-2 capitalize">{row.mood ?? "—"}</td>
                    <td className="px-2 py-2 tabular-nums">{row.energy_level ?? "—"}</td>
                    <td className="px-2 py-2 tabular-nums">
                      {row.sleep_hours != null ? `${row.sleep_hours}h` : "—"}
                    </td>
                    <td className="rounded-r-xl px-2 py-2">
                      {Array.isArray(row.stressors) && row.stressors.length
                        ? row.stressors.slice(0, 3).join(", ")
                        : "—"}
                    </td>
                  </tr>
                ))}
                {intakeLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-2 py-3 text-sm text-stone-400">
                      No intake logs yet. Ask users to fill the chat check-in options.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm xl:col-span-5">
          <div className="mb-3">
            <h3 className="font-serif text-lg font-medium text-stone-900">
              Top Moods
            </h3>
            <p className="text-xs text-stone-500">
              Most selected emotional states from check-ins.
            </p>
          </div>
          <div className="space-y-2">
            {moodCounts.map(([label, count]) => {
              const pct = intakeLogs.length > 0 ? (count / intakeLogs.length) * 100 : 0;
              return (
                <div key={label} className="rounded-xl border border-stone-100 p-3">
                  <div className="mb-1 flex items-center justify-between text-xs text-stone-600">
                    <span className="capitalize">{label}</span>
                    <span className="tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full bg-[#B86E8A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {moodCounts.length === 0 ? (
              <p className="text-sm text-stone-400">No mood data yet.</p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
