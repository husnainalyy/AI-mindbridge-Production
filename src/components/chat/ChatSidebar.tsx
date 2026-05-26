"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { SessionRow } from "@/types";
import { MessageSquare, Plus, LogOut, Sparkles, Clock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type Props = {
  activeSessionId: string | null;
  onSelectSession: (id: string | null) => void;
};

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ChatSidebar({ activeSessionId, onSelectSession }: Props) {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sessions");
      if (res.ok) {
        const data = (await res.json()) as { sessions: SessionRow[] };
        setSessions(data.sessions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const run = async () => {
      await loadSessions();
      const { data: { user } } = await supabase.auth.getUser();
      setUserEmail(user?.email ?? null);
      setUserName(
        (user?.user_metadata as { full_name?: string })?.full_name ?? null
      );
    };
    void Promise.resolve().then(run);
  }, [loadSessions]);

  // Refresh only when we see a session id that is not in the list yet.
  // This avoids reloading the whole sidebar when just switching chats.
  useEffect(() => {
    if (!activeSessionId) return;
    if (sessions.some((s) => s.id === activeSessionId)) return;
    void Promise.resolve().then(() => loadSessions());
  }, [activeSessionId, sessions, loadSessions]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-stone-100 bg-white/95">
      {/* Brand */}
      <div className="flex items-center gap-2.5 border-b border-stone-100 px-4 py-4">
        <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/40 text-[#B86E8A]">
          <Sparkles className="size-4" strokeWidth={1.5} />
        </span>
        <span className="font-serif text-base font-medium text-stone-900">MindBridge</span>
      </div>

      {/* New chat */}
      <div className="px-3 py-3">
        <button
          type="button"
          onClick={() => onSelectSession(null)}
          className="flex w-full items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-sm font-medium text-stone-700 hover:bg-[#FFF8FA] hover:text-[#9d5a78]"
        >
          <Plus className="size-4" />
          New session
        </button>
      </div>

      {/* Session list */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {loading ? (
          <div className="space-y-2 px-2 pt-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-stone-100" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="mt-8 px-3 text-center">
            <MessageSquare className="mx-auto mb-2 size-8 text-stone-300" strokeWidth={1.5} />
            <p className="text-xs text-stone-400">
              No sessions yet. Start a new one above.
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {sessions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onSelectSession(s.id)}
                  className={cn(
                    "flex w-full flex-col items-start gap-0.5 rounded-xl px-3 py-2.5 text-left hover:bg-stone-50",
                    activeSessionId === s.id &&
                      "bg-[#FFF8FA] ring-1 ring-[#FBC2D1]/40"
                  )}
                >
                  <span className="line-clamp-1 text-sm font-medium text-stone-800">
                    {s.title ?? `Session ${s.id.slice(0, 8)}`}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-stone-400">
                    <Clock className="size-3 shrink-0" />
                    {relativeTime(s.created_at)}
                    {s.total_messages > 0 && (
                      <>
                        <span>·</span>
                        <MessageSquare className="size-3 shrink-0" />
                        {s.total_messages}
                      </>
                    )}
                    {s.entry_distress != null && s.exit_distress != null && (
                      <>
                        <span>·</span>
                        <span className={cn(
                          "font-medium",
                          (s.relief_delta ?? 0) > 0 ? "text-emerald-600" : "text-amber-600"
                        )}>
                          Δ{(s.relief_delta ?? 0) > 0 ? "+" : ""}
                          {(s.relief_delta ?? 0).toFixed(1)}
                        </span>
                      </>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* User footer */}
      <div className="border-t border-stone-100 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-stone-800">
              {userName ?? "You"}
            </p>
            <p className="truncate text-xs text-stone-400">{userEmail}</p>
          </div>
          <div className="flex shrink-0 gap-1">
            <Link
              href="/dashboard"
              title="My dashboard"
              className="flex size-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
            >
              <Sparkles className="size-4" />
            </Link>
            <button
              type="button"
              title="Sign out"
              onClick={() => void handleSignOut()}
              className="flex size-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
