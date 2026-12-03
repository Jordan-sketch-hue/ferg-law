/**
 * GET /api/cron/reminders — automatic appointment reminders + attention alerts.
 *
 * Run on a schedule (Vercel Cron, every 15 min — see vercel.json). Each run:
 *  1. Finds confirmed bookings entering the 24h/2h/1h/15m windows, emails a
 *     branded reminder, marks each so it fires exactly once, and logs every
 *     attempt (sent/failed/skipped) to fl_appointment_reminder_log for the
 *     admin-facing reminder-history panel.
 *  2. Pushes an admin alert for any confirmed appointment whose end time has
 *     passed without being marked completed/no-show ("attendance confirmation
 *     required") — once per appointment, via the same log table as a guard.
 *  3. Pushes a once-daily "good morning" digest around 7am Jamaica time.
 *
 * Auth: when CRON_SECRET is set, Vercel sends `Authorization: Bearer <secret>`;
 * we reject anything else so the endpoint can't be triggered by the public.
 */
import { NextRequest } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { createAdminClient } from "@/lib/supabase/server";
import { sendBookingReminder, sendAdminDigest, sendAdminAttendanceAlert } from "@/lib/email/send";
import { fullWhenLabel } from "@/lib/booking/format";
import { TZ } from "@/lib/booking/availability";
import { notifyOwenBusinessWA } from "@/lib/wa-notify";
import { sendWhatsAppText } from "@/lib/whatsapp.server";
import { pushToAdmins } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DueRow = {
  ref: string;
  name: string | null;
  email: string | null;
  service: string | null;
  starts_at: string | null;
  meta?: { meeting_url?: string | null } | null;
};

type ApptRow = {
  id: string;
  ref: string;
  name: string | null;
  service: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string | null;
};

// Owen: 2-hour and 15-minute reminders only
const REMINDER_KINDS = ["2h", "15m"] as const;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ ok: false, error: "cron not configured" }, { status: 401 });
  }
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const token = process.env.FL_ADMIN_TOKEN || "";
  const supabase = createAdminClient();
  const result: Record<string, number> = { "2h": 0, "15m": 0 };

  // 1. Client reminders (all tiers), each attempt logged for the audit panel.
  for (const kind of REMINDER_KINDS) {
    const { data, error } = await supabase.rpc("fl_due_reminders", {
      p_token: token,
      p_kind: kind,
    });
    if (error || !Array.isArray(data)) continue;

    for (const row of data as DueRow[]) {
      if (!row.email || !row.starts_at) continue;

      // Need the appointment id (fl_due_reminders only returns ref) for the log FK.
      const { data: apptRows } = await supabase
        .from("appointments")
        .select("id, meta")
        .eq("ref", row.ref)
        .limit(1);
      const appointmentId = apptRows?.[0]?.id as string | undefined;
      const meetingUrl = (apptRows?.[0]?.meta as { meeting_url?: string } | null)?.meeting_url ?? undefined;

      const adminEmail = process.env.FERGUSON_ADMIN_EMAIL || process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com";
      const send = await sendBookingReminder({
        to: row.email,
        name: row.name || "",
        service: row.service || "Consultation",
        whenLabel: fullWhenLabel(row.starts_at),
        ref: row.ref,
        kind,
        adminBcc: adminEmail,
        meetingUrl,
      });

      if (appointmentId) {
        const logStatus = "skipped" in send ? "skipped" : send.ok ? "sent" : "failed";
        await supabase.rpc("fl_admin_log_reminder", {
          p_token: token,
          p_appointment_id: appointmentId,
          p_appointment_ref: row.ref,
          p_reminder_type: kind,
          p_channel: "email",
          p_destination: row.email,
          p_status: logStatus,
          p_for_starts_at: row.starts_at,
          p_provider_message_id: "ok" in send && send.ok ? send.id ?? null : null,
          p_error_message: "ok" in send && !send.ok ? send.error : null,
        });
      }

      // Mark only when we actually attempted a send (ok or hard error). When
      // Resend isn't configured the send is "skipped" — leave it unmarked so it
      // can still fire once email is turned on (and it's still in-window).
      if (!("skipped" in send)) {
        await supabase.rpc("fl_mark_reminded", {
          p_token: token,
          p_ref: row.ref,
          p_kind: kind,
        });
        result[kind] += 1;

        // Push admin notification + WhatsApp alert for every reminder that fires
        const kindLabel: Record<string, string> = { "24h": "tomorrow", "2h": "in 2 hours", "1h": "in 1 hour", "30m": "in 30 min", "15m": "in 15 min" };
        await pushToAdmins(
          `Reminder sent — ${row.name || "Client"}`,
          `${row.service || "Consultation"} ${kindLabel[kind] ?? kind} · ${fullWhenLabel(row.starts_at)}`,
          "/admin?tab=bookings",
        );
        // Fetch phone so Owen can call client
        const { data: owenPhoneRow } = await supabase
          .from("appointments")
          .select("phone")
          .eq("ref", row.ref)
          .maybeSingle();
        const owenClientPhone = (owenPhoneRow?.phone as string | null) ?? null;
        const waLines = [
          `REMINDER SENT - ${row.name || "Client"}`,
          `${row.service || "Consultation"} · ${kindLabel[kind] ?? kind}`,
          fullWhenLabel(row.starts_at),
          owenClientPhone ? `Phone: ${owenClientPhone}` : "Phone: not provided",
        ];
        void notifyOwenBusinessWA(waLines.join("
"));appointment reminders + attention alerts.
 *
 * Run on a schedule (Vercel Cron, every 15 min — see vercel.json). Each run:
 *  1. Finds confirmed bookings entering the 24h/2h/1h/15m windows, emails a
 *     branded reminder, marks each so it fires exactly once, and logs every
 *     attempt (sent/failed/skipped) to fl_appointment_reminder_log for the
 *     admin-facing reminder-history panel.
 *  2. Pushes an admin alert for any confirmed appointment whose end time has
 *     passed without being marked completed/no-show ("attendance confirmation
 *     required") — once per appointment, via the same log table as a guard.
 *  3. Pushes a once-daily "good morning" digest around 7am Jamaica time.
 *
 * Auth: when CRON_SECRET is set, Vercel sends `Authorization: Bearer <secret>`;
 * we reject anything else so the endpoint can't be triggered by the public.
 */
import { NextRequest } from "next/server";
import { formatInTimeZone } from "date-fns-tz";
import { createAdminClient } from "@/lib/supabase/server";
import { sendBookingReminder, sendAdminDigest, sendAdminAttendanceAlert } from "@/lib/email/send";
import { fullWhenLabel } from "@/lib/booking/format";
import { TZ } from "@/lib/booking/availability";
import { notifyOwenBusinessWA } from "@/lib/wa-notify";
import { sendWhatsAppText } from "@/lib/whatsapp.server";
import { pushToAdmins } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type DueRow = {
  ref: string;
  name: string | null;
  email: string | null;
  service: string | null;
  starts_at: string | null;
  meta?: { meeting_url?: string | null } | null;
};

type ApptRow = {
  id: string;
  ref: string;
  name: string | null;
  service: string | null;
  starts_at: string;
  ends_at: string | null;
  status: string | null;
};

// Owen: 2-hour and 15-minute reminders only
const REMINDER_KINDS = ["2h", "15m"] as const;

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json({ ok: false, error: "cron not configured" }, { status: 401 });
  }
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const token = process.env.FL_ADMIN_TOKEN || "";
  const supabase = createAdminClient();
  const result: Record<string, number> = { "2h": 0, "15m": 0 };

  // 1. Client reminders (all tiers), each attempt logged for the audit panel.
  for (const kind of REMINDER_KINDS) {
    const { data, error } = await supabase.rpc("fl_due_reminders", {
      p_token: token,
      p_kind: kind,
    });
    if (error || !Array.isArray(data)) continue;

    for (const row of data as DueRow[]) {
      if (!row.email || !row.starts_at) continue;

      // Need the appointment id (fl_due_reminders only returns ref) for the log FK.
      const { data: apptRows } = await supabase
        .from("appointments")
        .select("id, meta")
        .eq("ref", row.ref)
        .limit(1);
      const appointmentId = apptRows?.[0]?.id as string | undefined;
      const meetingUrl = (apptRows?.[0]?.meta as { meeting_url?: string } | null)?.meeting_url ?? undefined;

      const adminEmail = process.env.FERGUSON_ADMIN_EMAIL || process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com";
      const send = await sendBookingReminder({
        to: row.email,
        name: row.name || "",
        service: row.service || "Consultation",
        whenLabel: fullWhenLabel(row.starts_at),
        ref: row.ref,
        kind,
        adminBcc: adminEmail,
        meetingUrl,
      });

      if (appointmentId) {
        const logStatus = "skipped" in send ? "skipped" : send.ok ? "sent" : "failed";
        await supabase.rpc("fl_admin_log_reminder", {
          p_token: token,
          p_appointment_id: appointmentId,
          p_appointment_ref: row.ref,
          p_reminder_type: kind,
          p_channel: "email",
          p_destination: row.email,
          p_status: logStatus,
          p_for_starts_at: row.starts_at,
          p_provider_message_id: "ok" in send && send.ok ? send.id ?? null : null,
          p_error_message: "ok" in send && !send.ok ? send.error : null,
        });
      }

      // Mark only when we actually attempted a send (ok or hard error). When
      // Resend isn't configured the send is "skipped" — leave it unmarked so it
      // can still fire once email is turned on (and it's still in-window).
      if (!("skipped" in send)) {
        await supabase.rpc("fl_mark_reminded", {
          p_token: token,
          p_ref: row.ref,
          p_kind: kind,
        });
        result[kind] += 1;

        // Push admin notification + WhatsApp alert for every reminder that fires
        const kindLabel: Record<string, string> = { "24h": "tomorrow", "2h": "in 2 hours", "1h": "in 1 hour", "30m": "in 30 min", "15m": "in 15 min" };
        await pushToAdmins(
          `Reminder sent — ${row.name || "Client"}`,
          `${row.service || "Consultation"} ${kindLabel[kind] ?? kind} · ${fullWhenLabel(row.starts_at)}`,
          "/admin?tab=bookings",
        );
        const waLines = [
          `REMINDER SENT - ${row.name || "Client"}`,
          `${row.service || "Consultation"} · ${kindLabel[kind] ?? kind}`,
          fullWhenLabel(row.starts_at),
        ];
        void notifyOwenBusinessWA(waLines.join("\n"));

        // WA reminder to client -- phone lives on appointments, not fl_clients
        if (row.email) {
          const { data: apptPhoneRow } = await supabase
            .from("appointments")
            .select("phone")
            .eq("ref", row.ref)
            .maybeSingle();
          const clientPhone = (apptPhoneRow?.phone as string | null) ?? null;
          if (clientPhone) {
            const videoLine = meetingUrl ? `\n\nZoom: ${meetingUrl}` : `\n\nOwen will call you on WhatsApp at your appointment time. Please ensure WhatsApp is open.`;
            const waReminder = `*Ferguson Law* — Appointment Reminder\n\nHi ${row.name || "there"}, your *${row.service || "consultation"}* is ${kindLabel[kind] ?? kind}.\n\n${fullWhenLabel(row.starts_at ?? "")}${videoLine}\n\n-----------------\n_On behalf of Ferguson Law Firm_\n_(876) 320-0235 | WhatsApp_\n_Powered by J Supreme Tech_`;
            const waSend = await sendWhatsAppText(clientPhone, waReminder);
            if (appointmentId) {
              const waStatus = "skipped" in waSend ? "skipped" : waSend.ok ? "sent" : "failed";
              await supabase.rpc("fl_admin_log_reminder", {
                p_token: token,
                p_appointment_id: appointmentId,
                p_appointment_ref: row.ref,
                p_reminder_type: kind,
                p_channel: "whatsapp",
                p_destination: clientPhone,
                p_status: waStatus,
                p_for_starts_at: row.starts_at,
                p_provider_message_id: null,
                p_error_message: "ok" in waSend && !waSend.ok ? waSend.error : null,
              });
            }
          }
        }
      }
    }
  }

  // 2. Attendance-confirmation alerts — confirmed appointments whose end time
  // has passed with no completed/no-show outcome. Bounded to the last 24h so a
  // long-neglected old booking doesn't re-alert forever.
  const nowIso = new Date().toISOString();
  const dayAgoIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data: overdue } = await supabase
    .from("appointments")
    .select("id, ref, name, service, starts_at, ends_at, status")
    .eq("status", "confirmed")
    .lt("ends_at", nowIso)
    .gt("ends_at", dayAgoIso);

  let attendanceAlerts = 0;
  for (const a of (overdue ?? []) as ApptRow[]) {
    // Check existence BEFORE writing — the upsert always "succeeds" (that's
    // the point of ON CONFLICT), so its return value can't tell first-write
    // from re-log. An explicit pre-check is what actually gates the push.
    const { data: alreadyLogged } = await supabase.rpc("fl_admin_reminder_log_exists", {
      p_token: token,
      p_appointment_id: a.id,
      p_reminder_type: "attendance_check",
      p_channel: "push",
      p_for_starts_at: a.starts_at,
    });
    // Treat null (RPC error) as already-logged to prevent spam on failures.
    if (alreadyLogged !== false) continue;

    await supabase.rpc("fl_admin_log_reminder", {
      p_token: token,
      p_appointment_id: a.id,
      p_appointment_ref: a.ref,
      p_reminder_type: "attendance_check",
      p_channel: "push",
      p_destination: "admin",
      p_status: "sent",
      p_for_starts_at: a.starts_at,
    });
    attendanceAlerts += 1;
    const timeLabel = formatInTimeZone(new Date(a.starts_at), TZ, "h:mm a");
    await pushToAdmins(
      "Attendance confirmation required",
      `${a.name || "A client"} · ${a.service || "Consultation"} at ${timeLabel} — mark completed or no-show.`,
    );
    const adminEmail = process.env.FERGUSON_ADMIN_EMAIL || process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com";
    if (adminEmail) {
      await sendAdminAttendanceAlert({
        to: adminEmail,
        clientName: a.name || "A client",
        service: a.service || "Consultation",
        timeLabel,
        ref: a.ref,
      });
    }
    const { data: attPhoneRow } = await supabase
      .from("appointments")
      .select("phone")
      .eq("id", a.id)
      .maybeSingle();
    const attPhone = (attPhoneRow?.phone as string | null) ?? null;
    void notifyOwenBusinessWA(
      `ACTION REQUIRED
Name: ${a.name || "A client"}
Service: ${a.service || "Consultation"}
Time: ${timeLabel}
${attPhone ? `Phone: ${attPhone}` : "Phone: not provided"}
Mark outcome: fergusonlawja.com/admin`
    );
  }

  // 3. Once-daily morning digest. Window is a full hour (7:00-7:59 Jamaica) so
  // one missed/delayed cron tick doesn't skip the whole day's digest — the
  // fl_daily_digest_log unique constraint still guarantees exactly one send.
  const jaHour = Number(formatInTimeZone(new Date(), TZ, "H"));
  let digestSent = false;
  if (jaHour === 7) {
    const todayKey = formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
    const { error: digestErr } = await supabase
      .from("fl_daily_digest_log")
      .insert({ digest_date: todayKey });
    if (!digestErr) {
      // Insert succeeded — first time today, unique constraint would have
      // rejected a duplicate. Safe to send exactly once.
      const dayStart = new Date(`${todayKey}T00:00:00-05:00`).toISOString();
      const dayEnd = new Date(`${todayKey}T23:59:59-05:00`).toISOString();
      const { data: todays } = await supabase
        .from("appointments")
        .select("id")
        .in("status", ["pending", "confirmed"])
        .gte("starts_at", dayStart)
        .lte("starts_at", dayEnd);
      const n = todays?.length ?? 0;
      digestSent = true;
      await pushToAdmins(
        "Good morning",
        n === 0 ? "No appointments scheduled today." : `You have ${n} appointment${n === 1 ? "" : "s"} scheduled today.`,
      );
      const adminEmail = process.env.FERGUSON_ADMIN_EMAIL || process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com";
      if (adminEmail) {
        await sendAdminDigest({ to: adminEmail, count: n, dateLabel: todayKey });
      }
      const digestMsg = n === 0
        ? `GOOD MORNING\nNo appointments today (${todayKey}).\nfergusonlawja.com/admin`
        : `GOOD MORNING\n${n} appointment${n === 1 ? "" : "s"} today (${todayKey}).\nfergusonlawja.com/admin`;
      void notifyOwenBusinessWA(digestMsg);
    }
  }

  return Response.json({ ok: true, sent: result, attendanceAlerts, digestSent });
}

