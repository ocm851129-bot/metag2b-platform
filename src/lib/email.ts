import nodemailer from "nodemailer";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

export async function sendMail(opts: { to: string; subject: string; html: string }): Promise<boolean> {
  const t = getTransporter();
  if (!t) {
    console.log(`[email] SMTP 미설정 - 발송 스킵: ${opts.to} / ${opts.subject}`);
    return false;
  }
  try {
    await t.sendMail({ from: process.env.SMTP_FROM || "noreply@metag2b.com", ...opts });
    return true;
  } catch (err) {
    console.error("[email] 발송 실패:", err);
    return false;
  }
}
