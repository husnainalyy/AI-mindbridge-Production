import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listSessionsForUser } from "@/lib/supabase/queries";

export const runtime = "nodejs";

/** GET /api/sessions — returns the authenticated user's sessions for the sidebar. */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await listSessionsForUser(user.id, 50);
    return NextResponse.json({ sessions });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to load sessions";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
