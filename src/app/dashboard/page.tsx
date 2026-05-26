"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { SessionRow, UserIntakeLogRow } from "@/types";
import {
  Activity,
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingDown,
  TrendingUp,
  User,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Tab = "overview" | "sessions" | "trends" | "profile";

type LogsResponse = {
  sessions?: SessionRow[];
  intakeLogs?: UserIntakeLogRow[];
  error?: string;
};

function relTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const MOOD_EMOJI: Record<string, string> = {
  overwhelmed: "😰", anxious: "😟", sad: "😢",
  angry: "😠", stressed: "😤", okay: "😊",
};
const MOOD_COLOR: Record<string, string> = {
  overwhelmed: "#ef4444", anxious: "#f97316", sad: "#8b5cf6",
  angry: "#dc2626", stressed: "#f59e0b", okay: "#22c55e",
};

export default function UserDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [intakeLogs, setIntakeLogs] = useState<UserIntakeLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [joinedAt, setJoinedAt] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserName((user?.user_metadata as { full_name?: string })?.full_name ?? null);
      setUserEmail(user?.email ?? null);
      setJoinedAt(user?.created_at ?? null);
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/logs");
      const data = (await res.json()) as LogsResponse;
      if (!res.ok) throw new Error(data.error ?? res.statusText);
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      setIntakeLogs(Array.isArray(data.intakeLogs) ? data.intakeLogs : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  const stats = useMemo(() => {
    const totalSessions = sessions.length;
    const totalMessages = sessions.reduce((a, s) => a + (s.total_messages ?? 0), 0);
    const withDelta = sessions.filter(s => s.relief_delta != null);
    const avgRelief = withDelta.length
      ? withDelta.reduce((a, s) => a + (s.relief_delta ?? 0), 0) / withDelta.length
      : null;
    const bestSession = [...sessions].sort((a, b) => (b.relief_delta ?? 0) - (a.relief_delta ?? 0))[0] ?? null;
    const avgEnergy = intakeLogs.filter(l => l.energy_level != null).length
      ? intakeLogs.filter(l => l.energy_level != null).reduce((a, l) => a + (l.energy_level ?? 0), 0) /
        intakeLogs.filter(l => l.energy_level != null).length
      : null;
    const avgSleep = intakeLogs.filter(l => l.sleep_hours != null).length
      ? intakeLogs.filter(l => l.sleep_hours != null).reduce((a, l) => a + (l.sleep_hours ?? 0), 0) /
        intakeLogs.filter(l => l.sleep_hours != null).length
      : null;
    const streak = (() => {
      if (!sessions.length) return 0;
      const sorted = [...sessions].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      let s = 1;
      for (let i = 1; i < sorted.length; i++) {
        const diff = Math.floor((new Date(sorted[i - 1].created_at).getTime() - new Date(sorted[i].created_at).getTime()) / 86400000);
        if (diff <= 2) s++;
        else break;
      }
      return s;
    })();
    return { totalSessions, totalMessages, avgRelief, bestSession, avgEnergy, avgSleep, streak };
  }, [sessions, intakeLogs]);

  const distressTrend = useMemo(() =>
    [...sessions]
      .filter(s => s.entry_distress != null || s.exit_distress != null)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(s => ({ date: shortDate(s.created_at), entry: s.entry_distress ?? null, exit: s.exit_distress ?? null })),
    [sessions]
  );

  const wellnessTrend = useMemo(() =>
    [...intakeLogs]
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .slice(-14)
      .map(l => ({ date: shortDate(l.created_at), energy: l.energy_level, sleep: l.sleep_hours })),
    [intakeLogs]
  );

  const moodCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of intakeLogs) if (l.mood) map.set(l.mood, (map.get(l.mood) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [intakeLogs]);

  const stressorCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of intakeLogs) for (const s of l.stressors ?? []) map.set(s, (map.get(s) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [intakeLogs]);

  // Relief per session for Trends tab
  const reliefPerSession = useMemo(() =>
    [...sessions]
      .filter(s => s.relief_delta != null)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map(s => ({
        date: shortDate(s.created_at),
        relief: s.relief_delta ?? 0,
        label: s.title ?? s.id.slice(0, 8),
      })),
    [sessions]
  );

  const navItems: { icon: React.ElementType; label: string; id: Tab }[] = [
    { icon: LayoutDashboard, label: "Overview", id: "overview" },
    { icon: Brain, label: "Sessions", id: "sessions" },
    { icon: Activity, label: "Trends", id: "trends" },
    { icon: User, label: "Profile", id: "profile" },
  ];

  return (
    <div className="relative min-h-[100dvh] bg-white text-stone-600 selection:bg-[#FBC2D1] selection:text-stone-900">
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute -right-32 top-0 size-72 rounded-full bg-[#FBC2D1]/15 blur-3xl" />
        <div className="absolute bottom-20 left-0 size-64 rounded-full bg-[#dcafb7]/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-[1360px] gap-4 px-3 py-4 md:grid-cols-[220px_1fr] md:px-5 md:py-5">
        {/* Sidebar */}
        <aside className="flex flex-col rounded-2xl border border-stone-100 bg-white/90 p-4 shadow-sm md:sticky md:top-5 md:self-start">
          <div className="mb-5 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/40 text-[#B86E8A]">
              <Sparkles className="size-4" strokeWidth={1.5} />
            </span>
            <span className="font-serif text-base font-medium text-stone-900">MindBridge</span>
          </div>

          <nav className="space-y-0.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors",
                  tab === item.id
                    ? "bg-[#FFF8FA] font-medium text-[#B86E8A] ring-1 ring-[#FBC2D1]/40"
                    : "text-stone-500 hover:bg-stone-50"
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-4 space-y-1 border-t border-stone-100 pt-4">
            <Link href="/chat" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-stone-500 hover:bg-stone-50">
              <MessageSquare className="size-4" />
              Go to chat
            </Link>
            <Link href="/admin" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-stone-500 hover:bg-stone-50">
              <Brain className="size-4" />
              Admin view
            </Link>
          </div>

          <div className="mt-auto pt-6">
            <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-full bg-[#FFF0F5] text-[#B86E8A] text-xs font-semibold">
                  {(userName ?? userEmail ?? "U")[0].toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-800">{userName ?? "You"}</p>
                  <p className="truncate text-xs text-stone-400">{userEmail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs text-stone-500 hover:bg-stone-100"
              >
                <LogOut className="size-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 space-y-5">
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="font-serif text-3xl font-medium tracking-tight text-stone-900">
                {tab === "overview" && (userName ? `Hey, ${userName.split(" ")[0]} 👋` : "My Wellness")}
                {tab === "sessions" && "My Sessions"}
                {tab === "trends" && "My Trends"}
                {tab === "profile" && "My Profile"}
              </h1>
              <p className="text-sm text-stone-500">
                {tab === "overview" && "Your personal mental wellness journey and progress."}
                {tab === "sessions" && "All your past conversations with MindBridge."}
                {tab === "trends" && "How your wellbeing has changed over time."}
                {tab === "profile" && "Your account details and wellness summary."}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/chat"
                className={cn(buttonVariants({ variant: "default" }), "rounded-full bg-[#222222] text-white hover:bg-black")}
              >
                <MessageSquare className="mr-2 size-4" />
                New session
              </Link>
              <button
                type="button"
                onClick={() => void load()}
                disabled={loading}
                className={cn(buttonVariants({ variant: "outline" }), "rounded-full border-stone-200")}
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
              {error}
            </div>
          )}

          {/* ── OVERVIEW TAB ───────────────────────────────────────────────── */}
          {tab === "overview" && (
            <>
              {/* KPI cards */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Brain} label="Total sessions" value={loading ? "—" : String(stats.totalSessions)} sub="conversations with MindBridge" color="rose" />
                <StatCard icon={MessageSquare} label="Messages sent" value={loading ? "—" : String(stats.totalMessages)} sub="across all your sessions" color="stone" />
                <StatCard
                  icon={stats.avgRelief != null && stats.avgRelief >= 0 ? TrendingDown : TrendingUp}
                  label="Avg distress relief"
                  value={loading ? "—" : stats.avgRelief == null ? "N/A" : `${stats.avgRelief >= 0 ? "−" : "+"}${Math.abs(stats.avgRelief).toFixed(1)} pts`}
                  sub={stats.avgRelief != null && stats.avgRelief >= 0 ? "distress reduced per session" : "not enough data yet"}
                  color={stats.avgRelief != null && stats.avgRelief >= 0 ? "green" : "stone"}
                />
                <StatCard icon={Heart} label="Check-ins completed" value={loading ? "—" : String(intakeLogs.length)} sub="mood & wellness check-ins" color="rose" />
              </div>

              {/* Distress trend + mood breakdown */}
              <div className="grid gap-4 xl:grid-cols-12">
                <section className="xl:col-span-8 rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Distress over time" sub="Entry vs exit distress score per session (lower = better)" />
                  {distressTrend.length === 0 ? <EmptyState text="Complete a few sessions to see your distress trend." /> : (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={distressTrend} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", boxShadow: "0 4px 16px rgba(0,0,0,.08)" }}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          formatter={(v: any, name: any) => [v != null ? (v as number).toFixed(1) : "—", name === "entry" ? "Start distress" : "End distress"]} />
                        <Line type="monotone" dataKey="entry" stroke="#f97316" strokeWidth={2} dot={{ r: 4, fill: "#f97316" }} name="entry" connectNulls />
                        <Line type="monotone" dataKey="exit" stroke="#22c55e" strokeWidth={2} dot={{ r: 4, fill: "#22c55e" }} name="exit" connectNulls />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  <div className="mt-3 flex gap-4 text-xs text-stone-500">
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#f97316]" />Start distress</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#22c55e]" />End distress</span>
                  </div>
                </section>

                <section className="xl:col-span-4 rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Mood history" sub="How you've felt across check-ins" />
                  {moodCounts.length === 0 ? <EmptyState text="Fill in mood check-ins during a session." /> : (
                    <div className="space-y-2.5">
                      {moodCounts.slice(0, 6).map(([mood, count]) => {
                        const pct = intakeLogs.length > 0 ? (count / intakeLogs.length) * 100 : 0;
                        return (
                          <div key={mood}>
                            <div className="mb-1 flex items-center justify-between text-sm">
                              <span className="flex items-center gap-1.5">
                                <span>{MOOD_EMOJI[mood] ?? "•"}</span>
                                <span className="capitalize text-stone-700">{mood}</span>
                              </span>
                              <span className="tabular-nums text-stone-500">{count}×</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: MOOD_COLOR[mood] ?? "#B86E8A" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Energy & sleep + stressors */}
              <div className="grid gap-4 xl:grid-cols-12">
                <section className="xl:col-span-7 rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Energy & sleep" sub="Reported across your last 14 check-ins" />
                  {wellnessTrend.length === 0 ? <EmptyState text="Fill in energy and sleep during a session." /> : (
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={wellnessTrend} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
                        <defs>
                          <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#FBC2D1" stopOpacity={0.4} /><stop offset="95%" stopColor="#FBC2D1" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="sleepGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#818cf8" stopOpacity={0.4} /><stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4" }}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          formatter={(v: any, name: any) => [v != null ? v : "—", name === "energy" ? "Energy /10" : "Sleep hrs"]} />
                        <Area type="monotone" dataKey="energy" stroke="#B86E8A" fill="url(#energyGrad)" strokeWidth={2} name="energy" connectNulls />
                        <Area type="monotone" dataKey="sleep" stroke="#818cf8" fill="url(#sleepGrad)" strokeWidth={2} name="sleep" connectNulls />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                  <div className="mt-2 flex gap-4 text-xs text-stone-500">
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#B86E8A]" />Energy (1–10)</span>
                    <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#818cf8]" />Sleep (hrs)</span>
                  </div>
                </section>

                <section className="xl:col-span-5 rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Top stressors" sub="What you've reported most often" />
                  {stressorCounts.length === 0 ? <EmptyState text="Select stressors during a session check-in." /> : (
                    <div className="space-y-2">
                      {stressorCounts.map(([label, count]) => {
                        const pct = intakeLogs.length > 0 ? (count / intakeLogs.length) * 100 : 0;
                        return (
                          <div key={label} className="flex items-center gap-3">
                            <span className="w-28 shrink-0 truncate text-sm text-stone-700">{label}</span>
                            <div className="flex-1"><div className="h-2 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#FBC2D1]" style={{ width: `${pct}%` }} /></div></div>
                            <span className="w-5 text-right text-xs tabular-nums text-stone-400">{count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Recent sessions preview */}
              <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <SectionHeader title="Recent sessions" sub="Most recent first" />
                  <button type="button" onClick={() => setTab("sessions")} className="flex items-center gap-1 text-xs text-[#B86E8A] hover:underline">
                    View all <ArrowRight className="size-3" />
                  </button>
                </div>
                <SessionsTable sessions={sessions.slice(0, 5)} loading={loading} />
              </section>
            </>
          )}

          {/* ── SESSIONS TAB ───────────────────────────────────────────────── */}
          {tab === "sessions" && (
            <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <SectionHeader title={`${sessions.length} session${sessions.length !== 1 ? "s" : ""}`} sub="Click a session to continue it in chat" />
                <Link href="/chat" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "rounded-full border-stone-200 text-sm")}>
                  + New session
                </Link>
              </div>

              {loading ? (
                <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-stone-50" />)}</div>
              ) : sessions.length === 0 ? (
                <EmptyState text="No sessions yet — start your first conversation with MindBridge." />
              ) : (
                <div className="space-y-2.5">
                  {sessions.map((s) => {
                    const relief = s.relief_delta ?? 0;
                    const improved = s.relief_delta != null && s.relief_delta > 0;
                    return (
                      <Link
                        key={s.id}
                        href="/chat"
                        className="group flex items-start gap-4 rounded-2xl border border-stone-100 bg-stone-50/50 px-4 py-3.5 transition-colors hover:border-[#FBC2D1]/50 hover:bg-[#FFF8FA]"
                      >
                        {/* Icon */}
                        <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", improved ? "bg-emerald-50 text-emerald-600" : "bg-stone-100 text-stone-500")}>
                          {improved ? <TrendingDown className="size-4" /> : <MessageSquare className="size-4" />}
                        </span>

                        {/* Title & meta */}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 font-medium text-stone-800 group-hover:text-[#9d5a78]">
                            {s.title ?? `Session ${s.id.slice(0, 8)}`}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-400">
                            <span className="flex items-center gap-1"><Clock className="size-3" />{relTime(s.created_at)}</span>
                            <span className="flex items-center gap-1"><MessageSquare className="size-3" />{s.total_messages ?? 0} messages</span>
                            {s.model_used && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-500">{s.model_used}</span>}
                          </div>
                        </div>

                        {/* Relief badge */}
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          {s.relief_delta != null ? (
                            <span className={cn(
                              "inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                              relief > 0 ? "bg-emerald-50 text-emerald-700" : relief < 0 ? "bg-red-50 text-red-700" : "bg-stone-100 text-stone-600"
                            )}>
                              {relief > 0 ? <TrendingDown className="size-3" /> : <TrendingUp className="size-3" />}
                              {relief > 0 ? "−" : "+"}{Math.abs(relief).toFixed(1)} pts
                            </span>
                          ) : null}
                          {s.entry_distress != null && s.exit_distress != null && (
                            <span className="text-xs text-stone-400">{s.entry_distress.toFixed(1)} → {s.exit_distress.toFixed(1)}</span>
                          )}
                          <ExternalLink className="size-3.5 text-stone-300 group-hover:text-[#B86E8A]" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ── TRENDS TAB ─────────────────────────────────────────────────── */}
          {tab === "trends" && (
            <>
              {/* Summary strip */}
              <div className="grid gap-3 sm:grid-cols-3">
                <StatCard icon={TrendingDown} label="Best relief" value={loading ? "—" : stats.bestSession?.relief_delta != null ? `−${(stats.bestSession.relief_delta).toFixed(1)} pts` : "N/A"} sub={stats.bestSession?.title ?? "No data yet"} color="green" />
                <StatCard icon={Zap} label="Avg energy" value={loading ? "—" : stats.avgEnergy != null ? `${stats.avgEnergy.toFixed(1)} / 10` : "N/A"} sub="across all check-ins" color="rose" />
                <StatCard icon={Moon} label="Avg sleep" value={loading ? "—" : stats.avgSleep != null ? `${stats.avgSleep.toFixed(1)} hrs` : "N/A"} sub="across all check-ins" color="stone" />
              </div>

              {/* Relief per session bar chart */}
              <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                <SectionHeader title="Relief per session" sub="How much your distress dropped each time (higher = better)" />
                {reliefPerSession.length === 0 ? <EmptyState text="Complete sessions with distress scores to see relief trend." /> : (
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={reliefPerSession} margin={{ top: 5, right: 16, bottom: 24, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4", boxShadow: "0 4px 16px rgba(0,0,0,.08)" }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(v: any) => [(v as number).toFixed(2), "Relief"]}
                        labelFormatter={(label, payload) => payload?.[0]?.payload?.label ?? label}
                      />
                      <Bar dataKey="relief" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {reliefPerSession.map((entry, i) => (
                          <Cell key={i} fill={entry.relief >= 0 ? "#22c55e" : "#ef4444"} fillOpacity={0.8} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </section>

              {/* Distress over time line */}
              <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                <SectionHeader title="Distress journey" sub="Your start and end distress scores across all sessions" />
                {distressTrend.length === 0 ? <EmptyState text="Complete a few sessions to see your distress trend." /> : (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={distressTrend} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4" }}
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        formatter={(v: any, name: any) => [v != null ? (v as number).toFixed(1) : "—", name === "entry" ? "Start" : "End"]} />
                      <Line type="monotone" dataKey="entry" stroke="#f97316" strokeWidth={2.5} dot={{ r: 4, fill: "#f97316" }} name="entry" connectNulls />
                      <Line type="monotone" dataKey="exit" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 4, fill: "#22c55e" }} name="exit" connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                )}
                <div className="mt-3 flex gap-4 text-xs text-stone-500">
                  <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#f97316]" />Start distress</span>
                  <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[#22c55e]" />End distress</span>
                </div>
              </section>

              {/* Energy & sleep + stressors */}
              <div className="grid gap-4 xl:grid-cols-2">
                <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Energy & sleep over time" sub="Last 14 check-ins" />
                  {wellnessTrend.length === 0 ? <EmptyState text="Fill in energy and sleep during a session." /> : (
                    <ResponsiveContainer width="100%" height={200}>
                      <AreaChart data={wellnessTrend} margin={{ top: 5, right: 16, bottom: 5, left: 0 }}>
                        <defs>
                          <linearGradient id="eg2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#FBC2D1" stopOpacity={0.4} /><stop offset="95%" stopColor="#FBC2D1" stopOpacity={0} /></linearGradient>
                          <linearGradient id="sg2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#818cf8" stopOpacity={0.4} /><stop offset="95%" stopColor="#818cf8" stopOpacity={0} /></linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4" }}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          formatter={(v: any, name: any) => [v ?? "—", name === "energy" ? "Energy /10" : "Sleep hrs"]} />
                        <Area type="monotone" dataKey="energy" stroke="#B86E8A" fill="url(#eg2)" strokeWidth={2} name="energy" connectNulls />
                        <Area type="monotone" dataKey="sleep" stroke="#818cf8" fill="url(#sg2)" strokeWidth={2} name="sleep" connectNulls />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </section>

                <section className="rounded-2xl border border-stone-100 bg-white p-5 shadow-sm">
                  <SectionHeader title="Stressor frequency" sub="How often each stressor appeared" />
                  {stressorCounts.length === 0 ? <EmptyState text="Select stressors during a session check-in." /> : (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={stressorCounts.map(([s, c]) => ({ name: s, count: c }))} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 60 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f4" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11, fill: "#a8a29e" }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#78716c" }} axisLine={false} tickLine={false} width={58} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e7e5e4" }} />
                        <Bar dataKey="count" fill="#FBC2D1" radius={[0, 6, 6, 0]} maxBarSize={20} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </section>
              </div>
            </>
          )}

          {/* ── PROFILE TAB ────────────────────────────────────────────────── */}
          {tab === "profile" && (
            <div className="grid gap-4 xl:grid-cols-12">
              {/* Account card */}
              <section className="xl:col-span-5 rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
                <h2 className="mb-5 font-serif text-lg font-medium text-stone-900">Account</h2>

                {/* Avatar */}
                <div className="mb-5 flex items-center gap-4">
                  <span className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/60 text-2xl font-bold text-[#B86E8A]">
                    {(userName ?? userEmail ?? "U")[0].toUpperCase()}
                  </span>
                  <div>
                    <p className="text-lg font-semibold text-stone-900">{userName ?? "—"}</p>
                    <p className="text-sm text-stone-400">{userEmail}</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <ProfileRow icon={User} label="Full name" value={userName ?? "Not set"} />
                  <ProfileRow icon={Mail} label="Email" value={userEmail ?? "—"} />
                  <ProfileRow icon={Calendar} label="Member since" value={joinedAt ? new Date(joinedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : "—"} />
                  <ProfileRow icon={Shield} label="Account type" value="Personal" />
                </div>

                <div className="mt-6 space-y-2 border-t border-stone-100 pt-5">
                  <Link href="/chat" className={cn(buttonVariants({ size: "sm" }), "w-full justify-center rounded-xl bg-[#222] hover:bg-black")}>
                    <MessageSquare className="mr-2 size-4" />
                    Start new session
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full justify-center rounded-xl border-stone-200 text-stone-600")}
                  >
                    <LogOut className="mr-2 size-4" />
                    Sign out
                  </button>
                </div>
              </section>

              {/* Wellness summary */}
              <section className="xl:col-span-7 rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
                <h2 className="mb-5 font-serif text-lg font-medium text-stone-900">Wellness summary</h2>

                <div className="grid grid-cols-2 gap-3">
                  <SummaryTile label="Sessions" value={String(stats.totalSessions)} icon={Brain} color="rose" />
                  <SummaryTile label="Messages" value={String(stats.totalMessages)} icon={MessageSquare} color="stone" />
                  <SummaryTile label="Check-ins" value={String(intakeLogs.length)} icon={Heart} color="rose" />
                  <SummaryTile label="Session streak" value={`${stats.streak} session${stats.streak !== 1 ? "s" : ""}`} icon={Zap} color="green" />
                  <SummaryTile label="Avg energy" value={stats.avgEnergy != null ? `${stats.avgEnergy.toFixed(1)} / 10` : "N/A"} icon={Zap} color="stone" />
                  <SummaryTile label="Avg sleep" value={stats.avgSleep != null ? `${stats.avgSleep.toFixed(1)} hrs` : "N/A"} icon={Moon} color="stone" />
                </div>

                {/* Achievements */}
                <div className="mt-5 border-t border-stone-100 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-400">Milestones</p>
                  <div className="space-y-2">
                    <Achievement unlocked={stats.totalSessions >= 1} label="First session" desc="You started your wellness journey." />
                    <Achievement unlocked={stats.totalSessions >= 5} label="5 sessions" desc="Consistency is self-care." />
                    <Achievement unlocked={intakeLogs.length >= 3} label="3 check-ins" desc="You reflected on how you feel." />
                    <Achievement unlocked={(stats.avgRelief ?? 0) >= 2} label="Distress breaker" desc="Averaged 2+ points of relief per session." />
                    <Achievement unlocked={(stats.avgSleep ?? 0) >= 7} label="Rest champion" desc="Averaged 7+ hours of sleep." />
                  </div>
                </div>
              </section>

              {/* Most common mood */}
              {moodCounts.length > 0 && (
                <section className="xl:col-span-12 rounded-2xl border border-stone-100 bg-white p-6 shadow-sm">
                  <SectionHeader title="How you&apos;ve been feeling" sub="Mood distribution across all your check-ins" />
                  <div className="mt-4 flex flex-wrap gap-3">
                    {moodCounts.map(([mood, count]) => (
                      <div
                        key={mood}
                        className="flex items-center gap-2 rounded-full border border-stone-100 bg-stone-50 px-4 py-2 text-sm"
                        style={{ borderColor: (MOOD_COLOR[mood] ?? "#B86E8A") + "33" }}
                      >
                        <span className="text-base">{MOOD_EMOJI[mood] ?? "•"}</span>
                        <span className="font-medium capitalize text-stone-700">{mood}</span>
                        <span className="rounded-full px-1.5 py-0.5 text-xs font-bold text-white" style={{ backgroundColor: MOOD_COLOR[mood] ?? "#B86E8A" }}>
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// ─── small shared components ─────────────────────────────────────────────────

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-serif text-lg font-medium text-stone-900">{title}</h2>
      <p className="text-xs text-stone-500">{sub}</p>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }: { icon: React.ElementType; label: string; value: string; sub: string; color: "rose" | "stone" | "green" }) {
  const iconBg = color === "rose" ? "bg-[#FFF8FA] text-[#B86E8A]" : color === "green" ? "bg-emerald-50 text-emerald-600" : "bg-stone-100 text-stone-500";
  return (
    <div className="rounded-2xl border border-stone-100 bg-white p-4 shadow-sm">
      <div className={cn("mb-3 flex size-9 items-center justify-center rounded-xl", iconBg)}><Icon className="size-4" /></div>
      <p className="text-xs uppercase tracking-wider text-stone-400">{label}</p>
      <p className="mt-0.5 font-serif text-2xl font-medium text-stone-900">{value}</p>
      <p className="mt-1 text-xs text-stone-400">{sub}</p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/50 text-sm text-stone-400">
      {text}
    </div>
  );
}

function SessionsTable({ sessions, loading }: { sessions: SessionRow[]; loading: boolean }) {
  if (loading) return <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-stone-50" />)}</div>;
  if (!sessions.length) return <EmptyState text="No sessions yet — start one from chat!" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-y-1.5 text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wider text-stone-400">
            <th className="px-3 py-1">Session</th>
            <th className="px-3 py-1">When</th>
            <th className="px-3 py-1 text-center">Msgs</th>
            <th className="px-3 py-1 text-center">Start</th>
            <th className="px-3 py-1 text-center">End</th>
            <th className="px-3 py-1 text-center">Relief</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => {
            const relief = s.relief_delta ?? 0;
            return (
              <tr key={s.id} className="rounded-xl bg-stone-50/70">
                <td className="rounded-l-xl px-3 py-2.5">
                  <span className="line-clamp-1 max-w-[200px] font-medium text-stone-800">{s.title ?? `Session ${s.id.slice(0, 8)}`}</span>
                </td>
                <td className="px-3 py-2.5 text-stone-500">
                  <span className="flex items-center gap-1"><Clock className="size-3 shrink-0" />{relTime(s.created_at)}</span>
                </td>
                <td className="px-3 py-2.5 text-center tabular-nums text-stone-600">{s.total_messages}</td>
                <td className="px-3 py-2.5 text-center tabular-nums">{s.entry_distress != null ? s.entry_distress.toFixed(1) : "—"}</td>
                <td className="px-3 py-2.5 text-center tabular-nums">{s.exit_distress != null ? s.exit_distress.toFixed(1) : "—"}</td>
                <td className="rounded-r-xl px-3 py-2.5 text-center">
                  {s.relief_delta != null ? (
                    <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
                      relief > 0 ? "bg-emerald-50 text-emerald-700" : relief < 0 ? "bg-red-50 text-red-700" : "bg-stone-100 text-stone-600")}>
                      {relief > 0 ? <TrendingDown className="size-3" /> : <TrendingUp className="size-3" />}
                      {relief > 0 ? "−" : "+"}{Math.abs(relief).toFixed(1)}
                    </span>
                  ) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ProfileRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-stone-50/70 px-4 py-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-500"><Icon className="size-4" /></span>
      <div className="min-w-0">
        <p className="text-xs text-stone-400">{label}</p>
        <p className="truncate text-sm font-medium text-stone-800">{value}</p>
      </div>
    </div>
  );
}

function SummaryTile({ label, value, icon: Icon, color }: { label: string; value: string; icon: React.ElementType; color: "rose" | "stone" | "green" }) {
  const bg = color === "rose" ? "bg-[#FFF8FA] text-[#B86E8A]" : color === "green" ? "bg-emerald-50 text-emerald-600" : "bg-stone-50 text-stone-500";
  return (
    <div className="flex items-center gap-3 rounded-xl border border-stone-100 px-4 py-3">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", bg)}><Icon className="size-4" /></span>
      <div>
        <p className="text-xs text-stone-400">{label}</p>
        <p className="text-sm font-semibold text-stone-800">{value}</p>
      </div>
    </div>
  );
}

function Achievement({ unlocked, label, desc }: { unlocked: boolean; label: string; desc: string }) {
  return (
    <div className={cn("flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors", unlocked ? "bg-emerald-50" : "bg-stone-50 opacity-50")}>
      <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", unlocked ? "text-emerald-500" : "text-stone-300")} />
      <div>
        <p className={cn("text-sm font-medium", unlocked ? "text-emerald-800" : "text-stone-500")}>{label}</p>
        <p className="text-xs text-stone-400">{desc}</p>
      </div>
    </div>
  );
}
