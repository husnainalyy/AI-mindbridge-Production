import nodemailer from "nodemailer";

function requireSmtpEnv() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    throw new Error("Missing SMTP_USER or SMTP_PASS (use a Gmail App Password).");
  }
  return { user, pass };
}

export function createMailTransport() {
  requireSmtpEnv();
  const host = process.env.SMTP_HOST ?? "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT ?? 587);

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export type SendMailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export async function sendMail({ to, subject, text, html }: SendMailInput) {
  const { user } = requireSmtpEnv();
  const from = process.env.SMTP_FROM ?? user;
  const transport = createMailTransport();

  await transport.sendMail({
    from,
    to,
    subject,
    text,
    html,
  });
}
