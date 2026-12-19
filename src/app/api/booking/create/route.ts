/**
 * POST /api/booking/create
 *
 * Body: { service, startsAt, firstName, lastName, email, phone, notes?,
 *         recommender?, inviteCode?, meetingMethod?: "whatsapp" | "zoom" }
 *
 * Validates + re-checks the slot is free (double-book guard) + generates a ref,
 * then branches:
 *
 *   FREE PATH (valid inviteCode): consume the invite, write a CONFIRMED /
 *   payment_status='free' appointment, a payments row (status 'free', amount 0),
 *   the CRM lead, send the confirmation email now, and return { ok, ref, free }.
 *
 *   PAY PATH (default): write a PENDING / payment_status='pending' appointment,
 *   a payments row (status 'pending', amount = consult fee), the CRM lead
 *   (meta.payment='pending'), create a WiPay (mock/live) hosted-checkout URL,
 *   and return { ok, ref, payUrl, amount }. NO email yet — that fires on the
 *   gateway return once payment is confirmed.
 *
 * Best-effort side writes (lead mirror, email) never fail the booking.
 */
import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { serviceDuration, TZ } from "@/lib/booking/availability";
import { isServiceId, serviceTitle } from "@/lib/booking/services";
import { fullWhenLabel, dateChipLabel, slotTimeLabel } from "@/lib/booking/format";
import { sendBookingConfirmation } from "@/lib/email/send";
import { logReminderEvent } from "@/lib/attention/reminderLog";
import { notifyOwenBusinessWA } from "@/lib/wa-notify";
import { sendWhatsAppText } from "@/lib/whatsapp.server";
import { pushToAdmins } from "@/lib/push";
import { consultFee } from "@/lib/payments/fees";
import { createPayment } from "@/lib/payments/wipay";
import { createMeetingRoom } from "@/lib/meetings/create";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Body = {
  service?: unknown;
  startsAt?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  phone?: unknown;
  notes?: unknown;
  recommender?: unknown;
  inviteCode?: unknown;
  meetingMethod?: unknown;
};

function genRef(): string {
  return "FL-" + Math.floor(100000 + Math.random() * 900000);
}

/** Absolute origin (scheme + host) from the request headers. */
function originFrom(req: NextRequest): string {
  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/$/, "");
  const host = req.headers.get("host") || "localhost:3041";
  const proto =
    req.headers.get("x-forwarded-proto") ||
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ ok: false, error: "Invalid request body." }, { status: 400 });
  }

  // ---- validate -----------------------------------------------------------
  const service = String(body.service ?? "");
  const startsAtRaw = String(body.startsAt ?? "");
  const firstName = String(body.firstName ?? "").trim();
  const lastName = String(body.lastName ?? "").trim();
  const email = String(body.email ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const notes = String(body.notes ?? "").trim();
  const recommender =
    body.recommender == null ? null : String(body.recommender).slice(0, 200);
  const inviteCode =
    body.inviteCode == null ? null : String(body.inviteCode).trim().slice(0, 80) || null;

  const meetingMethod = body.meetingMethod === "zoom" ? "zoom" : "whatsapp";

  if (!isServiceId(service)) {
    return Response.json({ ok: false, error: "Unknown service." }, { status: 400 });
  }
  const startsAt = new Date(startsAtRaw);
  if (isNaN(startsAt.getTime())) {
    return Response.json({ ok: false, error: "Invalid time." }, { status: 400 });
  }
  if (startsAt.getTime() < Date.now()) {
    return Response.json({ ok: false, error: "That time has passed." }, { status: 400 });
  }
  if (!firstName || !lastName) {
    return Response.json({ ok: false, error: "Name is required." }, { status: 400 });
  }
  if (!emailRe.test(email)) {
    return Response.json({ ok: false, error: "A valid email is required." }, { status: 400 });
  }
  if (!phone || phone.replace(/\D/g, "").length < 7) {
    return Response.json({ ok: false, error: "A valid phone number is required." }, { status: 400 });
  }

  const duration = serviceDuration(service);
  const startsIso = startsAt.toISOString();
  const endsIso = new Date(startsAt.getTime() + duration * 60_000).toISOString();
  const title = serviceTitle(service);
  const whenLabel = fullWhenLabel(startsIso);
  const name = `${firstName} ${lastName}`.trim();

  try {
    const supabase = createAdminClient();

    // ---- re-check slot is still free (double-booking guard) ---------------
    // Check for ANY appointment that overlaps with the full consultation window
    // (not just the start time). Use the consultation end time to catch overlaps.
    const { data: clash, error: clashErr } = await supabase.rpc("taken_slots", {
      p_from: startsIso,
      p_to: endsIso,
    });
    if (clashErr) {
      return Response.json(
        { ok: false, error: "Could not verify availability. Please try again." },
        { status: 500 },
      );
    }
    if (Array.isArray(clash) && clash.length > 0) {
      return Response.json(
        { ok: false, error: "Sorry — that slot was just taken. Please pick another time." },
        { status: 409 },
      );
    }

    const ref = genRef();

    // ---- decide free vs pay -----------------------------------------------
    // All consultations are free — no payment required.
    const free = true;

    // =====================================================================
    // FREE PATH — confirm immediately, no payment.
    // =====================================================================
    if (free) {
      // anon INSERT is allowed by RLS; we don't read the row back (no anon
      // SELECT on appointments), so omit .select().
      const { data: insertedFree, error: apptErr } = await supabase.from("appointments").insert({
        lead_ref: ref,
        name,
        email,
        phone,
        service: title,
        starts_at: startsIso,
        ends_at: endsIso,
        status: "confirmed",
        payment_status: "free",
        ref,
        meta: { service_id: service, recommender, notes: notes || null, invite: inviteCode, meeting_method: meetingMethod },
      }).select("id").maybeSingle();

      if (apptErr) {
        return Response.json(
          { ok: false, error: "Could not save your booking. Please try again." },
          { status: 500 },
        );
      }

      // payments audit row via the definer RPC (payments is server-only) — best-effort.
      try {
        await supabase.rpc("fl_record_payment", {
          p_order_id: ref,
          p_ref: ref,
          p_amount: 0,
          p_currency: "JMD",
          p_provider: "invite",
          p_status: "free",
          p_meta: { invite: inviteCode, service_id: service },
        });
      } catch {
        /* swallow — appointment already saved */
      }

      await writeLead(supabase, {
        ref,
        name,
        email,
        phone,
        title,
        startsIso,
        notes,
        service,
        recommender,
        apptId: ref,
        extraMeta: { invite: inviteCode, payment: "free" },
      });

      // A room is only created when the client chose video; otherwise Owen calls on WhatsApp.
      const meeting = meetingMethod === "zoom" ? await createMeetingRoom(`${title} — ${name}`, startsIso, duration) : null;
      if (meeting && insertedFree?.id) {
        await supabase.from("appointments").update({
          meta: { service_id: service, recommender, notes: notes || null, invite: inviteCode, meeting_method: meetingMethod, meeting_url: meeting.url, meeting_provider: meeting.provider },
        }).eq("id", insertedFree.id);
      }
      const meetLine = meeting ? `Video link: ${meeting.url}` : "We will call you on WhatsApp at this time.";

      try {
        const send = await sendBookingConfirmation({
          to: email,
          name,
          service: title,
          whenLabel,
          ref,
          meetingUrl: meeting?.url,
        });
        if (insertedFree?.id) {
          await logReminderEvent(supabase, {
            appointmentId: insertedFree.id,
            appointmentRef: ref,
            reminderType: "confirmation",
            channel: "email",
            destination: email,
            status: "skipped" in send ? "skipped" : send.ok ? "sent" : "failed",
            forStartsAt: startsIso,
            providerMessageId: "ok" in send && send.ok ? send.id ?? null : null,
            errorMessage: "ok" in send && !send.ok ? send.error : null,
          });
        }
      } catch {
        /* swallow — booking already saved */
      }


      // WA confirmation to client
      const waConf =
        `*Ferguson Law* — Booking Confirmed\n\nHi ${name}, your *${title}* consultation is confirmed.\n\n${whenLabel}\n\n${meetLine}\n\nRef: ${ref}\n\n-----------------\n_On behalf of Ferguson Law Firm_\n_Powered by J Supreme Tech_`;
      void sendWhatsAppText(phone, waConf);
      // Notify Owen (email + WhatsApp)
      const owenSubject = `New Booking (Free): ${name} — ${title}`;
      const owenBody = `New free booking\n\nRef: ${ref}\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\nService: ${title}\nWhen: ${whenLabel}\nMeet by: ${meeting ? `Video ${meeting.url}` : "WhatsApp call"}\nNotes: ${notes || "—"}`;
      try {
        const resendKey = process.env.RESEND_API_KEY;
        if (resendKey) {
          await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: "Ferguson Law <contact@fergusonlawja.com>",
              to: [process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com"],
              bcc: ["jordanmorrisr@gmail.com"],
              subject: owenSubject,
              text: owenBody,
            }),
          });
        }
      } catch { /* swallow */ }
      // Store the notification body in our own DB so the admin inbox always shows it
      try {
        await supabase.from("fl_inbound_emails").insert({
          from_email: "contact@fergusonlawja.com",
          from_name: "Ferguson Law",
          to_email: process.env.FERGUSON_STAFF_EMAIL || "contact@fergusonlawja.com",
          subject: owenSubject,
          body_text: owenBody,
          body_html: null,
          reply_to: null,
          thread_id: ref,
          email_id: null,
        });
      } catch { /* swallow — notification already sent */ }
      void notifyOwenBusinessWA(`NEW BOOKING (free) — ${meeting ? "VIDEO" : "WHATSAPP"} CONSULTATION\nName: ${name}\nService: ${title}\nWhen: ${whenLabel}\nPhone: ${phone}${meeting ? `\nMeeting: ${meeting.url}` : ""}\nRef: ${ref}`);
      void pushToAdmins(`New Booking — ${name}`, `${title} · ${whenLabel}`, "/admin?tab=bookings", "fl-booking");

      return Response.json({
        ok: true,
        ref,
        free: true,
        startsAtLabel: whenLabel,
        meetingUrl: meeting?.url,
      });
    }

    // =====================================================================
    // PAY PATH — pending until the gateway confirms payment.
    // =====================================================================
    const amount = consultFee(service);

    const { error: apptErr } = await supabase.from("appointments").insert({
      lead_ref: ref,
      name,
      email,
      phone,
      service: title,
      starts_at: startsIso,
      ends_at: endsIso,
      status: "pending",
      payment_status: "pending",
      ref,
      meta: { service_id: service, recommender, notes: notes || null },
    });

    if (apptErr) {
      return Response.json(
        { ok: false, error: "Could not save your booking. Please try again." },
        { status: 500 },
      );
    }

    // payments row (pending) via definer RPC — order_id is the ref so the
    // return handler finds it.
    const { error: payErr } = await supabase.rpc("fl_record_payment", {
      p_order_id: ref,
      p_ref: ref,
      p_amount: amount,
      p_currency: "JMD",
      p_provider: "wipay",
      p_status: "pending",
      p_meta: { service_id: service },
    });
    if (payErr) {
      return Response.json(
        { ok: false, error: "Could not start payment. Please try again." },
        { status: 500 },
      );
    }

    await writeLead(supabase, {
      ref,
      name,
      email,
      phone,
      title,
      startsIso,
      notes,
      service,
      recommender,
      apptId: ref,
      extraMeta: { payment: "pending", amount },
    });

    // ---- create the hosted-checkout URL (mock or live) -------------------
    const returnUrl = `${originFrom(req)}/api/payments/return`;
    const { payUrl } = await createPayment({
      amount,
      orderId: ref,
      customer: { name, email, phone },
      returnUrl,
    });

    // NO confirmation email here — it fires on the return once paid.
    // Notify Owen of pending booking
    const pendingSubject = `New Booking: ${name} — ${title}`;
    const pendingBody = `New booking (payment pending)\n\nRef: ${ref}\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\nService: ${title}\nWhen: ${whenLabel}\nAmount: JMD ${amount.toLocaleString()}\nNotes: ${notes || "—"}`;
    try {
      const resendKey = process.env.RESEND_API_KEY;
      if (resendKey) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: "Ferguson Law <contact@fergusonlawja.com>",
            to: ["contact@fergusonlawja.com"],
            bcc: ["jordanmorrisr@gmail.com"],
            subject: pendingSubject,
            text: pendingBody,
          }),
        });
      }
    } catch { /* swallow */ }
    try {
      await supabase.from("fl_inbound_emails").insert({
        from_email: "contact@fergusonlawja.com",
        from_name: "Ferguson Law",
        to_email: "contact@fergusonlawja.com",
        subject: pendingSubject,
        body_text: pendingBody,
        body_html: null,
        reply_to: null,
        thread_id: ref,
        email_id: null,
      });
    } catch { /* swallow */ }
    void notifyOwenBusinessWA(`NEW BOOKING (pending payment)\nName: ${name}\nPhone: ${phone || "not provided"}\nService: ${title}\nWhen: ${whenLabel}\nAmount: J${amount.toLocaleString()}\nEmail: ${email}\nRef: ${ref}`);
    void pushToAdmins(`New Booking — ${name}`, `${title} · ${whenLabel} · payment pending`, "/admin?tab=bookings", "fl-booking");

    return Response.json({ ok: true, ref, payUrl, amount });
  } catch {
    return Response.json(
      { ok: false, error: "Something went wrong. Please try again or reach us on WhatsApp." },
      { status: 500 },
    );
  }
}

// ---------------------------------------------------------------------------
// Shared CRM lead mirror — best-effort (a failure must not lose the booking).
// ---------------------------------------------------------------------------
type SupabaseClient = ReturnType<typeof createAdminClient>;

async function writeLead(
  supabase: SupabaseClient,
  d: {
    ref: string;
    name: string;
    email: string;
    phone: string;
    title: string;
    startsIso: string;
    notes: string;
    service: string;
    recommender: string | null;
    apptId: string;
    extraMeta: Record<string, unknown>;
  },
): Promise<void> {
  try {
    await supabase.from("ferguson_leads").insert({
      source: "booking",
      status: "new",
      ref: d.ref,
      name: d.name,
      email: d.email,
      phone: d.phone,
      service: d.title,
      preferred_date: dateChipLabel(d.startsIso),
      preferred_time: slotTimeLabel(d.startsIso),
      message: d.notes || null,
      meta: {
        flow: "booking",
        appointment_id: d.apptId,
        starts_at: d.startsIso,
        service_id: d.service,
        recommender: d.recommender,
        tz: TZ,
        ...d.extraMeta,
      },
    });
  } catch {
    /* swallow — appointment already saved */
  }
}
