# MindBridge — Technical Architecture

> AI-powered mental wellness chatbot with a deterministic LangGraph pipeline,
> per-user dashboards, and crisis detection.

---

## Stack at a Glance

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router) · React 19 · Tailwind CSS |
| Backend | Next.js API Routes (Node.js runtime) |
| AI Orchestration | **LangGraph** (state machine) + **LangChain** (OpenAI chains) |
| LLM | OpenAI **GPT-4o** / **GPT-3.5-turbo** (user selects) |
| Distress Scoring | OpenAI **GPT-4o-mini** (separate lightweight call) |
| Database | **Supabase** (Postgres + Row Level Security) |
| Auth | Supabase Auth (email / password) |
| Animations | Lottie (`@lottiefiles/dotlottie-react`) |
| Charts | Recharts |

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (Next.js)                        │
│                                                                 │
│   ChatInterface  ──────────────────────────►  /dashboard        │
│   (React state)                               (Recharts)        │
└────────────────────────┬────────────────────────────────────────┘
                         │  POST /api/chat
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     API Route  /api/chat                        │
│                                                                 │
│  1. Validate input + resolve auth user                          │
│  2. Create session (if new) with title from first message       │
│  3. Save intake log (mood, energy, sleep, stressors)            │
│  4. Fetch full conversation history from Supabase               │
│  5. Run LangGraph pipeline  ──────────────────────────────────► │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  LangGraph State Machine                        │
│                                                                 │
│   START                                                         │
│     │                                                           │
│     ▼                                                           │
│  ┌──────────────────┐                                           │
│  │ classifyDistress │  GPT-4o-mini scores message 1–10          │
│  │                  │  Fallback → keyword heuristic             │
│  └────────┬─────────┘                                           │
│           │                                                     │
│     ▼                                                           │
│  ┌──────────────────┐                                           │
│  │   checkCrisis    │  Scans for crisis keywords                │
│  │                  │  Flags + sends alert email if triggered   │
│  └────────┬─────────┘                                           │
│           │                                                     │
│     ▼  [determineModeTransition — pure code, no AI]            │
│                                                                 │
│     ┌──────────┬──────────┬──────────┐                         │
│     ▼          ▼          ▼                                     │
│  ┌──────┐  ┌───────┐  ┌──────┐                                 │
│  │mirror│  │ guide │  │ tool │                                  │
│  └──┬───┘  └───┬───┘  └──┬───┘                                 │
│     └──────────┴──────────┘                                     │
│                │                                                │
│     ▼                                                           │
│  ┌──────────────────┐                                           │
│  │ evaluateResponse │  Quality score (extensible)               │
│  └────────┬─────────┘                                           │
│           │                                                     │
│     ▼                                                           │
│  ┌──────────────────┐                                           │
│  │  logToSupabase   │  Saves turn · updates session metrics     │
│  └────────┬─────────┘                                           │
│           │                                                     │
│         END                                                     │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
              JSON response to browser
```

---

## The Three AI Modes

### Mode 1 — Mirror 🪞
> *"Reflect what you hear so the user feels understood."*

- Pure empathy — no advice, no suggestions
- Rephrases the user's feelings back to them
- **System prompt**: focused entirely on validation and reflection
- Used first (minimum 2 turns) and whenever distress > 7

### Mode 2 — Guide 🧭
> *"Offer one gentle, concrete suggestion."*

- One actionable step — never overwhelming
- Grounded in CBT and mindfulness techniques
- **System prompt**: calm therapist giving one specific idea
- Used after mirroring when distress is 4–7

### Mode 3 — Tool 🏃
> *"Suggest a physical exercise to reset the body."*

- Returns **structured JSON** with exercise type, reps, duration, reason
- Powers a Lottie animation modal the user can follow along with
- **Exercises**: jumping jacks, pushups, squats, stretching
- Used when user is ready for action or explicitly asks for help

---

## Routing Logic (Deterministic — Not AI)

```
if mirrorCount < 2           → MIRROR   (always listen first)
if distress > 7              → MIRROR   (too distressed for advice)
if mirrors ≥ 2, distress 4–7 → GUIDE    (ready for gentle guidance)
if guides ≥ 2, distress ≤ 6  → TOOL     (ready for movement)
if user says "help me / fix this / what can I do"
                             → TOOL     (user is asking for action)
default                      → GUIDE
```

**Key design decision**: the AI cannot choose its own mode.  
The LLM only generates the response — a deterministic rule engine decides *which persona* to use.

---

## Distress Scoring

Every message is independently scored 1–10 by GPT-4o-mini:

```
GPT-4o-mini prompt:
  "Return ONLY compact JSON: {"score": number}
   where score is 1-10 emotional distress
   (10 = imminent crisis language)"
```

| Score | Meaning | Action |
|---|---|---|
| 1–3 | Low distress | Guide or Tool mode |
| 4–6 | Moderate | Mirror → Guide transition |
| 7–9 | High | Force Mirror mode |
| > 9 | Crisis | Flag session + send alert email |

**Fallback chain**: GPT-4o-mini → keyword heuristic (offline-safe)

---

## Crisis Detection

Two independent triggers — either one flags the session:

1. **Keyword scan** (instant, no LLM) — detects: `"kill myself"`, `"want to die"`, `"suicide"`, `"hurt myself"`, `"no point living"`, `"better off dead"`
2. **Distress score > 9** (from GPT-4o-mini scoring)

On trigger:
- Session marked `flagged = true` in database
- Alert email sent via SMTP
- Visible in Admin dashboard under "Flagged" tab

---

## Fallback Mechanisms

| Component | Primary | Fallback |
|---|---|---|
| Distress scoring | GPT-4o-mini | Keyword heuristic (no API needed) |
| Mode routing | Rule engine | Defaults to `guide` |
| Exercise suggestion | GPT JSON output | Hardcoded jumping jacks payload |
| DB logging | Supabase write | Silent fail — response still sent |
| Crisis alert | SMTP email | Silent fail — chat continues |
| Authentication | Supabase session | `userId = null` — chat still works |

**Principle**: every AI call has a non-AI fallback. Every side effect (logging, email, auth) is wrapped so it can **never block** the user from getting a response.

---

## Data Flow — One Full Turn

```
User types: "I can't sleep, mind racing about tomorrow"
                    │
                    ▼
  /api/chat receives message + sessionId
                    │
                    ▼
  Fetch history from chat_logs (ordered by message_index)
  → builds full transcript array
                    │
                    ▼
  LangGraph starts:
    classifyDistress  →  GPT-4o-mini  →  score: 6.8
    checkCrisis       →  no keywords  →  not flagged
    determineModeTransition  →  mirrorCount=0  →  MIRROR
    mirrorNode        →  GPT-4o with MIRROR_SYSTEM prompt
                      →  "Being wide awake at midnight
                          with tomorrow looming — I hear you..."
    logToSupabase     →  saves turn, distress=6.8, mode=mirror
                    │
                    ▼
  Response + distressScore + mode sent to browser
                    │
                    ▼
  Browser renders message bubble
  ModeIndicator updates (shows current mode)
  Distress saved to session → dashboard chart updates
```

---

## Database Schema

```sql
sessions          — one row per conversation
  user_id         — links to auth.users (RLS enforced)
  title           — auto-generated from first message
  entry_distress  — distress score at session start
  exit_distress   — distress score at session end
  relief_delta    — entry - exit  (positive = improved)

chat_logs         — one row per exchange
  message_index   — ordering
  user_message    — raw user text
  bot_response    — AI response
  mode            — mirror | guide | tool
  distress_score  — 1-10 score for that turn
  flagged         — crisis flag

user_intake_logs  — structured check-in data
  mood            — overwhelmed | anxious | sad | stressed | okay
  energy_level    — 1-10
  sleep_hours     — decimal
  stressors       — JSON array
```

All tables have **Row Level Security** — users can only read their own data. Admin routes use the service role key to bypass RLS.

---

## User Dashboard

Personal analytics derived from the database in real time:

- **Overview** — KPI cards, distress trend line, mood history, energy & sleep area chart, top stressors
- **Sessions** — every past conversation with relief score, clickable to reopen in chat
- **Trends** — relief per session bar chart, distress journey, stressor frequency
- **Profile** — account info, wellness summary, milestone achievements

---

## Admin Dashboard (`/admin`)

Full observability across all users:

- All sessions with user, model, distress scores
- Full chat log viewer (every message + AI response)
- All check-in data
- Flagged sessions with flag reason

---

*Built for the MindBridge Hackathon · Next.js 16 · LangGraph · OpenAI · Supabase*
