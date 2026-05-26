import { NextResponse } from "next/server";
import {
  countActiveUsers,
  countFlaggedChatLogs,
  listRecentChatLogs,
  listRecentIntakeLogs,
  listRecentSessions,
} from "@/lib/supabase/queries";

export const runtime = "nodejs";

/**
 * GET /api/admin/logs — full analytics for the admin dashboard.
 * Returns ALL users' sessions, chat logs (with actual messages), intake data.
 * No user filtering — service role client reads everything.
 */
export async function GET() {
  try {
    const [sessions, chatLogs, intakeLogs, flaggedTurns, activeUsers] =
      await Promise.all([
        listRecentSessions(200),         // all sessions, no userId filter
        listRecentChatLogs(150),         // recent chat logs with user+bot messages
        listRecentIntakeLogs(200),       // all intake check-ins
        countFlaggedChatLogs(),
        countActiveUsers(),
      ]);

    return NextResponse.json({
      sessions,
      chatLogs,
      intakeLogs,
      flaggedTurns,
      activeUsers,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load admin logs";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
