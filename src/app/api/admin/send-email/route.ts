import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { ARCHIVE_COPY, parseRecipients } from "@/lib/email/archive-copy";
import { withFergusonSignature } from "@/lib/email/signature";

const RESEND_KEY = process.env.RESEND_API_KEY;
const FROM = process.env.FERGUSON_FROM_EMAIL || "Ferguson Law <contact@fergusonlawja.com>";
const SIG_MARKER = "Owen K. Ferguson, JP";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char] ?? char);
}

function linkifyAndEscape(text: string): string {
  const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
  const linkified = text.split(urlRegex).map((part, i) => {
    if (i % 2 === 1) {
      const escaped = escapeHtml(part);
      return `<a href="${escaped}" style="color:#8a6a22;word-break:break-all;" target="_blank" rel="noopener noreferrer">${escaped}</a>`;
    }
    return escapeHtml(part);
  }).join('');

  return linkified.replace(
    "would be welcome.",
    "<em>would be welcome.</em>",
  );
}

function buildHtml(body: string): string {
  const sigIdx = body.indexOf(SIG_MARKER);
  const bodyBeforeSignature = sigIdx !== -1 ? body.slice(0, sigIdx) : body;
  const signOff = sigIdx !== -1
    ? bodyBeforeSignature.match(/(?:^|\n)(Warm regards,?)\s*$/i)?.[1]
    : undefined;
  const mainBody = sigIdx !== -1
    ? bodyBeforeSignature.replace(/\n*Warm regards,?\s*$/i, "").trim()
    : body;
  const sigBlock = sigIdx !== -1 ? body.slice(sigIdx).trim() : "";

  const paragraphs = mainBody.split(/\n{2,}/).map((paragraph) =>
    paragraph.trim()
      ? `<p style="font-size:15px;line-height:1.75;margin:0 0 16px;color:#1c1c1c;">${linkifyAndEscape(paragraph).replace(/\n/g, "<br/>")}</p>`
      : "",
  ).join("");

  let sigHtml = "";
  if (sigBlock) {
    sigHtml = `
<div style="margin-top:8px;">
  ${signOff ? `<p style="font-size:14px;color:#4a4a4a;margin:0 0 2px;font-family:Georgia,serif;">${escapeHtml(signOff)}</p>` : ""}
  <p style="font-size:13px;color:#10211c;margin:0 0 2px;font-family:Georgia,serif;font-weight:600;">Owen <em>K.</em> Ferguson, <em>JP</em></p>
  <p style="font-size:12px;color:#6a6a6a;margin:0;font-family:Georgia,serif;"><em>Attorney-at-Law</em><br/>Ferguson Law<br/><a href="tel:+18763200235" style="color:#8a6a22;text-decoration:none;">(876) 320-0235</a> - <a href="mailto:contact@fergusonlawja.com" style="color:#8a6a22;text-decoration:none;">contact@fergusonlawja.com</a></p>
</div>`;
  }

  return `<!doctype html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Allura&display=swap" rel="stylesheet">
</head><body style="margin:0;background:#f4f1ec;font-family:Georgia,'Times New Roman',serif;color:#1c1c1c;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:40px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e7e1d6;">
<tr><td style="background:#10211c;padding:30px 36px;">
  <div style="font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#c9a86a;">Ferguson Law</div>
  <div style="font-size:12px;color:#9fb3ab;margin-top:5px;">Your trusted legal partner</div>
</td></tr>
<tr><td style="padding:36px 36px 12px;">
  ${paragraphs}
</td></tr>
<tr><td style="padding:12px 36px 20px;">
  <hr style="border:none;border-top:1px solid #ece6da;margin:0 0 18px;"/>
  ${sigHtml}
</td></tr>
<tr><td style="padding:8px 36px 36px;">
  <p style="font-size:13px;color:#666;margin:0;">
    Ferguson Law &nbsp;&#183;&nbsp; Jamaica<br/>
    <a href="tel:+18763200235" style="color:#9a8f7a;">(876) 320-0235</a> &nbsp;&#183;&nbsp;
    <a href="mailto:contact@fergusonlawja.com" style="color:#9a8f7a;">contact@fergusonlawja.com</a>
  </p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    let token: string, to: string, subject: string, body: string, replyTo: string | undefined, replyToId: string | undefined, cc: string | undefined, bcc: string | undefined;
    const attachments: { filename: string; path: string }[] = [];

    const admin = createAdminClient();

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      token = (form.get("token") as string) ?? "";
      to = (form.get("to") as string) ?? "";
      subject = (form.get("subject") as string) ?? "";
      body = (form.get("body") as string) ?? "";
      replyTo = (form.get("replyTo") as string) || undefined;
      replyToId = (form.get("replyToId") as string) || undefined;
      cc = (form.get("cc") as string) || undefined;
      bcc = (form.get("bcc") as string) || undefined;

      const files = form.getAll("files").filter((f): f is File => f instanceof File);
      for (const file of files) {
        const safeName = file.name.replace(/[^\w.\- ]/g, "_");
        const path = `staff-email/${Date.now()}-${safeName}`;
        const { error: upErr } = await admin.storage.from("fl-matter-files").upload(path, file, { contentType: file.type });
        if (upErr) return NextResponse.json({ error: `Attachment upload failed: ${upErr.message}` }, { status: 502 });
        const { data: { publicUrl } } = admin.storage.from("fl-matter-files").getPublicUrl(path);
        attachments.push({ filename: file.name, path: publicUrl });
      }
    } else {
      const json = (await req.json()) as { token: string; to: string; subject: string; body: string; replyTo?: string; replyToId?: string; cc?: string; bcc?: string };
      ({ token, to, subject, body, replyTo, replyToId, cc, bcc } = json);
    }

    if (!token || !to || !subject || !body) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: isAdmin, error: authErr } = await supabase.rpc("fl_is_admin", { p_token: token });
    if (authErr || !isAdmin) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }

    if (!RESEND_KEY) {
      return NextResponse.json({ error: "Email service not configured." }, { status: 503 });
    }

    const ccList = parseRecipients(cc);
    const bccList = parseRecipients(bcc);
    if (!ccList || !bccList) {
      return NextResponse.json({ error: "Check the CC and BCC addresses." }, { status: 400 });
    }

    const bodyForEmail = withFergusonSignature(body);
    const html = buildHtml(bodyForEmail);
    const payload: Record<string, unknown> = { from: FROM, to: [to], subject, html };
    payload.text = bodyForEmail;
    if (ccList.length > 0) payload.cc = ccList;
    payload.bcc = [...new Set([...bccList, ARCHIVE_COPY])];
    if (replyTo) payload.reply_to = replyTo;
    if (attachments.length > 0) payload.attachments = attachments;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return NextResponse.json({ error: `Send failed: ${txt.slice(0, 200)}` }, { status: 502 });
    }

    const resJson = (await res.json().catch(() => ({}))) as { id?: string };

    const bodyFull = attachments.length > 0
      ? `${bodyForEmail}\n\nAttachments: ${attachments.map(a => a.filename).join(", ")}`
      : bodyForEmail;

    const { error: logErr } = await admin.from("fl_email_log").insert({
      to_email: to,
      cc: ccList.join(", ") || null,
      bcc: bccList.join(", ") || null,
      subject,
      body_preview: bodyFull.slice(0, 300),
      body_full: bodyFull,
      resend_id: resJson.id ?? null,
      context: (req.headers.get("x-email-context") as string | null) ?? "compose",
      from_mailbox: (req.headers.get("x-from-mailbox") as string | null) ?? "contact",
    });
    if (logErr) console.error("[send-email] fl_email_log insert failed:", logErr.message, logErr.code);

    if (replyToId) {
      const { error: repliedErr } = await admin.from("fl_inbound_emails").update({ replied: true }).eq("id", replyToId);
      if (repliedErr) console.error("[send-email] Could not mark source email as replied:", repliedErr.message);
    }

    return NextResponse.json({ ok: true, id: resJson.id });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Unknown error" }, { status: 500 });
  }
}