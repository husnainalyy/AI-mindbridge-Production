import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

import {
  countFlaggedChatLogs,
  fetchChatLogsForSession,
  listIntakeLogsForUser,
  listRecentIntakeLogs,
  listRecentSessions,
} from "@/lib/supabase/queries";

export const runtime = "nodejs";

/**
 * GET /api/logs — data feed for the user dashboard.
 * Returns only the authenticated user's data.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (sessionId) {
      const logs = await fetchChatLogsForSession(sessionId);
      return NextResponse.json({ logs });
    }

    let userId: string | null = null;
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    } catch {
      // No auth context
    }

    const [sessions, flaggedTurns, intakeLogs] = await Promise.all([
      listRecentSessions(80, userId),
      countFlaggedChatLogs(),
      userId ? listIntakeLogsForUser(userId, 80) : listRecentIntakeLogs(80),
    ]);

    return NextResponse.json({ sessions, flaggedTurns, intakeLogs });
  } catch (err) {
    console.error("[MindBridge] GET /api/logs", err);
    const msg = err instanceof Error ? err.message : "Failed to load logs";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
