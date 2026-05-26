/**
 * MindBridge seed script
 * Run: node scripts/seed.mjs
 *
 * 1. Deletes all existing sessions + related data (clean slate)
 * 2. Creates / ensures both users exist
 * 3. Seeds realistic sessions, chat logs, intake logs for each user
 *
 * Users:
 *   husnainalyyy@gmail.com / 11223344 — Husnain Ali  (regular user)
 *   alyhusnaiin@gmail.com  / 11223344 — Aly          (second user / admin viewer)
 */

import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

const SUPABASE_URL = "https://mirfjfqtafwttlbdpxbu.supabase.co";
const SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pcmZqZnF0YWZ3dHRsYmRweGJ1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3ODY1MDkxMiwiZXhwIjoyMDk0MjI2OTEyfQ.mp94Xwz0vBA2tR9jcbCfNR8gDgwhvVfvCeF-Al0rGCU";

const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ─── helpers ────────────────────────────────────────────────────────────────

function daysAgo(n, jitterHours = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(d.getHours() - jitterHours);
  return d.toISOString();
}

async function upsertUser(email, password, fullName) {
  const { data: list } = await db.auth.admin.listUsers();
  const existing = list?.users?.find((u) => u.email === email);
  if (existing) {
    // Update password + metadata to make sure it's correct
    await db.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    console.log(`  ✓ User exists, updated: ${email} (${existing.id})`);
    return existing.id;
  }
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error) throw new Error(`createUser ${email}: ${error.message}`);
  console.log(`  ✓ Created: ${email} (${data.user.id})`);
  return data.user.id;
}

async function clearUserData(userId) {
  // Delete sessions (cascade deletes chat_logs, exercise_logs, intake_logs)
  const { error } = await db.from("sessions").delete().eq("user_id", userId);
  if (error) throw new Error(`clearUserData: ${error.message}`);
}

async function clearAnonymousData() {
  // Remove any sessions with no user_id (created before auth was added)
  const { error } = await db.from("sessions").delete().is("user_id", null);
  if (error) console.warn("  ⚠ Could not clear anonymous sessions:", error.message);
}

async function addSession(userId, opts) {
  const id = randomUUID();
  const { error } = await db.from("sessions").insert({
    id,
    user_id: userId,
    title: opts.title,
    model_used: opts.model ?? "gpt-4o",
    entry_distress: opts.entry ?? null,
    exit_distress: opts.exit ?? null,
    relief_delta: opts.entry != null && opts.exit != null ? opts.entry - opts.exit : null,
    total_messages: opts.messages?.length ?? 0,
    completed: opts.completed ?? true,
    created_at: opts.createdAt,
  });
  if (error) throw new Error(`addSession "${opts.title}": ${error.message}`);
  return id;
}

async function addChatLogs(sessionId, messages, createdAt) {
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    const { error } = await db.from("chat_logs").insert({
      session_id: sessionId,
      message_index: i,
      user_message: m.user,
      bot_response: m.bot,
      mode: m.mode ?? "mirror",
      model_used: m.model ?? "gpt-4o",
      latency_ms: 900 + Math.floor(Math.random() * 2000),
      distress_score: m.distress ?? null,
      sentiment_shift: m.sentimentShift ?? null,
      exercise_triggered: m.exercise ?? null,
      flagged: m.flagged ?? false,
      flag_reason: m.flagReason ?? null,
      created_at: createdAt,
    });
    if (error) throw new Error(`addChatLog[${i}]: ${error.message}`);
  }
}

async function addIntakeLog(sessionId, intake, createdAt) {
  const { error } = await db.from("user_intake_logs").insert({
    session_id: sessionId,
    mood: intake.mood ?? null,
    energy_level: intake.energy ?? null,
    sleep_hours: intake.sleep ?? null,
    stressors: intake.stressors ?? [],
    preferred_support: intake.support ?? null,
    notes: intake.notes ?? null,
    created_at: createdAt,
  });
  if (error) throw new Error(`addIntakeLog: ${error.message}`);
}

// ─── Husnain Ali seed data ───────────────────────────────────────────────────

const HUSNAIN_SESSIONS = [
  {
    title: "Feeling overwhelmed at work today",
    model: "gpt-4o",
    entry: 7.5, exit: 4.2,
    createdAt: daysAgo(14, 3),
    intake: { mood: "overwhelmed", energy: 3, sleep: 5.5, stressors: ["work", "deadlines"], support: "plan" },
    messages: [
      {
        user: "I've been feeling so overwhelmed at work lately. My manager keeps piling on tasks and I don't know how to cope.",
        bot: "It sounds like you're carrying a really heavy load right now, and I want you to know that feeling overwhelmed in that situation makes complete sense. When our plate gets too full and we don't feel heard, it can be genuinely exhausting — both mentally and physically.\n\nCan you tell me a bit more about what's been feeling heaviest? Is it the volume of work, the pace, or maybe a sense that things aren't in your control?",
        mode: "mirror", distress: 7.5,
      },
      {
        user: "It's mostly the feeling of no control. I can't say no and I end up working late every day.",
        bot: "That feeling of being stuck — of not feeling safe to say no — is one of the most quietly draining experiences there is. It's not laziness or weakness; it's a real boundary being crossed repeatedly.\n\nLet's try one small thing: next time a task lands, instead of immediately saying yes, try buying yourself 30 seconds with 'Let me check my current load and get back to you'. That pause alone can shift the dynamic.\n\nMeanwhile, would a short breathing reset help right now? Five slow breaths, in for 4 counts, out for 6.",
        mode: "guide", distress: 6.0, sentimentShift: 0.3,
      },
      {
        user: "The breathing exercise sounds good. I also noticed my shoulders are really tense.",
        bot: "Your shoulders holding tension is your body's honest report on what's happening — it's been bracing for impact all day.\n\nLet's pair a quick movement with the breathing. Roll your shoulders backward slowly five times, then forward five times. Feel how far they drop when you consciously release them.\n\nAlso: try setting a 20-minute timer. Every time it rings, drop your shoulders and take one slow breath. Small habit, surprisingly large relief over a week.",
        mode: "guide", distress: 4.2, sentimentShift: 0.6, exercise: "stretching",
      },
    ],
  },
  {
    title: "Can't sleep, mind racing about deadlines",
    model: "gpt-4o",
    entry: 6.8, exit: 3.5,
    createdAt: daysAgo(10, 1),
    intake: { mood: "anxious", energy: 2, sleep: 4, stressors: ["deadlines", "sleep"], support: "breathing" },
    messages: [
      {
        user: "It's midnight and I can't sleep. My mind keeps racing about tomorrow's deadline.",
        bot: "Being wide awake at midnight with tomorrow looming — I hear you. Your mind is trying to 'solve' the deadline, but that cognitive spin is the exact opposite of what sleep needs.\n\nOne thing that often works: write down every worry on a piece of paper or your phone. Once it's written, your brain stops rehearsing it. It's like telling your nervous system 'I've got this recorded, you can rest now.'",
        mode: "mirror", distress: 6.8,
      },
      {
        user: "I tried that before and it didn't help much. My body also feels restless.",
        bot: "When the body is restless, writing alone won't cut it — the nervous system needs a physical release first.\n\nTry this 4-7-8 breath: Inhale 4 counts, hold 7, exhale 8. Do it four times. It activates the parasympathetic system — the 'rest' switch.\n\nIf that's still not enough, do 10 jumping jacks. It sounds counterintuitive at midnight, but burning off the cortisol surge often resets the body for sleep.",
        mode: "tool", distress: 5.2, exercise: "jumping_jacks",
      },
      {
        user: "I did the jumping jacks and I feel a bit better. Still anxious but less tense.",
        bot: "That's real progress — going from tense to just anxious is a meaningful shift. The restlessness is quieter, which means your body is more open to sleep now.\n\nOne last thing: lie down and mentally name five things you can feel — the pillow weight, the temperature of the sheet, the rhythm of your own breath. This grounds your attention in sensation rather than thought.\n\nYou've handled this. You'll face tomorrow better from a few hours of sleep than from none.",
        mode: "guide", distress: 3.5, sentimentShift: 0.8,
      },
    ],
  },
  {
    title: "Argument with family, feeling guilty",
    model: "gpt-4o",
    entry: 8.0, exit: 5.1,
    createdAt: daysAgo(7, 5),
    intake: { mood: "sad", energy: 4, sleep: 6, stressors: ["family", "relationships"], support: "mixed" },
    messages: [
      {
        user: "I had a big argument with my parents today. I said things I didn't mean and now I feel terrible.",
        bot: "That specific guilt — where you said something in the heat of the moment and you can still hear it replaying — is one of the harder feelings to sit with. It tells me you care. Someone who didn't care wouldn't feel this bad.\n\nBefore anything else: can you tell me what sparked the argument, and what part of it is sitting heaviest right now?",
        mode: "mirror", distress: 8.0,
      },
      {
        user: "I told my dad he doesn't understand me. He got really hurt. I know I went too far.",
        bot: "Telling someone they don't understand you — especially a parent — can land very hard, even if underneath it was a real feeling trying to get out.\n\nHere's the thing: the part of you that needed to be understood is valid. The delivery in anger wasn't ideal, but the need was real. Both things can be true.\n\nA short repair: 'Dad, I was angry and I said it badly. What I meant was I need you to hear me — I don't actually think you don't care.' You don't have to undo the whole argument, just the sharpest edge of it.",
        mode: "guide", distress: 6.5, sentimentShift: 0.4,
      },
      {
        user: "That script actually helps. I'll try that tonight. I feel a bit lighter now.",
        bot: "Good — lighter is exactly what you're going for right now. You recognized where it went wrong, you're willing to repair it, and you have a way forward. That's everything.\n\nOne last thing: after you talk to your dad tonight, do something kind for yourself — even five minutes of something you enjoy. Guilt has a way of keeping us in punishment mode long after the repair is done. You get to let it go.",
        mode: "guide", distress: 5.1, sentimentShift: 0.7,
      },
    ],
  },
  {
    title: "Just need to vent about my day",
    model: "gpt-3.5-turbo",
    entry: 5.0, exit: 2.8,
    createdAt: daysAgo(4, 2),
    intake: { mood: "stressed", energy: 5, sleep: 7, stressors: ["work", "motivation"], support: "movement" },
    messages: [
      {
        user: "Nothing huge happened today but everything felt off. Like a grey fog.",
        bot: "Grey-fog days are real and worth talking about — they're often more draining than the 'big' bad days because there's nothing obvious to point to.\n\nWhat time of day does the fog feel heaviest? Morning, afternoon, or all through?",
        mode: "mirror", distress: 5.0,
      },
      {
        user: "Afternoon mostly. After lunch I just can't focus or feel motivated.",
        bot: "That post-lunch dip is partly physiological — blood sugar, cortisol rhythm — but when it keeps happening, it's also often a signal of low meaning or anticipation in your afternoon.\n\nA small experiment: schedule one thing you're mildly looking forward to in the afternoon slot. Not a task — something with a small reward built in. Even a coffee you actually enjoy, or a 10-minute walk outside.",
        mode: "guide", distress: 3.5, sentimentShift: 0.5,
      },
      {
        user: "A walk outside sounds good. I haven't done that in a while.",
        bot: "Start with just 10 minutes. Headphones off if you can — let your senses have a turn. Afternoon sunlight specifically signals your circadian rhythm in a way that can shift your energy for the remaining hours.\n\nYou're already a little lighter for having named it. That matters.",
        mode: "guide", distress: 2.8, sentimentShift: 0.6,
      },
    ],
  },
  {
    title: "Good week! Checking in on progress",
    model: "gpt-4o",
    entry: 2.5, exit: 1.2,
    createdAt: daysAgo(1, 4),
    intake: { mood: "okay", energy: 8, sleep: 7.5, stressors: ["work"], support: "mixed" },
    messages: [
      {
        user: "This week was actually really good! I tried the things you suggested and felt a big difference.",
        bot: "That's genuinely wonderful to hear. Taking what we talked about and actually applying it — that's the harder part, and you did it.\n\nWhat felt like the biggest shift? I'm curious which piece clicked most for you.",
        mode: "mirror", distress: 2.5,
      },
      {
        user: "The afternoon walk made the biggest difference. Also I tried saying no to one task at work and it felt empowering.",
        bot: "Both of those are deceptively powerful. The walk addresses the body, the boundary at work addresses the mind — you basically ran a two-pronged reset.\n\nThe 'no' especially is worth celebrating. It's uncomfortable the first time, then progressively easier. You've started building that muscle.\n\nHow are you feeling about the week ahead?",
        mode: "guide", distress: 1.8, sentimentShift: 0.9,
      },
      {
        user: "I feel cautiously optimistic. A bit nervous but mostly good.",
        bot: "Cautiously optimistic with a side of nerves is a healthy and honest place to be. It means you're not bypassing the reality of it — you're stepping into it with eyes open.\n\nKeep the afternoon walk. Keep the boundary practice. Check back in whenever you need — the grey fog days are allowed to come back, and you know what to do with them now.",
        mode: "guide", distress: 1.2, sentimentShift: 1.0,
      },
    ],
  },
];

// ─── Aly seed data ────────────────────────────────────────────────────────────

const ALY_SESSIONS = [
  {
    title: "Anxiety before a big presentation",
    model: "gpt-4o",
    entry: 7.0, exit: 3.8,
    createdAt: daysAgo(12, 2),
    intake: { mood: "anxious", energy: 5, sleep: 5, stressors: ["work", "social anxiety"], support: "plan" },
    messages: [
      {
        user: "I have a presentation to 50 people tomorrow and I can't stop catastrophising.",
        bot: "Presenting to a large group triggers the same threat response as physical danger — your brain doesn't always know the difference. The catastrophising is your survival mode running simulations. It's exhausting and unhelpful, but it makes sense.\n\nWhat's the worst scenario your mind keeps landing on?",
        mode: "mirror", distress: 7.0,
      },
      {
        user: "That I'll freeze in the middle and forget everything and everyone will think I'm incompetent.",
        bot: "The freezing fear is incredibly common and feels very real. Here's what's actually true: almost no one notices a pause that feels like an eternity to you. Five seconds of silence to an audience looks like 'composure'.\n\nPractical tool for tomorrow: write your first three sentences word-for-word. If you freeze, return to that anchor sentence. You only need to get to the fourth sentence — after that, momentum carries you.",
        mode: "guide", distress: 5.0, sentimentShift: 0.4,
      },
      {
        user: "The anchor sentence idea is really good. I feel a bit calmer.",
        bot: "Good. Also: the night before a big presentation, stop preparing at least 90 minutes before sleep. More rehearsal at that point increases anxiety, not performance. Your brain consolidates what it already knows during sleep.\n\nYou've got this more than you feel right now.",
        mode: "guide", distress: 3.8, sentimentShift: 0.7,
      },
    ],
  },
  {
    title: "Feeling disconnected from friends",
    model: "gpt-4o",
    entry: 6.0, exit: 3.2,
    createdAt: daysAgo(6, 1),
    intake: { mood: "sad", energy: 6, sleep: 7, stressors: ["relationships", "loneliness"], support: "plan" },
    messages: [
      {
        user: "I've been feeling really disconnected from my friends lately. Like I'm drifting apart from everyone.",
        bot: "Drifting is one of the quietest kinds of loneliness — there's no single event to point to, just a gradual sense of distance that's hard to explain to others.\n\nIs this a recent shift, or has it been building for a while?",
        mode: "mirror", distress: 6.0,
      },
      {
        user: "It's been building for a few months. I think I've been so busy I stopped initiating plans.",
        bot: "That's a very honest self-observation. Relationships — even close ones — tend to require someone to initiate, and when both people get busy, they both wait.\n\nOne small move: reach out to one person with something concrete — 'are you free Saturday afternoon for a walk or coffee?' Specific invitations are much easier to say yes to.",
        mode: "guide", distress: 4.5, sentimentShift: 0.3,
      },
      {
        user: "I texted one friend already while we were talking. They said yes!",
        bot: "That's exactly the kind of momentum that breaks the cycle. One yes, one plan, one actual hangout — and the fog of disconnection starts to lift. Well done for not waiting until later.\n\nRelationships are surprisingly resilient when someone takes the small step first.",
        mode: "guide", distress: 3.2, sentimentShift: 0.8,
      },
    ],
  },
  {
    title: "Burnout symptoms, need help",
    model: "gpt-4o",
    entry: 8.5, exit: 6.0,
    createdAt: daysAgo(2, 3),
    intake: { mood: "overwhelmed", energy: 2, sleep: 5, stressors: ["work", "burnout", "exhaustion"], support: "mixed" },
    messages: [
      {
        user: "I think I'm experiencing burnout. I feel completely empty, no motivation, even things I used to enjoy feel pointless.",
        bot: "What you're describing — the emptiness, the loss of enjoyment in things that used to matter — that's a significant signal that your system has been running on empty for too long. It's not weakness; it's depletion.\n\nBurnout doesn't fix itself with a weekend off. It needs a real look at what's been draining without being replenished. When did you last feel genuinely rested?",
        mode: "mirror", distress: 8.5,
      },
      {
        user: "Honestly I can't remember. Maybe six months ago? I've just been going and going.",
        bot: "Six months without real restoration is serious. I want to be direct with you: burnout of this depth benefits from professional support alongside what we can work on here. A therapist or counsellor, even a few sessions, can help you map what happened and build a sustainable recovery.\n\nFor right now, today: what is one thing you can remove or defer from tomorrow's list?",
        mode: "guide", distress: 7.2, sentimentShift: 0.2,
      },
      {
        user: "I can defer the report I was going to finish tonight. That's one thing.",
        bot: "That's a real act of self-care, not an excuse — a deliberate choice to protect your recovery. Do it, and notice whether the relief you feel is a signal of how much you've been pushing.\n\nPlease also consider talking to someone qualified. You reached out here, which shows you know you need something — take that same courage a step further.",
        mode: "guide", distress: 6.0, sentimentShift: 0.4,
      },
    ],
  },
];

// ─── main ─────────────────────────────────────────────────────────────────────

async function seed() {
  console.log("\n🌱  MindBridge seed script\n");

  // 1. Create / update users
  console.log("── Creating users…");
  const husnainId = await upsertUser("husnainalyyy@gmail.com", "11223344", "Husnain Ali");
  const alyId     = await upsertUser("alyhusnaiin@gmail.com",  "11223344", "Aly");

  // 2. Clear all existing data for both users + anonymous sessions
  console.log("\n── Clearing existing data…");
  await clearUserData(husnainId);
  await clearUserData(alyId);
  await clearAnonymousData();
  console.log("  ✓ All previous sessions deleted");

  // 3. Seed Husnain's data
  console.log("\n── Seeding Husnain Ali's sessions…");
  for (const s of HUSNAIN_SESSIONS) {
    const sid = await addSession(husnainId, s);
    await addChatLogs(sid, s.messages, s.createdAt);
    if (s.intake) await addIntakeLog(sid, s.intake, s.createdAt);
    console.log(`  ✓ "${s.title}" (entry ${s.entry} → exit ${s.exit})`);
  }

  // 4. Seed Aly's data
  console.log("\n── Seeding Aly's sessions…");
  for (const s of ALY_SESSIONS) {
    const sid = await addSession(alyId, s);
    await addChatLogs(sid, s.messages, s.createdAt);
    if (s.intake) await addIntakeLog(sid, s.intake, s.createdAt);
    console.log(`  ✓ "${s.title}" (entry ${s.entry} → exit ${s.exit})`);
  }

  console.log("\n✅  Done!\n");
  console.log("  Login as Husnain:  husnainalyyy@gmail.com  /  11223344  →  /dashboard");
  console.log("  Login as Aly:      alyhusnaiin@gmail.com   /  11223344  →  /dashboard");
  console.log("  Admin panel:       /admin  (visible to any logged-in user)\n");
}

seed().catch((err) => {
  console.error("\n❌  Seed failed:", err.message);
  process.exit(1);
});
