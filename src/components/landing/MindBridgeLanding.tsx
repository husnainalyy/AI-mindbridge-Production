"use client";

import Image from "next/image";
import Link from "next/link";
import { Inter, Playfair_Display } from "next/font/google";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  LayoutDashboard,
  Menu,
  MessageCircle,
  MousePointerClick,
  Plus,
  ShieldAlert,
  Sparkles,
  ShieldCheck,
  Star,
  User,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import * as C from "@/content/mindbridge-landing";
import type { FeatureCard } from "@/content/mindbridge-landing";
import { cn } from "@/lib/utils";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--mb-serif",
  weight: ["400", "500", "600"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--mb-sans",
  weight: ["300", "400", "500", "600"],
});

const painIcons = [MessageCircle, Zap, BarChart3, ShieldAlert];

function FeatureIcon({ icon }: { icon: FeatureCard["icon"] }) {
  const cls = "size-7 text-stone-400 transition-colors group-hover:text-stone-900";
  switch (icon) {
    case "users":
      return <Users className={cls} strokeWidth={2} />;
    case "activity":
      return <Activity className={cls} strokeWidth={2} />;
    case "layout":
      return <LayoutDashboard className={cls} strokeWidth={2} />;
    default:
      return <User className={cls} strokeWidth={2} />;
  }
}

function Stars() {
  return (
    <div className="mb-4 flex gap-1 text-[#e85b3a]">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className="size-4 fill-current" strokeWidth={2} />
      ))}
    </div>
  );
}

export function MindBridgeLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<{ title: string; body: string } | null>(
    null
  );

  const openModal = useCallback((title: string, body: string) => {
    setModal({ title, body });
    document.body.style.overflow = "hidden";
  }, []);

  const closeModal = useCallback(() => {
    setModal(null);
    document.body.style.overflow = "";
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeModal]);

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".landing-reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("landing-reveal-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px", threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={cn(
        "mindbridge-landing overflow-x-hidden scroll-smooth bg-white text-stone-600 antialiased selection:bg-[#ffe7df] selection:text-stone-900",
        playfair.variable,
        inter.variable
      )}
    >
      <nav className="fixed left-0 right-0 top-4 z-50 flex justify-center px-4">
        <div className="landing-glass-nav flex w-full max-w-5xl items-center justify-between rounded-[2rem] py-3 pl-6 pr-6 shadow-sm transition-all duration-300">
          <Link
            href="#inicio"
            className="font-serif relative z-50 text-xl font-medium tracking-tighter text-stone-900"
          >
            {C.brand.shortName}
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-stone-500 md:flex">
            {C.nav.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="transition-colors hover:text-stone-900"
              >
                {l.label}
              </Link>
            ))}
          </div>

          <Link
            href={C.nav.cta.href}
            className="hidden items-center justify-center rounded-full bg-[#222222] px-6 py-2.5 text-xs font-semibold uppercase tracking-wide text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-black hover:shadow-xl md:inline-flex"
          >
            {C.nav.cta.label}
          </Link>

          <button
            type="button"
            className="p-1 text-stone-800 md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>

        {menuOpen ? (
          <div className="absolute left-4 right-4 top-full z-40 mt-3 rounded-3xl border border-stone-100 bg-white p-6 shadow-xl md:hidden">
            <div className="flex flex-col gap-4 text-sm font-medium text-stone-700">
              {C.nav.links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="py-1"
                >
                  {l.label}
                </Link>
              ))}
              <Link
                href={C.nav.cta.href}
                onClick={() => setMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center rounded-full bg-[#222222] px-6 py-3 text-xs font-semibold uppercase tracking-wide text-white"
              >
                {C.nav.cta.label}
              </Link>
            </div>
          </div>
        ) : null}
      </nav>

      <header
        id="inicio"
        className="landing-reveal landing-reveal-visible relative mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-4 pb-20 pt-32 md:px-8"
      >
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="order-2 space-y-8 lg:order-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-stone-100 bg-stone-50 px-4 py-1.5 text-xs font-medium text-stone-500">
              <span className="size-2 rounded-full bg-[#e85b3a]" />
              {C.hero.badge}
            </div>

            <h1 className="text-5xl font-medium leading-[1.1] tracking-tight text-stone-900 md:text-6xl lg:text-7xl">
              {C.hero.titleBefore}{" "}
              <span className="font-serif italic text-[#e85b3a]">
                {C.hero.titleHighlight}
              </span>{" "}
              {C.hero.titleAfter}
            </h1>

            <p className="max-w-md text-lg font-light leading-relaxed text-stone-500 md:text-xl">
              {C.hero.subtitle}
            </p>

            <div className="flex flex-col gap-4 pt-4 sm:flex-row">
              <Link
                href={C.hero.primaryCta.href}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e85b3a] px-8 py-4 text-sm font-medium text-white shadow-[0_10px_30px_-10px_rgba(232,91,58,0.6)] transition-all hover:bg-[#cc4f32]"
              >
                {C.hero.primaryCta.label}
                <ArrowRight className="size-[18px]" strokeWidth={2} />
              </Link>
              <Link
                href={C.hero.secondaryCta.href}
                className="inline-flex items-center justify-center rounded-full border border-stone-200 bg-white px-8 py-4 text-sm font-medium text-stone-600 transition-all hover:bg-stone-50"
              >
                {C.hero.secondaryCta.label}
              </Link>
            </div>

            <div className="flex items-center gap-4 pt-8 text-xs font-medium text-stone-400">
              <div className="flex -space-x-2">
                {C.media.avatars.map((src, i) => (
                  <Image
                    key={src}
                    src={src}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 rounded-full border-2 border-white object-cover"
                  />
                ))}
              </div>
              <span>{C.hero.trustLine}</span>
            </div>
          </div>

          <div className="relative order-1 lg:order-2">
            <div className="relative z-10 aspect-[4/5] overflow-hidden rounded-[2.5rem] shadow-2xl shadow-stone-200/50 transition-transform duration-700 hover:scale-[1.02]">
              <Image
                src={C.media.hero}
                alt="MindBridge calm focus"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              <div className="absolute bottom-6 left-6 right-6 flex items-center gap-4 rounded-[1.5rem] border border-white/50 bg-white/90 p-4 shadow-lg backdrop-blur-md">
                <div className="rounded-full bg-green-100 p-2 text-green-700">
                  <CheckCircle2 className="size-5" strokeWidth={2} />
                </div>
                <div>
                  <p className="font-serif text-sm font-medium text-stone-900">
                    {C.hero.heroCard.title}
                  </p>
                  <p className="text-xs text-stone-500">
                    {C.hero.heroCard.subtitle}
                  </p>
                </div>
              </div>
            </div>
            <div className="absolute -right-10 -top-10 -z-0 size-64 rounded-full bg-[#e85b3a]/18 blur-3xl" />
          </div>
        </div>
      </header>

      <section id="product" className="landing-reveal bg-stone-50 py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="flex flex-col items-center gap-12 rounded-[2.5rem] bg-white p-8 shadow-sm md:flex-row md:gap-24 md:p-16">
            <div className="flex-1 space-y-6">
              <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
                {C.about.eyebrow}
              </span>
              <h2 className="text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
                {C.about.title}
              </h2>
              <p className="font-light leading-relaxed text-stone-500">
                {C.about.body}
              </p>
              <Link
                href={C.about.link.href}
                className="inline-block border-b border-stone-300 pb-1 text-sm font-medium text-stone-900 transition-colors hover:border-stone-900"
              >
                {C.about.link.label}
              </Link>
            </div>
            <div className="grid w-full flex-1 grid-cols-2 gap-6">
              {C.about.stats.map((s) => (
                <div
                  key={s.label}
                  className="rounded-[2rem] border border-stone-100 bg-[#faf7f8] p-8 text-center"
                >
                  <span className="mb-2 block font-serif text-5xl text-[#e85b3a]">
                    {s.value}
                  </span>
                  <span className="text-sm font-medium text-stone-600">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pain" className="landing-reveal mx-auto max-w-7xl px-4 py-24 md:px-8">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <h2 className="mb-4 text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
            {C.painSection.title}
          </h2>
          <p className="font-light text-stone-500">
            {C.painSection.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {C.painSection.items.map((item, idx) => {
            const Icon = painIcons[idx] ?? MessageCircle;
            const wide = item.wide;
            return (
              <div
                key={item.key}
                className={cn(
                  "group rounded-[2rem] border border-stone-100 bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-stone-100",
                  wide && "flex flex-col items-center gap-6 md:col-span-2 md:flex-row md:p-10"
                )}
              >
                <div
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fff6f1] text-[#e85b3a] transition-transform group-hover:scale-110",
                    !wide && "mb-6"
                  )}
                >
                  <Icon className="size-6" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="mb-2 font-serif text-lg font-medium text-stone-900 md:mb-3">
                    {item.title}
                  </h3>
                  <p className="max-w-2xl text-sm leading-relaxed text-stone-500">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="stack"
        className="landing-reveal border-y border-stone-100 bg-white py-16 md:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-12 px-4 md:px-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              Build stack
            </span>
            <div className="mt-4 flex flex-wrap gap-2">
              {C.techStack.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-600"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              Tool mode → exercise mapping
            </span>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {C.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-2xl border border-stone-100 bg-[#faf7f8] p-5 text-left"
                >
                  <p className="text-sm font-medium text-stone-900">{ex.label}</p>
                  <p className="mt-1 text-xs text-stone-500">{ex.emotion}</p>
                  <p className="mt-3 text-xs font-light leading-relaxed text-stone-400">
                    {ex.science}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <p className="mx-auto max-w-3xl text-center text-xs font-light leading-relaxed text-stone-400">
            Observability: per message — distress score, sentiment shift, latency_ms,
            mode (mirror/guide/tool), optional exercise_triggered, flagged + flag_reason.
            Per session — entry_distress, exit_distress, relief_delta, turning_point_message,
            user_satisfaction, model_used, completed — stored in Supabase and visible on your personal dashboard.
          </p>
        </div>
      </section>

      <section
        id="modes"
        className="landing-reveal mx-auto max-w-7xl rounded-[3rem] bg-stone-50 px-4 py-24 md:px-8"
      >
        <div className="mb-12 flex flex-col items-end justify-between gap-4 px-4 md:flex-row">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              {C.featuresSection.eyebrow}
            </span>
            <h2 className="mt-2 text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
              {C.featuresSection.title}
            </h2>
          </div>
          <p className="flex items-center gap-1 text-xs font-light text-stone-400">
            <MousePointerClick className="size-3.5" strokeWidth={2} />
            {C.featuresSection.hint}
          </p>
        </div>

        <div className="grid auto-rows-min grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          {C.featuresSection.cards.map((card) => {
            const isTall = card.layout === "tall";
            const isWide = card.layout === "wide";
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => openModal(card.modalTitle, card.modalBody)}
                className={cn(
                  "group flex cursor-pointer flex-col justify-between rounded-[2rem] bg-white p-8 text-left shadow-sm transition-all duration-500 hover:scale-[1.01] hover:bg-[#ffd9cc]",
                  isTall && "min-h-[320px] md:row-span-2",
                  isWide &&
                    "min-h-[220px] md:col-span-2 md:flex-row md:items-center md:justify-between",
                  !isTall && !isWide && "min-h-[240px]"
                )}
              >
                <div className={cn("w-full", isWide && "flex-1 pr-6")}>
                  <div
                    className={cn(
                      "mb-6 flex items-start justify-between",
                      isWide && "mb-4 items-center gap-4"
                    )}
                  >
                    {isWide ? (
                      <div className="flex flex-1 items-center gap-4">
                        <div className="rounded-full bg-stone-50 p-3 text-stone-400 transition-colors group-hover:bg-white/30 group-hover:text-stone-900">
                          <FeatureIcon icon={card.icon} />
                        </div>
                        <h3 className="font-serif text-2xl font-medium text-stone-900">
                          {card.title}
                        </h3>
                      </div>
                    ) : (
                      <>
                        <div className="rounded-full bg-stone-50 p-3 text-stone-400 transition-colors group-hover:bg-white/30 group-hover:text-stone-900">
                          <FeatureIcon icon={card.icon} />
                        </div>
                        <Plus className="size-5 text-stone-400" strokeWidth={2} />
                      </>
                    )}
                  </div>
                  {!isWide ? (
                    <>
                      <h3 className="mb-2 font-serif text-2xl font-medium text-stone-900 group-hover:text-stone-900">
                        {card.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-stone-500 transition-colors group-hover:text-stone-800/80">
                        {card.summary}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm leading-relaxed text-stone-500 transition-colors group-hover:text-stone-800/80">
                      {card.summary}
                    </p>
                  )}
                </div>
                {!isWide ? (
                  <span className="mt-8 text-xs font-semibold uppercase tracking-wide text-stone-400 transition-colors group-hover:text-stone-900">
                    View details
                  </span>
                ) : (
                  <Plus
                    className="mt-4 hidden shrink-0 text-stone-400 md:mt-0 md:block"
                    strokeWidth={2}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section
        id="metodologia"
        className="landing-reveal mx-auto max-w-7xl px-4 py-24 md:px-8"
      >
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <div className="relative order-2 lg:order-1">
            <div className="aspect-square overflow-hidden rounded-[2.5rem]">
              <Image
                src={C.media.methodology}
                alt={C.methodology.imageAlt}
                width={900}
                height={900}
                className="size-full object-cover grayscale transition-all duration-700 hover:grayscale-0"
              />
            </div>
            <div className="absolute -bottom-6 -right-6 hidden max-w-xs rounded-[2rem] bg-[#ffd9cc] p-8 text-stone-900 shadow-xl md:block">
              <Sparkles className="mb-2 size-6" strokeWidth={2} />
              <p className="text-sm font-medium leading-relaxed">
                {C.methodology.quote}
              </p>
            </div>
          </div>

          <div className="order-1 space-y-8 lg:order-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-stone-400">
                {C.methodology.eyebrow}
              </span>
              <h2 className="mt-2 text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
                {C.methodology.title}
              </h2>
            </div>
            <p className="text-lg font-light leading-relaxed text-stone-500">
              {C.methodology.body}
            </p>
            <ul className="space-y-4">
              {C.methodology.bullets.map((b) => (
                <li key={b.title} className="flex items-start gap-4">
                  <div className="rounded-xl bg-stone-50 p-2 text-[#e85b3a]">
                    <ShieldCheck className="size-5" strokeWidth={2} />
                  </div>
                  <div>
                    <h4 className="font-medium text-stone-900">{b.title}</h4>
                    <p className="mt-1 text-sm font-light text-stone-500">
                      {b.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        id="impact"
        className="landing-reveal border-y border-stone-100 bg-white px-4 py-24 md:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col items-end justify-between md:flex-row">
            <h2 className="text-3xl font-medium tracking-tight text-stone-900 md:text-4xl">
              {C.testimonialsSection.title}
            </h2>
            <Link
              href={C.testimonialsSection.subtitleHref}
              className="mt-4 inline-flex items-center gap-1 border-b border-stone-200 pb-0.5 text-sm font-medium text-stone-900 transition-colors hover:border-[#e85b3a] hover:text-[#e85b3a] md:mt-0"
            >
              {C.testimonialsSection.subtitleLabel}
              <ArrowRight className="size-4" strokeWidth={2} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {C.testimonialsSection.items.map((t, i) => (
              <div
                key={`${t.name}-${i}`}
                className="rounded-[2rem] border border-[#ffe7df] bg-[#fff6f1] p-8"
              >
                <Stars />
                <p className="mb-6 text-sm italic leading-relaxed text-stone-600">
                  {t.quote}
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-white text-sm font-bold text-[#e85b3a]">
                    {t.initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      {t.name}
                    </p>
                    <p className="text-xs text-stone-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="landing-reveal mx-auto max-w-3xl px-4 py-24 md:px-8">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-medium tracking-tight text-stone-900">
            {C.faqSection.title}
          </h2>
        </div>

        <div className="mb-12 space-y-4">
          {C.faqSection.items.map((item) => (
            <details
              key={item.q}
              className="group cursor-pointer rounded-[2rem] bg-stone-50 p-6 transition-colors hover:bg-[#fff6f1] [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex items-center justify-between font-medium text-stone-900">
                {item.q}
                <ChevronDown
                  className="size-5 shrink-0 transition-transform group-open:rotate-180"
                  strokeWidth={2}
                />
              </summary>
              <div className="mt-4 text-sm font-light leading-relaxed text-stone-500">
                {item.a}
              </div>
            </details>
          ))}
        </div>

        <div className="rounded-[2.5rem] border border-[#ffd9cc]/60 bg-[#fff1eb] p-10 text-center">
          <h3 className="mb-4 font-serif text-2xl text-stone-900">
            {C.finalCta.title}
          </h3>
          <p className="mx-auto mb-8 max-w-md font-light text-stone-500">
            {C.finalCta.body}
          </p>
          <Link
            href={C.finalCta.cta.href}
            className="inline-flex items-center justify-center rounded-full bg-stone-900 px-8 py-3 text-sm font-medium text-white shadow-lg transition-all hover:-translate-y-1 hover:bg-stone-800 hover:shadow-xl"
          >
            {C.finalCta.cta.label}
          </Link>
        </div>
      </section>

      <footer className="landing-reveal border-t border-stone-100 bg-white pb-10 pt-20">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-4">
            <div className="space-y-4">
              <span className="font-serif text-2xl font-medium text-stone-900">
                {C.brand.shortName}
              </span>
              <p className="text-sm font-light leading-relaxed text-stone-400">
                {C.brand.footerBlurb}
              </p>
            </div>
            {C.footer.columns.map((col) => (
              <div key={col.title}>
                <h4 className="mb-4 text-sm font-medium text-stone-900">
                  {col.title}
                </h4>
                <ul className="space-y-2 text-sm font-light text-stone-500">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="transition-colors hover:text-[#e85b3a]"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-stone-100 pt-8 text-xs font-light text-stone-400 md:flex-row">
            <p>{C.footer.copyright}</p>
            <div className="flex gap-4">
              {C.footer.legal.map((l) => (
                <Link
                  key={l.label}
                  href={l.href}
                  className="hover:text-[#e85b3a]"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {modal ? (
        <div
          role="dialog"
          aria-modal="true"
          data-open
          className="landing-modal-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-4 backdrop-blur-sm data-[open]:opacity-100"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="landing-modal-panel relative w-full max-w-lg rounded-[2.5rem] border border-white/50 bg-white p-8 shadow-2xl md:p-12">
            <button
              type="button"
              onClick={closeModal}
              className="absolute right-6 top-6 rounded-full bg-stone-50 p-2 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900"
              aria-label="Close"
            >
              <X className="size-5" strokeWidth={2} />
            </button>
            <div className="mb-6">
              <span className="mb-4 inline-block rounded-2xl bg-[#fff1eb] p-3 text-[#e85b3a]">
                <Sparkles className="size-6" strokeWidth={2} />
              </span>
              <h3 className="font-serif text-3xl font-medium text-stone-900">
                {modal.title}
              </h3>
            </div>
            <p className="mb-8 text-lg font-light leading-relaxed text-stone-500">
              {modal.body}
            </p>
            <Link
              href="/chat"
              onClick={closeModal}
              className="inline-flex w-full items-center justify-center rounded-full bg-stone-900 px-6 py-4 text-sm font-medium text-white shadow-lg transition-all hover:bg-stone-800"
            >
              Open chat
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
