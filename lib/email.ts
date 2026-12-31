import { createTransport } from "nodemailer";

const transport = createTransport({
  host: process.env.SMTP_HOST ?? "127.0.0.1",
  port: Number(process.env.SMTP_PORT ?? 1025),
  secure: false,
});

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
</div>`,
  });
}
