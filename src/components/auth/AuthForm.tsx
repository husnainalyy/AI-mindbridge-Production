"use client";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";

type Mode = "login" | "signup";

type Props = {
  mode: Mode;
};

export function AuthForm({ mode }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/chat";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const supabase = createClient();

    try {
      if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name },
            emailRedirectTo: `${location.origin}/auth/callback?next=${next}`,
          },
        });
        if (err) {
          // Supabase free-tier SMTP is rate-limited — show helpful guidance
          if (
            err.message.toLowerCase().includes("sending confirmation") ||
            err.message.toLowerCase().includes("email") ||
            err.message.toLowerCase().includes("smtp")
          ) {
            throw new Error(
              "Email delivery is not configured yet. " +
              "Ask the admin to set up custom SMTP in Supabase → Project Settings → Auth → SMTP, " +
              "or disable email confirmation in Supabase → Authentication → Providers → Email."
            );
          }
          throw err;
        }
        // If email confirmation is disabled, session is already set
        if (data.session) {
          router.push(next);
          router.refresh();
          return;
        }
        setSuccess(
          "Almost there! Check your inbox for a confirmation link, then come back to sign in."
        );
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        router.push(next);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === "signup" && (
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-stone-700">Full name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your name"
            className={inputCls}
            disabled={loading}
          />
        </label>
      )}

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-stone-700">Email</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="you@example.com"
          className={inputCls}
          disabled={loading}
          autoComplete="email"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-stone-700">Password</span>
        <div className="relative">
          <input
            type={showPw ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            placeholder="••••••••"
            className={cn(inputCls, "pr-10")}
            disabled={loading}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </label>

      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !!success}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#222222] text-sm font-medium text-white hover:bg-black disabled:opacity-60"
      >
        {loading && <Loader2 className="size-4 animate-spin" />}
        {mode === "login" ? "Sign in" : "Create account"}
      </button>

      <p className="text-center text-sm text-stone-500">
        {mode === "login" ? (
          <>
            No account yet?{" "}
            <Link href="/auth/signup" className="font-medium text-[#B86E8A] hover:underline">
              Sign up free
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-[#B86E8A] hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

const inputCls =
  "h-11 w-full rounded-xl border border-stone-200 bg-white px-4 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-[#B86E8A]/50 focus:ring-2 focus:ring-[#FBC2D1]/40 disabled:opacity-60";
