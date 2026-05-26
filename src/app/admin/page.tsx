"use client";

import { cn } from "@/lib/utils";
import type { ChatLogRow, SessionRow, UserIntakeLogRow } from "@/types";
import {
  Activity,
  AlertTriangle,
  Bot,
  ChartColumnBig,
  Flag,
  Gauge,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type AdminData = {
  sessions?: SessionRow[];
  chatLogs?: ChatLogRow[];
  intakeLogs?: UserIntakeLogRow[];
  flaggedTurns?: number;
  activeUsers?: number;
  error?: string;
};

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const MODE_COLOR: Record<string, string> = {
  mirror: "#818cf8",
  guide: "#22c55e",
  tool: "#f97316",
};

export default function AdminPage() {
  const [data, setData] = useState<AdminData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "chatlogs" | "intake" | "flagged">("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/logs");
      const json = (await res.json()) as AdminData;
      if (!res.ok) throw new Error(json.error ?? res.statusText);
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  const sessions = data.sessions ?? [];
  const chatLogs = data.chatLogs ?? [];
  const intakeLogs = data.intakeLogs ?? [];
  const flaggedLogs = chatLogs.filter(l => l.flagged);

  const stats = useMemo(() => {
    const totalMessages = sessions.reduce((a, s) => a + (s.total_messages ?? 0), 0);
    const withDelta = sessions.filter(s => s.relief_delta != null);
    const avgRelief = withDelta.length
      ? withDelta.reduce((a, s) => a + (s.relief_delta ?? 0), 0) / withDelta.length
      : null;
    const avgLatency = chatLogs.length
      ? chatLogs.reduce((a, l) => a + (l.latency_ms ?? 0), 0) / chatLogs.length
      : null;
    return {
      totalSessions: sessions.length,
      totalMessages,
      activeUsers: data.activeUsers ?? 0,
      flaggedTurns: data.flaggedTurns ?? 0,
      avgRelief,
      avgLatency,
    };
  }, [sessions, chatLogs, data.activeUsers, data.flaggedTurns]);

  // Distress trend by day (last 7 days)
  const distressByDay = useMemo(() => {
    const map = new Map<string, { sum: number; count: number }>();
    for (const s of sessions) {
      if (s.relief_delta == null) continue;
      const d = shortDate(s.created_at);
      const prev = map.get(d) ?? { sum: 0, count: 0 };
      map.set(d, { sum: prev.sum + s.relief_delta, count: prev.count + 1 });
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7)
      .map(([date, { sum, count }]) => ({ date, avgRelief: sum / count }));
  }, [sessions]);

  // Mode distribution
  const modeCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of chatLogs) {
      map.set(l.mode, (map.get(l.mode) ?? 0) + 1);
    }
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [chatLogs]);

  // Model usage
  const modelCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      map.set(s.model_used, (map.get(s.model_used) ?? 0) + 1);
    }
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [sessions]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return chatLogs;
    return chatLogs.filter(
      l =>
        l.user_message.toLowerCase().includes(q) ||
        l.bot_response.toLowerCase().includes(q)
    );
  }, [chatLogs, searchQuery]);

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "chatlogs", label: `Chat logs (${chatLogs.length})`, icon: MessageSquare },
    { id: "intake", label: `Check-ins (${intakeLogs.length})`, icon: Activity },
    { id: "flagged", label: `Flagged (${flaggedLogs.length})`, icon: Flag },
  ] as const;

  return (
    <div className="relative min-h-[100dvh] bg-white text-stone-600 selection:bg-[#FBC2D1] selection:text-stone-900">
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute -right-32 top-0 size-72 rounded-full bg-[#FBC2D1]/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 size-64 rounded-full bg-stone-100/50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1400px] px-4 py-5">
        {/* Top bar */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/40 text-[#B86E8A]">
              <Sparkles className="size-4" strokeWidth={1.5} />
            </span>
            <div>
              <h1 className="font-serif text-2xl font-medium text-stone-900">Admin Dashboard</h1>
              <p className="text-xs text-stone-500">All users · sessions · GPT responses</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-full border-stone-200 text-sm")}>
              My dashboard
            </Link>
            <Link href="/chat" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-full border-stone-200 text-sm")}>
              Open chat
            </Link>
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-full border-stone-200")}
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">{error}</div>
        )}

        {/* KPI cards */}
        <div className="mb-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[
            { icon: Users, label: "Active users", value: loading ? "—" : String(stats.activeUsers) },
            { icon: ChartColumnBig, label: "Total sessions", value: loading ? "—" : String(stats.totalSessions) },
            { icon: MessageSquare, label: "Total messages", value: loading ? "—" : String(stats.totalMessages) },
            { icon: Flag, label: "Flagged turns", value: loading ? "—" : String(stats.flaggedTurns), danger: stats.flaggedTurns > 0 },
            { icon: Gauge, label: "Avg relief", value: loading ? "—" : stats.avgRelief != null ? `${stats.avgRelief >= 0 ? "−" : "+"}${Math.abs(stats.avgRelief).toFixed(1)}` : "N/A" },
            { icon: Zap, label: "Avg latency", value: loading ? "—" : stats.avgLatency != null ? `${(stats.avgLatency / 1000).toFixed(1)}s` : "N/A" },
          ].map(({ icon: Icon, label, value, danger }) => (
            <div key={label} className={cn("rounded-2xl border bg-white p-4 shadow-sm", danger ? "border-red-200 bg-red-50/30" : "border-stone-100")}>
              <Icon className={cn("mb-2 size-4", danger ? "text-red-500" : "text-stone-400")} />
              <p className="text-xs uppercase tracking-wider text-stone-400">{label}</p>
              <p className={cn("mt-0.5 font-serif text-2xl font-medium", danger ? "text-red-800" : "text-stone-900")}>{value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="mb-4 flex gap-1 rounded-xl border border-stone-100 bg-stone-50 p-1 w-fit">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors",
                activeTab === t.id
                  ? "bg-white font-medium text-stone-900 shadow-sm"
                  : "text-stone-500 hover:text-stone-700"
              )}
            >
              <t.icon className="size-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="grid gap-4 xl:grid-cols-12">
              <section className="xl:col-span-7 rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                <h2 className="mb-1 font-serif text-lg font-medium text-stone-900">Avg distress relief by day</h2>
                <p className="mb-4 text-xs text-stone-500">Mean relief delta across all users&apos; sessions (positive = improvement)</p>
                {distressByDay.length === 0 ? (
                  <p className="py-10 text-center text-sm text-stone-400">No session distress data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={distressByDay} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4" }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(v: any) => [typeof v === "number" ? v.toFixed(2) : "—", "Avg relief"]}
                      />
                      <Bar dataKey="avgRelief" radius={[6, 6, 0, 0]}>
                        {distressByDay.map((entry, i) => (
                          <Cell key={i} fill={entry.avgRelief >= 0 ? "#22c55e" : "#ef4444"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </section>

              <div className="xl:col-span-5 grid gap-4 content-start">
                <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 font-serif text-base font-medium text-stone-900">Mode distribution</h2>
                  {modeCounts.length === 0 ? (
                    <p className="text-sm text-stone-400">No data.</p>
                  ) : (
                    <div className="flex items-center gap-4">
                      <ResponsiveContainer width={100} height={100}>
                        <PieChart>
                          <Pie data={modeCounts} dataKey="value" cx="50%" cy="50%" innerRadius={28} outerRadius={46}>
                            {modeCounts.map((entry, i) => (
                              <Cell key={i} fill={MODE_COLOR[entry.name] ?? "#B86E8A"} />
                            ))}
                          </Pie>
                          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                          <Tooltip formatter={(v: any, n: any) => [v, String(n)]} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-1.5">
                        {modeCounts.map(({ name, value }) => (
                          <div key={name} className="flex items-center gap-2 text-sm">
                            <span className="size-2.5 rounded-full" style={{ backgroundColor: MODE_COLOR[name] ?? "#B86E8A" }} />
                            <span className="capitalize text-stone-700">{name}</span>
                            <span className="ml-auto tabular-nums text-stone-400">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <h2 className="mb-3 font-serif text-base font-medium text-stone-900">Model usage</h2>
                  {modelCounts.length === 0 ? (
                    <p className="text-sm text-stone-400">No data.</p>
                  ) : (
                    <div className="space-y-2">
                      {modelCounts.map(({ name, value }) => {
                        const pct = sessions.length > 0 ? (value / sessions.length) * 100 : 0;
                        return (
                          <div key={name}>
                            <div className="mb-1 flex justify-between text-xs text-stone-600">
                              <span>{name}</span><span className="tabular-nums">{value}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                              <div className="h-full rounded-full bg-[#B86E8A]" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* All sessions table */}
            <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
              <h2 className="mb-1 font-serif text-lg font-medium text-stone-900">All sessions</h2>
              <p className="mb-4 text-xs text-stone-500">Across all users, newest first</p>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-y-1 text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-stone-400">
                      <th className="px-3 py-1">Title</th>
                      <th className="px-3 py-1">User ID</th>
                      <th className="px-3 py-1">When</th>
                      <th className="px-3 py-1 text-center">Msgs</th>
                      <th className="px-3 py-1 text-center">Entry</th>
                      <th className="px-3 py-1 text-center">Exit</th>
                      <th className="px-3 py-1 text-center">Relief</th>
                      <th className="px-3 py-1">Model</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.slice(0, 20).map(s => (
                      <tr key={s.id} className="bg-stone-50/60">
                        <td className="rounded-l-xl px-3 py-2.5">
                          <span className="line-clamp-1 max-w-[180px] text-stone-800">
                            {s.title ?? `Session ${s.id.slice(0, 8)}`}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-stone-400">
                          {s.user_id ? `…${s.user_id.slice(-8)}` : "anon"}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-stone-500">{timeAgo(s.created_at)}</td>
                        <td className="px-3 py-2.5 text-center tabular-nums">{s.total_messages}</td>
                        <td className="px-3 py-2.5 text-center tabular-nums">{s.entry_distress != null ? s.entry_distress.toFixed(1) : "—"}</td>
                        <td className="px-3 py-2.5 text-center tabular-nums">{s.exit_distress != null ? s.exit_distress.toFixed(1) : "—"}</td>
                        <td className="px-3 py-2.5 text-center">
                          {s.relief_delta != null ? (
                            <span className={cn(
                              "rounded-full px-2 py-0.5 text-xs font-medium",
                              s.relief_delta > 0 ? "bg-emerald-50 text-emerald-700" :
                              s.relief_delta < 0 ? "bg-red-50 text-red-700" : "bg-stone-100 text-stone-500"
                            )}>
                              {s.relief_delta > 0 ? "−" : s.relief_delta < 0 ? "+" : ""}
                              {Math.abs(s.relief_delta).toFixed(1)}
                            </span>
                          ) : "—"}
                        </td>
                        <td className="rounded-r-xl px-3 py-2.5 text-xs text-stone-400">{s.model_used}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* Chat logs tab */}
        {activeTab === "chatlogs" && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search user messages or GPT responses…"
                className="h-10 flex-1 rounded-xl border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none placeholder:text-stone-400 focus:border-[#B86E8A]/50 focus:ring-2 focus:ring-[#FBC2D1]/30"
              />
              <span className="shrink-0 text-xs text-stone-400">{filteredLogs.length} logs</span>
            </div>
            {filteredLogs.length === 0 ? (
              <p className="py-12 text-center text-sm text-stone-400">
                {chatLogs.length === 0 ? "No chat logs yet." : "No results for your search."}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredLogs.slice(0, 50).map(log => (
                  <div
                    key={log.id}
                    className={cn(
                      "rounded-2xl border bg-white p-4 shadow-sm transition-colors",
                      log.flagged ? "border-red-200 bg-red-50/30" : "border-stone-100",
                      expandedLog === log.id && "ring-1 ring-[#FBC2D1]/50"
                    )}
                  >
                    <div
                      className="flex cursor-pointer items-start justify-between gap-4"
                      onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2 py-0.5 text-xs font-medium capitalize"
                            style={{ backgroundColor: MODE_COLOR[log.mode] + "20", color: MODE_COLOR[log.mode] }}
                          >
                            {log.mode}
                          </span>
                          {log.flagged && (
                            <span className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                              <Flag className="size-3" /> flagged
                            </span>
                          )}
                          <span className="text-xs text-stone-400">{timeAgo(log.created_at)}</span>
                          <span className="text-xs text-stone-400">·</span>
                          <span className="text-xs text-stone-400">{(log.latency_ms / 1000).toFixed(1)}s</span>
                          {log.distress_score != null && (
                            <>
                              <span className="text-xs text-stone-400">·</span>
                              <span className="text-xs text-stone-400">distress {log.distress_score.toFixed(1)}</span>
                            </>
                          )}
                        </div>
                        <p className="line-clamp-2 text-sm text-stone-700">
                          <span className="font-medium text-stone-900">User: </span>
                          {log.user_message}
                        </p>
                      </div>
                      <span className="text-xs text-stone-400">{expandedLog === log.id ? "▲" : "▼"}</span>
                    </div>

                    {expandedLog === log.id && (
                      <div className="mt-4 space-y-3">
                        <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
                          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-400">User message</p>
                          <p className="whitespace-pre-wrap text-sm text-stone-800">{log.user_message}</p>
                        </div>
                        <div className="rounded-xl border border-[#FBC2D1]/30 bg-[#FFF8FA] p-3">
                          <div className="mb-1 flex items-center gap-1.5">
                            <Bot className="size-3.5 text-[#B86E8A]" />
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#B86E8A]">GPT response</p>
                            <span className="ml-auto text-xs text-stone-400">{log.model_used}</span>
                          </div>
                          <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{log.bot_response}</p>
                        </div>
                        {log.flagged && log.flag_reason && (
                          <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-red-600">
                              <AlertTriangle className="size-3.5" /> Flag reason
                            </p>
                            <p className="text-sm text-red-800">{log.flag_reason}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Intake check-ins tab */}
        {activeTab === "intake" && (
          <div className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
            <h2 className="mb-1 font-serif text-lg font-medium text-stone-900">All check-in submissions</h2>
            <p className="mb-4 text-xs text-stone-500">Structured data from user check-ins during chat sessions</p>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-1.5 text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-stone-400">
                    <th className="px-3 py-1">Session</th>
                    <th className="px-3 py-1">When</th>
                    <th className="px-3 py-1">Mood</th>
                    <th className="px-3 py-1 text-center">Energy</th>
                    <th className="px-3 py-1 text-center">Sleep</th>
                    <th className="px-3 py-1">Stressors</th>
                    <th className="px-3 py-1">Preferred support</th>
                    <th className="px-3 py-1">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {intakeLogs.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-3 py-8 text-center text-sm text-stone-400">
                        No check-in submissions yet.
                      </td>
                    </tr>
                  ) : intakeLogs.map(l => (
                    <tr key={l.id} className="bg-stone-50/70">
                      <td className="rounded-l-xl px-3 py-2.5 font-mono text-xs text-stone-400">…{(l.session_id ?? "").slice(-8)}</td>
                      <td className="px-3 py-2.5 text-xs text-stone-500">{timeAgo(l.created_at)}</td>
                      <td className="px-3 py-2.5 capitalize">{l.mood ?? "—"}</td>
                      <td className="px-3 py-2.5 text-center tabular-nums">{l.energy_level ?? "—"}</td>
                      <td className="px-3 py-2.5 text-center tabular-nums">{l.sleep_hours != null ? `${l.sleep_hours}h` : "—"}</td>
                      <td className="px-3 py-2.5">
                        {Array.isArray(l.stressors) && l.stressors.length
                          ? l.stressors.slice(0, 3).join(", ")
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 capitalize">{l.preferred_support ?? "—"}</td>
                      <td className="rounded-r-xl px-3 py-2.5 text-xs text-stone-500">
                        {l.notes ? (
                          <span title={l.notes} className="line-clamp-1 max-w-[160px]">{l.notes}</span>
                        ) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Flagged tab */}
        {activeTab === "flagged" && (
          <div className="space-y-3">
            {flaggedLogs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-12 text-center text-sm text-stone-400">
                No flagged conversations. 
              </div>
            ) : flaggedLogs.map(log => (
              <div key={log.id} className="rounded-2xl border border-red-200 bg-red-50/40 p-5 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                    <AlertTriangle className="size-3.5" /> Crisis flag
                  </span>
                  <span className="text-xs text-stone-500">{timeAgo(log.created_at)}</span>
                  <span className="text-xs text-stone-400">session …{(log.session_id ?? "").slice(-8)}</span>
                </div>
                {log.flag_reason && (
                  <p className="mb-3 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs text-red-800">
                    <strong>Flag reason:</strong> {log.flag_reason}
                  </p>
                )}
                <div className="space-y-2">
                  <div className="rounded-xl border border-stone-100 bg-white p-3">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-stone-400">User wrote</p>
                    <p className="text-sm text-stone-800">{log.user_message}</p>
                  </div>
                  <div className="rounded-xl border border-[#FBC2D1]/30 bg-[#FFF8FA] p-3">
                    <div className="mb-1 flex items-center gap-1.5">
                      <Bot className="size-3.5 text-[#B86E8A]" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#B86E8A]">GPT response</p>
                    </div>
                    <p className="text-sm leading-relaxed text-stone-700">{log.bot_response}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
