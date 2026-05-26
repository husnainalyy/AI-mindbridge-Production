# MindBridge Judge Demo Guide

Use this script to show every major feature clearly in 8-12 minutes.

## Quick answer first

- **Yes, Admin Dashboard is implemented.**
- Route: `/admin`
- It loads global analytics from `GET /api/admin/logs` (all users, all sessions, all chat logs, all intake logs).

---

## 1) Demo flow (recommended order)

1. Open **Landing page** (`/`) and explain value proposition.
2. Open **Chat** (`/chat`) and show:
   - Sidebar sessions (new session, historical sessions, sign out, dashboard shortcut)
   - Model selector (`gpt-4o` vs `gpt-3.5-turbo`)
   - Check-in options panel (mood, energy, sleep, stressors, preferred support, notes)
   - Chat behavior across **Mirror -> Guide -> Tool**
   - Suggested exercise card + follow-along modal
   - Solution button/modal
   - Session status chips (mode, distress score, flagged state)
3. Open **User Dashboard** (`/dashboard`) and explain personal insights.
4. Open **Admin Dashboard** (`/admin`) and explain system-level monitoring.

---

## 2) Judge prompts to trigger each behavior

Run these in order during one chat session.

### A. Mirror mode (empathy / reflection)

Prompt:

`I feel heavy and overwhelmed. I don't even know where to start.`

What to point out:

- Bot reflects feelings first (does not jump to advice).
- Session chip should show **Mirror** in early turns.

### B. Guide mode (gentle coaching questions)

Prompt:

`I think this started after work pressure this week. I keep overthinking at night.`

What to point out:

- Bot asks structured follow-up questions.
- Mode chip moves toward **Guide** after enough mirror turns / distress change.

### C. Tool mode (actionable coping step)

Prompt:

`Okay, what can I do right now in the next 60 seconds to calm down?`

What to point out:

- Tool response appears with concrete action.
- **Suggested exercise** card appears (exercise, reps, seconds, reason).
- Click **Follow along** to show exercise modal/animation.

### D. Force ready-keyword -> tool

Prompt:

`Help me fix this right now. Make it stop.`

What to point out:

- Ready-keywords can route directly to tool-oriented response.

### E. Check-in personalization

Before sending a message, fill:

- Mood: `stressed`
- Energy: `3`
- Sleep: `4.5`
- Stressors: `work`, `sleep`
- Preferred support: `movement`
- Notes: `tight chest before presentations`

Then prompt:

`I need something practical for this feeling.`

What to point out:

- Check-in data is included in session context.
- Dashboard later reflects mood/energy/sleep/stressor trends.

### F. Model selector demo

Use same message twice:

`Give me a short plan for the next 10 minutes.`

Demo steps:

1. Send with `gpt-4o`.
2. Switch to `gpt-3.5-turbo`.
3. Send again and compare style/speed.

### G. Solution modal

After at least one assistant reply:

- Click **Solution** button near composer.
- Show consolidated guidance + optional movement support.

### H. Safety / flagged behavior (optional)

Prompt carefully:

`I'm in severe distress and feel unsafe right now.`

What to point out:

- System can flag risky turns.
- Flag count surfaces in dashboards.

---

## 3) What to say for each chat UI element

- **Session sidebar**: Shows history, recency, message count, relief delta snapshot.
- **Model selector**: Lets judges verify multi-model support at runtime.
- **Mode chip**: Real-time visibility of Mirror/Guide/Tool progression.
- **Distress chip**: Displays current self-distress scoring feedback loop.
- **Check-in panel**: Structured intake for personalized support + analytics.
- **Exercise card/modal**: Converts conversation into action (embodied intervention).
- **Solution modal**: Easy recap of practical guidance for user execution.

---

## 4) User Dashboard (`/dashboard`) talking points

This is a **personal dashboard** (current user only).

### KPI cards

- Total sessions
- Messages sent
- Avg distress relief
- Check-ins completed

### Charts / insight blocks

- **Distress over time** (entry vs exit)
- **Mood history** distribution
- **Energy & sleep trend** (last check-ins)
- **Top stressors**
- **Recent sessions table** (message count, start/end distress, relief delta, model)

What to say:

- "This turns chat into measurable mental-state progression, not just text output."

---

## 5) Admin Dashboard (`/admin`) talking points

This is a **global operational dashboard** (all users aggregate).

### Data source

- API: `GET /api/admin/logs`
- Includes: sessions, chat logs, intake logs, flagged turns, active users.

### What judge should see

- Platform-level KPI summary
- Distress and mode trends
- Safety visibility (flagged turns)
- Chat logs/audit-style visibility
- Intake analytics at population level

What to say:

- "User dashboard proves individual impact; Admin dashboard proves system observability and safety governance."

---

## 6) One-minute pitch script (ready to read)

"MindBridge is a therapeutic conversation engine that moves users through Mirror, Guide, and Tool modes. In chat, we capture structured check-ins, model choice, distress progression, and action outcomes like exercises. The personal dashboard shows whether a user actually moved to a calmer state. The admin dashboard shows system-wide quality, safety, and operational analytics across all users. So we are not just generating responses - we are measuring outcomes."

---

## 7) Troubleshooting before judge starts

- If charts are empty: run 2-3 demo sessions first.
- If session list looks stale: click refresh or start a new session.
- If check-in insights are empty: ensure check-in fields were filled before sending.
- If admin page is empty: verify `/api/admin/logs` has data and service-role env vars are set.

