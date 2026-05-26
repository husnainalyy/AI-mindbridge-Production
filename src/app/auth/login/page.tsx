import { AuthForm } from "@/components/auth/AuthForm";
import { Suspense } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export const metadata = { title: "Sign in · MindBridge" };

export default function LoginPage() {
  return <AuthPageShell title="Welcome back" subtitle="Sign in to continue your sessions." mode="login" />;
}

function AuthPageShell({
  title,
  subtitle,
  mode,
}: {
  title: string;
  subtitle: string;
  mode: "login" | "signup";
}) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-white px-4 selection:bg-[#FBC2D1] selection:text-stone-900">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 top-10 size-80 rounded-full bg-[#FBC2D1]/20 blur-3xl" />
        <div className="absolute -left-24 bottom-10 size-64 rounded-full bg-[#dcafb7]/15 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md space-y-8">
        <Link href="/" className="flex items-center justify-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF0F5] to-[#FBC2D1]/40 text-[#B86E8A] shadow-sm">
            <Sparkles className="size-5" strokeWidth={1.5} />
          </span>
          <span className="font-serif text-xl font-medium text-stone-900">MindBridge</span>
        </Link>

        <div className="rounded-[2rem] border border-stone-100 bg-white/90 px-8 py-8 shadow-[0_8px_40px_-12px_rgba(28,25,23,0.1)] backdrop-blur-sm">
          <div className="mb-6 space-y-1 text-center">
            <h1 className="font-serif text-2xl font-medium text-stone-900">{title}</h1>
            <p className="text-sm text-stone-500">{subtitle}</p>
          </div>
          <Suspense>
            <AuthForm mode={mode} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
