/**
 * Case Management System notification emails (Resend). Server-only.
 * Same graceful no-op behavior as email/send.ts when RESEND_API_KEY is unset.
 */
import { Resend } from "resend";
import { SITE, waLink } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/server";
import { inviteToken } from "@/lib/invite-token.server";

const FROM = process.env.FERGUSON_FROM_EMAIL || "Ferguson Law <noreply@fergusonlawja.com>";

export type SendResult =
  | { skipped: true }
  | { ok: true; id?: string }
  | { ok: false; error: string };

function shell(lead: string, body: string, ctaLabel: string, ctaHref: string, subtitle: string): string {
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f4f1ec;font-family:Georgia,'Times New Roman',serif;color:#1c1c1c;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ec;padding:40px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e7e1d6;">
<tr><td style="background:#10211c;padding:34px 40px;">
  <div style="font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#c9a86a;">Ferguson Law</div>
  <div style="font-size:13px;color:#9fb3ab;margin-top:6px;">${subtitle}</div>
</td></tr>
<tr><td style="padding:40px 40px 8px;">
  <p style="font-size:22px;line-height:1.35;margin:0 0 18px;color:#10211c;">${lead}</p>
  <div style="font-size:15.5px;line-height:1.75;margin:0 0 26px;color:#3a3a3a;">${body}</div>
</td></tr>
<tr><td style="padding:0 40px 8px;" align="center">
  <a href="${ctaHref}" style="display:inline-block;background:#c9a86a;color:#10211c;text-decoration:none;font-size:14px;font-weight:bold;padding:13px 28px;border-radius:9px;">${ctaLabel}</a>
</td></tr>
<tr><td style="padding:30px 40px 40px;">
  <hr style="border:none;border-top:1px solid #ece6da;margin:0 0 18px;"/>
  <p style="font-size:13px;color:#9a9a9a;margin:0;">
    Ferguson Law &#183; ${SITE.whatsappDisplay} &#183; 
    <a href="mailto:${SITE.email}" style="color:#9a8f7a;">${SITE.email}</a>
  </p>
</td></tr>
</table></td></tr></table></body></html>`;
}

async function send(to: string, subject: string, html: string, context?: string): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return { skipped: true };
  try {
    const resend = new Resend(key);
    const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&middot;/g, "·").replace(/&#183;/g, "·").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&mdash;/g, "—").replace(/&ndash;/g, "-").replace(/\s+/g, " ").trim(); const { data, error } = await resend.emails.send({ from: FROM, to, subject, html, text });
    if (error) return { ok: false, error: error.message || String(error) };
    // Log to fl_email_log so admin Email tab shows all sent emails. Awaited —
    // fire-and-forget here can get cut off by the platform right after the
    // caller's response is returned, silently dropping the log row.
    const bodyFull = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&middot;/g, "·").replace(/&#183;/g, "·").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&mdash;/g, "—").replace(/&ndash;/g, "-").replace(/\s+/g, " ").trim();
    const admin = createAdminClient();
    await admin.from("fl_email_log").insert({
      to_email: to, subject, body_preview: bodyFull.slice(0, 300), body_full: bodyFull,
      resend_id: data?.id ?? null, context: context ?? "cms",
    }).then(() => null, () => null);
    return { ok: true, id: data?.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

const PORTAL_URL = "https://fergusonlawja.com/directory/client";
const SETTINGS_URL = "https://fergusonlawja.com/directory/settings";
const SIGNUP_URL = "https://fergusonlawja.com/directory/client-login";

export function sendClientPortalInvite(to: string, clientName: string, matterTitle?: string) {
  const firstName = clientName.split(" ")[0];
  const matterLine = matterTitle
    ? `<p>Matter: <strong>${escapeHtml(matterTitle)}</strong></p>`
    : "";
  const signupUrl = `${SIGNUP_URL}?email=${encodeURIComponent(to)}&mode=signup&t=${inviteToken(to)}`;
  return send(
    to,
    "Your Ferguson Law client portal is ready",
    shell(
      `Hi ${escapeHtml(firstName)}, your matter is ready to view.`,
      `${matterLine}Ferguson Law has opened a matter on your behalf. Create your free account to access your portal — you can track progress, send messages, and upload documents securely.
      Once logged in, please complete the Client Intake Form (CIF) so your matter can proceed.`,
      "Create my account",
      signupUrl,
      "Client Portal",
    ),
  );
}

export function sendWelcomeToClient(to: string, clientName: string) {
  return send(
    to,
    "Welcome to Ferguson Law — your client portal is ready",
    shell(
      `Welcome, ${escapeHtml(clientName.split(" ")[0])}.`,
      `Your Ferguson Law client account is set up and ready. Once we open your matter you'll be able to track every step, send messages and upload documents — all from your secure portal. We'll be in touch shortly.`,
      "Go to my portal",
      PORTAL_URL,
      "Welcome",
    ),
  );
}

export function sendClientSignedUpToStaff(clientName: string, clientEmail: string) {
  return send(
    process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com",
    `New client account — ${clientName}`,
    shell(
      `${escapeHtml(clientName)} just created their portal account.`,
      `${escapeHtml(clientName)} (${escapeHtml(clientEmail)}) has signed up and can now access their client portal. Their matter has been linked automatically. Review them in the admin.`,
      "View in admin",
      "https://fergusonlawja.com/admin",
      "New Account",
    ),
  );
}

export function sendKycSubmittedToStaff(clientName: string, clientEmail: string) {
  return send(
    process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com",
    `KYC submitted — ${clientName}`,
    shell(
      "A client just submitted their Client Intake Form (CIF).",
      `${escapeHtml(clientName)} (${escapeHtml(clientEmail)}) has submitted their Client Intake Form (CIF). Review it in the admin CMS.`,
      "Review CIF",
      "https://fergusonlawja.com/admin",
      "Client Intake Form (CIF) Received",
    ),
  );
}

export function sendMilestoneUpdate(to: string, matterTitle: string, milestoneName: string) {
  return send(
    to,
    `Update on your matter — ${matterTitle}`,
    shell(
      "A step just moved forward.",
      `<strong>${escapeHtml(milestoneName)}</strong> has been completed on your matter, <em>${escapeHtml(matterTitle)}</em>. Log in to your client portal any time to see the full timeline.`,
      "View my matter",
      PORTAL_URL,
      "Case Update",
    ),
  );
}

export function sendNewMessageToClient(to: string, matterTitle: string) {
  return send(
    to,
    `New message from Ferguson Law — ${matterTitle}`,
    shell(
      "You have a new message.",
      `Ferguson Law sent you an update on <em>${escapeHtml(matterTitle)}</em>. Reply directly in your client portal.`,
      "Read message",
      PORTAL_URL,
      "New Message",
    ),
  );
}

export function sendNewMessageToStaff(matterTitle: string, clientName: string) {
  return send(
    SITE.email,
    `New client message — ${matterTitle}`,
    shell(
      "A client just messaged in.",
      `${escapeHtml(clientName)} sent a new message on <em>${escapeHtml(matterTitle)}</em>. Open the Case Management tab to reply.`,
      "Open admin",
      "https://fergusonlawja.com/admin",
      "New Message",
    ),
    `cms-message:${clientName}`,
  );
}

export function sendFileUploadedToStaff(matterTitle: string, clientName: string, fileName: string) {
  return send(
    SITE.email,
    `Client uploaded a file — ${matterTitle}`,
    shell(
      "A new file just came in.",
      `${escapeHtml(clientName)} uploaded <strong>${escapeHtml(fileName)}</strong> to <em>${escapeHtml(matterTitle)}</em>.`,
      "Open admin",
      "https://fergusonlawja.com/admin",
      "Document Received",
    ),
    `cms-file:${clientName}`,
  );
}

export function sendPaymentConfirmedInternal(matterTitle: string, amountJmd: number, kind: string) {
  return send(
    SITE.email,
    `Payment confirmed — issue receipt for ${matterTitle}`,
    shell(
      "A payment was just confirmed.",
      `A <strong>${escapeHtml(kind)}</strong> payment of <strong>JMD ${amountJmd.toLocaleString()}</strong> was confirmed on <em>${escapeHtml(matterTitle)}</em>. Issue the formal receipt from the Payments panel when ready.`,
      "Issue receipt",
      "https://fergusonlawja.com/admin",
      "Payment Confirmed",
    ),
  );
}

export function sendReceiptToClient(to: string, matterTitle: string, receiptNumber: string, amountJmd: number, clientName?: string | null) {
  const greeting = clientName ? clientName.split(" ")[0] : null;
  const wa = waLink(`Hi Ferguson Law — following up on receipt ${receiptNumber} for ${matterTitle}.`);
  return send(
    to,
    `Receipt ${receiptNumber} — ${matterTitle}`,
    shell(
      greeting ? `${greeting}, your receipt is ready.` : "Your receipt is ready.",
      `We've confirmed your payment of <strong>JMD ${amountJmd.toLocaleString()}</strong> on <em>${escapeHtml(matterTitle)}</em>. Receipt number <strong>${escapeHtml(receiptNumber)}</strong> is on file. Reach us on WhatsApp if you'd like a PDF copy sent separately.`,
      "Message us on WhatsApp",
      wa,
      "Payment Receipt",
    ),
  );
}

export interface DigestStatusChange { milestoneName: string; phaseName: string; newStatus: string; changedAt: string; }
export interface DigestAlert { milestoneName: string; daysRemaining: number; }

export function sendWeeklyClientDigest(
  to: string,
  matterTitle: string,
  data: {
    recentChanges: DigestStatusChange[];
    pending: string[];
    awaitingClient: string[];
    nextStep: string | null;
    alerts: DigestAlert[];
    clientName?: string;
  },
) {
  const firstName = data.clientName ? data.clientName.split(" ")[0] : null;
  const statusLabel = (s: string) => s.replace(/_/g, " ");

  const alertsHtml = data.alerts.length ? `
    <div style="margin:0 0 22px;padding:14px 16px;border-radius:10px;background:#fbeaea;border:1px solid #eecaca;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;color:#7a2020;margin-bottom:8px;">Alerts</div>
      ${data.alerts.map(a => `<div style="font-size:14px;color:#7a2020;margin-bottom:4px;"><strong>Note:</strong> <strong>${escapeHtml(a.milestoneName)}</strong> — ${a.daysRemaining} day${a.daysRemaining === 1 ? "" : "s"} remaining</div>`).join("")}
    </div>` : "";

  const changesHtml = data.recentChanges.length ? `
    <div style="margin:0 0 20px;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;color:#9a8f7a;margin-bottom:8px;">Recent progress</div>
      ${data.recentChanges.map(c => `<div style="font-size:14px;color:#3a3a3a;margin-bottom:5px;">&ndash; <strong>${escapeHtml(c.milestoneName)}</strong> &mdash; ${escapeHtml(statusLabel(c.newStatus))}</div>`).join("")}
    </div>` : "";

  const awaitingHtml = data.awaitingClient.length ? `
    <div style="margin:0 0 20px;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;color:#9a8f7a;margin-bottom:8px;">Action needed from you</div>
      ${data.awaitingClient.map(m => `<div style="font-size:14px;color:#3a3a3a;margin-bottom:5px;">• ${escapeHtml(m)}</div>`).join("")}
    </div>` : "";

  const pendingHtml = data.pending.length ? `
    <div style="margin:0 0 20px;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;color:#9a8f7a;margin-bottom:8px;">Pending steps</div>
      ${data.pending.slice(0, 6).map(m => `<div style="font-size:14px;color:#3a3a3a;margin-bottom:5px;">• ${escapeHtml(m)}</div>`).join("")}
    </div>` : "";

  const forecastHtml = data.nextStep ? `
    <div style="margin:0 0 6px;padding:14px 16px;border-radius:10px;background:#f8f6f1;border:1px solid #ece6da;">
      <div style="font-size:12px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;color:#9a8f7a;margin-bottom:6px;">Next up</div>
      <div style="font-size:14px;color:#3a3a3a;">${escapeHtml(data.nextStep)}</div>
    </div>` : "";

  const greeting = firstName
    ? `Hi ${escapeHtml(firstName)}, here is your weekly update on ${escapeHtml(matterTitle)}.`
    : `Here is your weekly update on ${escapeHtml(matterTitle)}.`;

  const manageLink = `<p style="font-size:12px;color:#9a9a9a;text-align:center;margin:18px 0 0;"><a href="${SETTINGS_URL}" style="color:#9a8f7a;">Manage email preferences</a></p>`;

  return send(
    to,
    `Your weekly update on ${matterTitle}`,
    shell(
      greeting,
      `${alertsHtml}${changesHtml}${awaitingHtml}${pendingHtml}${forecastHtml}${manageLink}`,
      "View my matter",
      PORTAL_URL,
      "Weekly Update",
    ),
  );
}

export function sendTestCompletionSummary(to: string, matterTitle: string, completedSteps: string[]) {
  const listHtml = completedSteps
    .map(s => `<div style="font-size:14px;color:#3a3a3a;padding:5px 0;border-bottom:1px solid #f0ede6;">${escapeHtml(s)}</div>`)
    .join("");
  return send(
    to,
    `Portal test complete — ${matterTitle}`,
    shell(
      "Your portal test run is done.",
      `All ${completedSteps.length} milestones were advanced on <em>${escapeHtml(matterTitle)}</em>. Here is the full list of steps completed:<br/><br/>${listHtml}<br/>Log into the portal to confirm the final state, then submit your feedback.`,
      "Submit feedback",
      "https://fergusonlawja.com/testing",
      "Portal Test",
    ),
  );
}

export function sendMilestoneToCC(to: string, ccName: string, matterTitle: string, milestoneName: string) {
  return send(
    to,
    `Update on ${matterTitle} — Ferguson Law`,
    shell(
      `Hi ${escapeHtml(ccName.split(" ")[0])}, a step just moved forward.`,
      `You are receiving this because a Ferguson Law client has added you as a notification contact on their matter, <em>${escapeHtml(matterTitle)}</em>.<br/><br/><strong>${escapeHtml(milestoneName)}</strong> has been completed. The client will receive a full update in their portal.`,
      "Visit fergusonlawja.com",
      "https://fergusonlawja.com",
      "Matter Update",
    ),
  );
}

export function sendDataDeletionConfirmed(
  to: string,
  clientName: string,
  requestedBy: "client" | "admin" | "firm_decision",
  customBody?: string,
) {
  const firstName = clientName.split(" ")[0] || "there";
  let bodyText: string;
  if (customBody) {
    bodyText = escapeHtml(customBody);
  } else if (requestedBy === "firm_decision") {
    bodyText =
      `Your account has been closed and your login, messages, appointment history and correspondence log have been permanently removed. Records that Jamaican anti-money-laundering law requires us to keep (identity and KYC information, matter and payment records and related documents) are held securely for seven years and are used for no other purpose. The removal cannot be undone.<br/><br/>This was carried out in accordance with the Jamaica Data Protection Act. If you believe this was done in error, please contact us immediately at the details below.`;
  } else {
    const originLine =
      requestedBy === "client"
        ? "Following your request, we have"
        : "Following your request to our team, we have";
    bodyText = `${originLine} closed your account and permanently removed your login, messages, appointment history and correspondence log. Records that Jamaican anti-money-laundering law requires us to keep (identity and KYC information, matter and payment records and related documents) are held securely for seven years and are used for no other purpose. The removal cannot be undone.<br/><br/>This deletion was carried out in accordance with the Jamaica Data Protection Act. If you did not request this, or believe this was done in error, please contact us immediately at the details below.`;
  }
  return send(
    to,
    "Confirmation — your Ferguson Law data has been deleted",
    shell(
      `Hi ${escapeHtml(firstName)}, your data has been deleted.`,
      bodyText,
      "Visit fergusonlawja.com",
      "https://fergusonlawja.com",
      "Data & Privacy",
    ),
    "data-deletion",
  );
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
