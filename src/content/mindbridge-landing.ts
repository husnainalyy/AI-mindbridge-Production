/**
 * Landing page copy — aligned with `context.md` (MindBridge product spec).
 * Update this file when product messaging changes.
 */

export const brand = {
  shortName: "MB.",
  name: "MindBridge",
  tagline:
    "We earn your trust in 14 minutes — by knowing when to listen, when to guide, and when to help. In that order.",
  footerBlurb:
    "AI mental health support with a LangGraph-driven Mirror → Guide → Tool arc. One session, measurable calm — not weeks of tracking.",
};

export const nav = {
  links: [
    { href: "#inicio", label: "Home" },
    { href: "#product", label: "Product" },
    { href: "#modes", label: "Modes & stack" },
    { href: "#impact", label: "Impact" },
    { href: "#faq", label: "FAQ" },
  ],
  cta: { href: "/chat", label: "Start a session" },
};

export const hero = {
  badge: "Mirror · Guide · Tool — powered by LangGraph",
  titleBefore: "From your worst moment to a",
  titleHighlight: "measurably calmer",
  titleAfter: "state — in one session.",
  subtitle:
    "MindBridge does not track you across weeks. It earns trust in a single conversation and proves it with entry/exit distress scores, mode timing, and session analytics in Supabase.",
  primaryCta: { href: "/chat", label: "Start a session" },
  secondaryCta: { href: "#metodologia", label: "How it works" },
  trustLine: "Free to try · No account required to start",
  heroCard: {
    title: "GPT-4o or GPT-3.5-turbo",
    subtitle: "User-selectable models",
  },
};

export const about = {
  eyebrow: "Why MindBridge",
  title: "More than a chatbot — a state machine that respects emotional pacing.",
  body: "Plain LangChain chains are linear. MindBridge uses LangGraph so the next step depends on what just happened: always mirror at least twice before guiding, stay in mirror when distress is high, and only open Tool mode when the user is ready to move. Crisis keywords trigger an immediate Gmail SMTP alert to your ALERT_EMAIL.",
  stats: [
    { value: "3", label: "Therapeutic modes" },
    { value: "1", label: "Session focus (no cross-week tracking)" },
  ],
  link: { href: "#modes", label: "See the conversation arc" },
};

export const painSection = {
  title: "Sound familiar?",
  subtitle:
    "MindBridge is designed for these exact friction points — with hard rules the LLM cannot override.",
  items: [
    {
      key: "advice",
      title: "Bots that advise before you feel heard",
      description:
        "MindBridge stays in Mirror mode until validation lands: reflect, validate, one gentle question — no “should,” no exercises, no fixes until the graph says you are ready.",
    },
    {
      key: "spiral",
      title: "Racing thoughts with nowhere to put the energy",
      description:
        "When distress drops and the user signals readiness (“what can I do”, “help me”), Tool mode maps emotion to one physical exercise (Lottie + reps + timer) with science-backed rationale.",
    },
    {
      key: "wide-proof",
      title: "No proof anything actually helped",
      description:
        "Every message logs to Supabase: mode, latency, distress score, sentiment shift, optional exercise. Sessions store entry vs exit distress so relief delta is real data, not vibes.",
      wide: true,
    },
    {
      key: "crisis",
      title: "Crisis language with no escalation",
      description:
        "Crisis keyword scan flags the session and sends an SMTP email with session id, message, and timestamp via Nodemailer + Gmail — while the UI continues to respond safely.",
      wide: true,
    },
  ],
};

export type FeatureCard = {
  id: string;
  title: string;
  summary: string;
  modalTitle: string;
  modalBody: string;
  layout: "tall" | "wide" | "default";
  icon: "user" | "users" | "activity" | "layout";
};

export const featuresSection = {
  eyebrow: "What ships in the stack",
  title: "Product surface area",
  hint: "Click a card for spec detail from the MindBridge build plan",
  cards: [
    {
      id: "mirror",
      title: "Mirror mode",
      summary:
        "Reflect and validate. User feels heard. Under three sentences, no advice.",
      modalTitle: "Mirror mode (LangChain prompt)",
      modalBody:
        "Paraphrase in emotional terms, validate as understandable, end with one gentle open question. Never use the word “should.” This mode runs until mirrorCount ≥ 2 and distress rules in edges.ts allow a transition.",
      layout: "tall",
      icon: "user",
    },
    {
      id: "guide-tool",
      title: "Guide + Tool modes",
      summary:
        "Socratic questions, then one exercise JSON — jumping jacks, pushups, squats, or stretching with Lottie, reps, and timer.",
      modalTitle: "Guide & Tool pipeline",
      modalBody:
        "Guide: one question only — externalize, scale 1–10, or find the crack. Tool: return strict JSON with message, exercise key, reps, duration_seconds, and reason (e.g. cortisol). ExerciseModal handles start, rep taps/spacebar, completion rating, and exercise_logs in Supabase.",
      layout: "wide",
      icon: "users",
    },
    {
      id: "graph",
      title: "LangGraph brain",
      summary:
        "classifyDistress → checkCrisis → determineMode → mirror/guide/tool nodes → evaluateResponse → logToSupabase.",
      modalTitle: "Graph flow",
      modalBody:
        "START → classifyDistress → checkCrisis (SMTP if needed) → determineMode → mirrorNode | guideNode | toolNode (exerciseSelector) → evaluateResponse → logToSupabase → END. Graph compiles once and is reused per request.",
      layout: "default",
      icon: "activity",
    },
    {
      id: "dashboard",
      title: "Personal dashboard",
      summary:
        "Live KPIs, relief trend over time, mode timeline, model latency comparison — all powered by Supabase Realtime.",
      modalTitle: "Dashboard overview",
      modalBody:
        "MetricsCards for sessions today, average relief delta, duration, and satisfaction. SessionChart line: relief delta over session index. ModeTimeline bar: Mirror→Guide→Tool with the turning-point message highlighted. Model comparison for latency vs outcomes.",
      layout: "default",
      icon: "layout",
    },
  ] satisfies FeatureCard[],
};

export const methodology = {
  eyebrow: "Trust & safety",
  title: "Clear, empathetic, and observable",
  body: "The bot never offers advice before earning the right to. Distress is scored per message; crisis keywords flag chat_logs and trigger email alerts. Observability is first-class: latency_ms, mode appropriateness, sentiment_shift, and optional exercise_triggered on every turn.",
  quote:
    "“Most chatbots respond to what you say. MindBridge knows when to listen, when to ask, and when to make you move — and it never skips a step.”",
  bullets: [
    {
      title: "Supabase observability",
      text: "sessions + chat_logs + exercise_logs; Realtime publication for dashboard freshness.",
    },
    {
      title: "SMTP crisis path",
      text: "Nodemailer + Gmail when CRISIS_KEYWORDS match — includes session id and flagged text to ALERT_EMAIL.",
    },
    {
      title: "Animations",
      text: "Lottie React for exercises; Framer Motion for box breathing — with text fallback if JSON fails.",
    },
  ],
  imageAlt: "Calm focus — single-session mental health support",
};

export const testimonialsSection = {
  title: "Outcomes the dashboard proves",
  subtitleHref: "#impact",
  subtitleLabel: "See metrics story",
  items: [
    {
      quote:
        "“Mirror mode finally felt like pause instead of fixes. I could breathe before it asked a single scaling question.”",
      initials: "A.R.",
      name: "Anonymous participant",
      role: "Pilot session — high entry distress",
    },
    {
      quote:
        "“Seeing my entry distress at 8.2 and exit at 3.4 on the session card made relief feel real — measurable progress, not just assumed.”",
      initials: "J.",
      name: "Early access user",
      role: "Beta tester — personal dashboard",
    },
    {
      quote:
        "“Jumping jacks after the graph shifted to Tool mode matched my anxiety spike. The rep counter + timer kept me honest.”",
      initials: "M.L.",
      name: "Lab tester",
      role: "Tool mode + exercise_logs",
    },
  ],
};

export const faqSection = {
  title: "FAQ",
  items: [
    {
      q: "Is MindBridge therapy or a medical device?",
      a: "No. MindBridge is a mental wellness support tool with crisis keyword alerting and human escalation via email. It is not a substitute for professional care — see your clinician or emergency services if you are at risk.",
    },
    {
      q: "How do Mirror, Guide, and Tool modes decide?",
      a: "LangGraph edges encode hard rules: e.g. mirror until two reflections, stay in mirror if distress > 7, move to guide when counts and distress bands match, open tool after guide questions and lower distress — or immediately if the user asks for something to do using readyKeywords.",
    },
    {
      q: "Which LLM should I pick?",
      a: "GPT-4o targets higher relief quality; GPT-3.5-turbo trades some accuracy for lower latency. The UI exposes a selector and your dashboard compares outcomes across both.",
    },
    {
      q: "What data is stored?",
      a: "Per context.md: session aggregates, per-message chat_logs with mode and latency, and exercise_logs after Tool completions. Single-session product philosophy — no multi-week user tracking in the spec.",
    },
    {
      q: "What happens in a crisis message?",
      a: "Messages are scanned for crisis keywords; chat_logs.flagged is set, and sendCrisisAlert fires a Gmail SMTP alert with session id, text, and timestamp.",
    },
  ],
};

export const finalCta = {
  title: "Ready to try the arc?",
  body: "Open a session, share what's on your mind, follow the arc, and see your relief delta on your personal dashboard.",
  cta: { href: "/chat", label: "Open chat" },
};

export const footer = {
  columns: [
    {
      title: "Navigate",
      links: [
        { href: "#inicio", label: "Home" },
        { href: "#modes", label: "Three modes" },
        { href: "/chat", label: "Chat" },
        { href: "/dashboard", label: "Dashboard" },
      ],
    },
    {
      title: "Stack",
      links: [
        { href: "https://langchain.com", label: "LangChain + LangGraph" },
        { href: "https://supabase.com", label: "Supabase" },
        { href: "https://ui.shadcn.com", label: "shadcn/ui" },
      ],
    },
    {
      title: "Alerts",
      links: [
        {
          href: "#faq",
          label: "Crisis path → Gmail SMTP + ALERT_EMAIL",
        },
      ],
    },
  ],
  legal: [
    { href: "#", label: "Privacy (placeholder)" },
    { href: "#", label: "Terms (placeholder)" },
  ],
  copyright: `© ${new Date().getFullYear()} MindBridge — AI mental wellness, one session at a time.`,
};

export const techStack = [
  "Next.js (App Router, src/app)",
  "shadcn/ui + Tailwind CSS v4",
  "LangGraph + LangChain",
  "OpenAI GPT-4o & GPT-3.5-turbo",
  "Supabase Postgres + Realtime",
  "Nodemailer + Gmail SMTP",
  "Lottie React + Framer Motion",
  "Recharts dashboard",
];

export const exercises = [
  {
    id: "jumping_jacks",
    label: "Jumping Jacks",
    emotion: "Anxiety / racing thoughts / panic",
    science: "Burns adrenaline, forces rhythmic breathing",
  },
  {
    id: "pushups",
    label: "Push-Ups",
    emotion: "Anger / frustration / tension",
    science: "Channels physical tension into productive output",
  },
  {
    id: "squats",
    label: "Squats",
    emotion: "Overwhelm / frozen / scattered",
    science: "Grounds you physically, activates large muscle groups",
  },
  {
    id: "stretching",
    label: "Full Body Stretch",
    emotion: "Exhaustion / low energy / sad",
    science: "Releases muscle tension stored from emotional stress",
  },
] as const;

export const media = {
  hero: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80",
  methodology: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
  avatars: [
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100",
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=100&h=100",
  ],
};
