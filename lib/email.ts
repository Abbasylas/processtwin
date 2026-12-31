import { createTransport } from "nodemailer";

const host = process.env.SMTP_HOST || "127.0.0.1";
const port = Number(process.env.SMTP_PORT || 1025);
const user = process.env.SMTP_USER?.trim();
// Google shows app passwords in groups of four, but the spaces are not part of it.
const pass = process.env.SMTP_PASSWORD?.replace(/\s/g, "");

const transport = createTransport({
  host,
  port,
  secure: port === 465,
  // Never send a password over an unencrypted connection.
  requireTLS: !!user,
  auth: user ? { user, pass } : undefined,
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000,
});

/** Where messages land while no real mail service is set up. */
export const localInbox = ["127.0.0.1", "localhost"].includes(host)
  ? "http://localhost:" + (process.env.MAIL_UI_PORT || 8025)
  : undefined;

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) => "&#" + character.charCodeAt(0) + ";",
  );

export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  action: { label: string; url: string };
}) {
  const { to, subject, text, action } = message;
  await transport.sendMail({
    from: process.env.MAIL_FROM ?? "ProcessTwin <no-reply@processtwin.local>",
    to,
    subject,
    text: text + "\n\n" + action.label + ": " + action.url,
    html: `<div style="font:16px/1.5 sans-serif;max-width:480px;color:#1c1f1d">
<p>${escapeHtml(text)}</p>
<p><a href="${escapeHtml(action.url)}" style="color:#1f5c42">${escapeHtml(action.label)}</a></p>
<p style="font-size:13px;color:#5b625e;word-break:break-all">If the link does not open, copy this address into the browser on the computer running ProcessTwin:<br>${escapeHtml(action.url)}</p>
</div>`,
  });
}
