import { NextResponse } from "next/server";

import { sendMail } from "@/lib/mail";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      to?: string;
      subject?: string;
      text?: string;
    };

    const { to, subject, text } = body;
    if (!to || !subject || !text) {
      return NextResponse.json(
        { error: "Body must include to, subject, and text." },
        { status: 400 }
      );
    }

    await sendMail({ to, subject, text });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
