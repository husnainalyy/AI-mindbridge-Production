import { sendMail } from "@/lib/mail";

/**
 * Crisis escalation email (Gmail SMTP). Uses `ALERT_EMAIL` from env.
 * Called from the chat API when a turn is flagged.
 */
export async function sendCrisisAlert(sessionId: string, userMessage: string) {
  const to = process.env.ALERT_EMAIL;
  if (!to) {
    console.warn("[MindBridge] ALERT_EMAIL not set; crisis email skipped.");
    return;
  }
  try {
    await sendMail({
      to,
      subject: `[MindBridge] Crisis flag — session ${sessionId}`,
      text: [
        `Session ID: ${sessionId}`,
        `Timestamp: ${new Date().toISOString()}`,
        "",
        "User message:",
        userMessage.slice(0, 8000),
      ].join("\n"),
    });
  } catch (err) {
    console.error("[MindBridge] sendCrisisAlert failed", err);
    throw err;
  }
}
