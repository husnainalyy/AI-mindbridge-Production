"use client";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { Button, buttonVariants } from "@/components/ui/button";
import type {
  ChatApiResponse,
  MindGraphMode,
  SelectedModel,
  ToolModePayload,
  UserIntakePayload,
} from "@/types";
import Link from "next/link";
import { Activity, CheckCircle2, Lightbulb, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { nanoid } from "nanoid";
import { useCallback, useEffect, useRef, useState } from "react";

import { ExerciseModal } from "@/components/exercises/ExerciseModal";
import { SolutionModal } from "@/components/chat/SolutionModal";
import { MessageBubble } from "./MessageBubble";
import { ModeIndicator } from "./ModeIndicator";
import { ModelSelector } from "./ModelSelector";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { hasIntakeData, intakeSummary, UserIntakePanel } from "./UserIntakePanel";

type ChatLine = { id: string; role: "user" | "assistant"; content: string };

type Props = {
  initialSessionId?: string | null;
  onSessionCreated?: (id: string) => void;
};

type SessionSnapshot = {
  lines: ChatLine[];
  lastMode: MindGraphMode | null;
  lastDistress: number | null;
  lastFlagged: boolean;
  lastExercise: ToolModePayload | null;
  lastSolutionText: string;
};

const calmSteps = [
  "We reflect what we hear so you feel understood.",
  "We offer gentle guidance — no pressure, no judgment.",
  "If you want, we suggest one small movement to reset your body.",
];

export function ChatInterface({ initialSessionId = null, onSessionCreated }: Props) {
  const [lines, setLines] = useState<ChatLine[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId);
  const [model, setModel] = useState<SelectedModel>("gpt-4o");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastMode, setLastMode] = useState<MindGraphMode | null>(null);
  const [lastDistress, setLastDistress] = useState<number | null>(null);
  const [lastFlagged, setLastFlagged] = useState(false);
  const [lastExercise, setLastExercise] = useState<ToolModePayload | null>(null);
  const [lastSolutionText, setLastSolutionText] = useState("");
  const [exerciseModalOpen, setExerciseModalOpen] = useState(false);
  const [exerciseRepSessionKey, setExerciseRepSessionKey] = useState(0);
  const [solutionModalOpen, setSolutionModalOpen] = useState(false);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [intake, setIntake] = useState<UserIntakePayload>({
    mood: null,
    energyLevel: null,
    sleepHours: null,
    stressors: [],
    preferredSupport: null,
    notes: "",
  });
  const sessionCacheRef = useRef<Map<string, SessionSnapshot>>(new Map());

  const exerciseModalVisible = exerciseModalOpen && !!lastExercise;

  // Persist active session snapshot in memory so session switches are instant.
  useEffect(() => {
    if (!sessionId) return;
    sessionCacheRef.current.set(sessionId, {
      lines,
      lastMode,
      lastDistress,
      lastFlagged,
      lastExercise,
      lastSolutionText,
    });
  }, [
    sessionId,
    lines,
    lastMode,
    lastDistress,
    lastFlagged,
    lastExercise,
    lastSolutionText,
  ]);

  // Keep internal session state in sync when user switches chats from sidebar.
  useEffect(() => {
    setSessionId(initialSessionId);
    setError(null);
    setPending(false);
    setLastExercise(null);
    setLastSolutionText("");
    setLastFlagged(false);
    setExerciseModalOpen(false);
    setSolutionModalOpen(false);
    if (!initialSessionId) {
      setLines([]);
      setLastMode(null);
      setLastDistress(null);
      setLoadingHistory(false);
    }
  }, [initialSessionId]);

  // Load existing messages when opening a past session
  useEffect(() => {
    if (!initialSessionId) return;
    if (initialSessionId === sessionId && lines.length > 0) return;
    let cancelled = false;
    async function loadHistory() {
      const cached = sessionCacheRef.current.get(initialSessionId!);
      if (cached) {
        setLines(cached.lines);
        setLastMode(cached.lastMode);
        setLastDistress(cached.lastDistress);
        setLastFlagged(cached.lastFlagged);
        setLastExercise(cached.lastExercise);
        setLastSolutionText(cached.lastSolutionText);
      } else {
        setLines([]);
        setLastMode(null);
        setLastDistress(null);
      }
      setLoadingHistory(!cached);
      const res = await fetch(`/api/sessions/${initialSessionId}/messages`);
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as {
        messages: {
          message_index: number;
          user_message: string;
          bot_response: string;
          mode: string;
          distress_score: number | null;
        }[];
        latestExercise?: ToolModePayload | null;
      };
      if (cancelled) return;
      const loaded: ChatLine[] = [];
      setLastMode(null);
      setLastDistress(null);
      setLastExercise(data.latestExercise ?? null);
      setLastSolutionText("");
      for (const m of data.messages ?? []) {
        loaded.push({ id: nanoid(), role: "user", content: m.user_message });
        loaded.push({ id: nanoid(), role: "assistant", content: m.bot_response });
        if (m.distress_score != null) setLastDistress(m.distress_score);
        if (m.mode) setLastMode(m.mode as MindGraphMode);
        setLastSolutionText(m.bot_response);
      }
      setLines(loaded);
      sessionCacheRef.current.set(initialSessionId!, {
        lines: loaded,
        lastMode: data.messages?.length
          ? ((data.messages[data.messages.length - 1]?.mode as MindGraphMode) ?? null)
          : null,
        lastDistress: data.messages?.length
          ? (data.messages[data.messages.length - 1]?.distress_score ?? null)
          : null,
        lastFlagged: false,
        lastExercise: data.latestExercise ?? null,
        lastSolutionText:
          data.messages && data.messages.length > 0
            ? data.messages[data.messages.length - 1]?.bot_response ?? ""
            : "",
      });
      setLoadingHistory(false);
    }
    void loadHistory();
    return () => {
      cancelled = true;
      setLoadingHistory(false);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSessionId]);

  const onSubmit = useCallback(
    async (msg: { text: string }) => {
      const text = msg.text.trim();
      if (!text || pending) return;
      setError(null);
      setPending(true);
      setLastExercise(null);
      const userLine: ChatLine = { id: nanoid(), role: "user", content: text };
      setLines((prev) => [...prev, userLine]);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            sessionId,
            modelSelected: model,
            intake: hasIntakeData(intake) ? intake : null,
          }),
        });
        const data = (await res.json()) as ChatApiResponse & { error?: string };
        if (!res.ok) throw new Error(data.error ?? res.statusText);
        if (!sessionId && data.sessionId) onSessionCreated?.(data.sessionId);
        setSessionId(data.sessionId);
        setLastMode(data.mode);
        setLastDistress(data.distressScore);
        setLastFlagged(data.flagged);
        setLastExercise(data.exercise);
        setLastSolutionText(data.response);
        setLines((prev) => [...prev, { id: nanoid(), role: "assistant", content: data.response }]);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Request failed");
        setLines((prev) => prev.filter((l) => l.id !== userLine.id));
      } finally {
        setPending(false);
      }
    },
    [intake, model, pending, sessionId, onSessionCreated]
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col text-stone-700">

      {/* ── Header ── */}
      <header className="flex shrink-0 items-center justify-between border-b border-stone-100 bg-white/90 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="font-serif text-base font-medium text-stone-900 md:hidden">
            MindBridge
          </span>
          <span className="hidden text-sm font-medium text-stone-600 md:block">
            {sessionId ? "Continuing session" : "New session"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ModeIndicator mode={lastMode} distress={lastDistress} flagged={lastFlagged} />
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "hidden rounded-full border-stone-200 bg-white/80 text-stone-600 sm:inline-flex"
            )}
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* ── Messages ── */}
      <main
        id="chat-conversation"
        aria-busy={pending}
        className="flex min-h-0 flex-1 flex-col"
      >
        <Conversation className="relative flex min-h-0 flex-1 flex-col overflow-y-hidden px-3 pt-3 pb-1 sm:px-4 sm:pt-4">
          <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col">
            <ConversationContent
              scrollClassName="min-h-0 flex-1"
              className="gap-5 pb-4 pt-1 sm:gap-6 sm:pb-6 sm:pt-2"
            >
              {lines.length === 0 ? (
                loadingHistory ? (
                  <ConversationEmptyState className="min-h-[min(40vh,20rem)] justify-center rounded-2xl border border-dashed border-stone-200/80 bg-white/50 py-10 backdrop-blur-sm sm:min-h-[min(52vh,26rem)] sm:rounded-[2rem] sm:py-14">
                    <div className="flex items-center gap-2 text-sm text-stone-500">
                      <span className="size-2 animate-pulse rounded-full bg-stone-400" />
                      Loading chat history...
                    </div>
                  </ConversationEmptyState>
                ) : (
                <ConversationEmptyState className="min-h-[min(40vh,20rem)] justify-center rounded-2xl border border-dashed border-stone-200/80 bg-white/50 py-10 backdrop-blur-sm sm:min-h-[min(52vh,26rem)] sm:rounded-[2rem] sm:py-14">
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-5 px-4 text-center">
                    <span className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/40 text-[#B86E8A] shadow-sm">
                      <Sparkles className="size-6" strokeWidth={1.5} />
                    </span>
                    <div className="space-y-2">
                      <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-900">
                        Start when you feel ready
                      </h2>
                      <p className="text-sm leading-relaxed text-stone-500">
                        Type below like you are talking to someone calm and patient.
                        Nothing here is shared on your screen with others.
                      </p>
                    </div>
                    <ul className="w-full space-y-2.5 text-left text-sm text-stone-600">
                      {calmSteps.map((step, i) => (
                        <li key={step} className="flex gap-2.5">
                          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#B86E8A]/70" aria-hidden />
                          <span>
                            <span className="sr-only">Step {i + 1}. </span>
                            {step}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </ConversationEmptyState>
                )
              ) : (
                <>
                  {lines.map((line) => (
                    <MessageBubble key={line.id} role={line.role}>
                      {line.content}
                    </MessageBubble>
                  ))}
                  {pending && <ThinkingIndicator />}
                </>
              )}
            </ConversationContent>
          </div>
          <ConversationScrollButton
            aria-label="Scroll to latest messages"
            className="border-stone-200 bg-white/95 text-stone-700 shadow-md hover:bg-[#FFF8FA]"
          />
        </Conversation>

        {/* Exercise suggestion card */}
        {lastExercise && (
          <div className="mx-auto mb-2 w-full max-w-3xl shrink-0 px-3 sm:px-4">
            <aside
              aria-label="Suggested movement"
              className="rounded-2xl border border-[#ffd9cc]/60 bg-gradient-to-br from-[#fff6f1] to-white px-4 py-4 shadow-sm sm:px-5"
            >
              <div className="flex gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#e85b3a] shadow-sm ring-1 ring-stone-100">
                  <Activity className="size-4.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-base font-medium text-stone-900">
                    Suggested exercise
                  </p>
                  <p className="mt-1 text-sm text-stone-600">
                    <span className="font-semibold capitalize text-[#e85b3a]">{lastExercise.exercise.replace("_", " ")}</span>
                    {" · "}{lastExercise.reps} reps{" · "}{lastExercise.duration_seconds}s
                  </p>
                  {lastExercise.reason && (
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-500">{lastExercise.reason}</p>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="mt-3 rounded-full bg-stone-900 text-white hover:bg-black"
                    onClick={() => { setExerciseRepSessionKey((k) => k + 1); setExerciseModalOpen(true); }}
                  >
                    Follow along
                  </Button>
                </div>
              </div>
            </aside>
          </div>
        )}

        {lastExercise && (
          <ExerciseModal
            exercise={lastExercise}
            open={exerciseModalVisible}
            repSessionKey={exerciseRepSessionKey}
            onOpenChange={setExerciseModalOpen}
          />
        )}
      </main>

      {/* ── Composer ── */}
      <section
        aria-label="Write a message"
        className="shrink-0 border-t border-stone-100 bg-white px-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 sm:px-4 sm:pb-5 sm:pt-4"
      >
        <div className="mx-auto w-full max-w-3xl space-y-2">

          {/* Error */}
          {error && (
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm" role="alert">
              <span className="font-semibold text-red-900">Error:</span>
              <span className="text-red-700">{error}</span>
            </div>
          )}

          {/* Check-in panel — slides in above input */}
          {intakeOpen && (
            <UserIntakePanel value={intake} onChange={setIntake} disabled={pending} />
          )}

          {/* Input card */}
          <div className="overflow-hidden rounded-2xl border border-stone-200/70 bg-white shadow-sm">
            <PromptInput
              className="w-full border-0 bg-transparent shadow-none"
              onSubmit={(m) => onSubmit(m)}
            >
              <PromptInputBody>
                <label htmlFor="chat-message-input" className="sr-only">
                  Your message to MindBridge
                </label>
                <PromptInputTextarea
                  id="chat-message-input"
                  disabled={pending}
                  className="min-h-[4.5rem] resize-none border-0 bg-transparent px-4 py-3.5 text-[15px] leading-relaxed text-stone-800 placeholder:text-stone-400 focus-visible:ring-0 disabled:opacity-60 sm:min-h-[5rem]"
                  placeholder="Share what's on your mind…"
                />
              </PromptInputBody>

              <PromptInputFooter className="flex items-center gap-2 border-t border-stone-100 px-3 py-2">
                {/* Left: model + check-in toggle */}
                <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                  <ModelSelector variant="inline" value={model} onChange={setModel} disabled={pending} />
                  <button
                    type="button"
                    onClick={() => setIntakeOpen((v) => !v)}
                    className={cn(
                      "flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      intakeOpen || hasIntakeData(intake)
                        ? "border-[#FBC2D1]/60 bg-[#FFF8FA] text-[#B86E8A]"
                        : "border-stone-200 text-stone-500 hover:bg-stone-50"
                    )}
                  >
                    <span className="text-[0.6rem]">✦</span>
                    <span className="hidden sm:inline">
                      {hasIntakeData(intake) ? "Check-in \u2713" : "Check-in"}
                    </span>
                    <span className="sm:hidden">{hasIntakeData(intake) ? "\u2713" : "+"}</span>
                  </button>
                </div>

                {/* Right: solution + submit */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!lastSolutionText || pending}
                    className={cn(
                      "h-8 gap-1 rounded-full border-stone-200 text-xs font-medium",
                      lastSolutionText && !pending
                        ? "border-[#ffd9cc] bg-[#fff4f0] text-[#c45029]"
                        : "text-stone-500"
                    )}
                    onClick={() => setSolutionModalOpen(true)}
                  >
                    <Lightbulb className="size-3.5" />
                    <span className="hidden sm:inline">Solution</span>
                  </Button>
                  <PromptInputTools />
                  <PromptInputSubmit
                    disabled={pending}
                    className="size-9 shrink-0 rounded-full bg-stone-900 text-white hover:bg-black disabled:opacity-40"
                    status={pending ? "submitted" : undefined}
                    aria-label={pending ? "Sending" : "Send"}
                  />
                </div>
              </PromptInputFooter>
            </PromptInput>
          </div>
        </div>
      </section>

      <SolutionModal
        open={solutionModalOpen}
        onOpenChange={setSolutionModalOpen}
        solutionText={lastSolutionText}
        exercise={lastExercise}
      />
    </div>
  );
}
