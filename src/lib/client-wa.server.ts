/**
 * Every WhatsApp message a client gets about a booking: one wording, one footer,
 * one retry, and every attempt written to the reminder log.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendWhatsAppText } from "@/lib/whatsapp.server";
import { logReminderEvent, type ReminderLogType } from "@/lib/attention/reminderLog";
import { fullWhenLabel } from "@/lib/booking/format";

type ClientType = Extract<ReminderLogType, "confirmation" | "2h" | "15m" | "rescheduled" | "cancelled" | "link_updated">;

const FOOTER = "-----------------\n_On behalf of Ferguson Law Firm_\n_(876) 320-0235 | WhatsApp_\n_Powered by J Supreme Tech_";

const HEADINGS: Record<ClientType, [title: string, line: (service: string) => string]> = {
  confirmation: ["Booking Confirmed", s => `your *${s}* consultation is confirmed.`],
  "2h": ["Appointment Reminder", s => `your *${s}* consultation is in 2 hours.`],
  "15m": ["Appointment Reminder", s => `your *${s}* consultation is in 15 minutes.`],
  rescheduled: ["New Appointment Time", s => `your *${s}* consultation has been moved to the time below.`],
  cancelled: ["Appointment Cancelled", s => `your *${s}* consultation below has been cancelled.`],
  link_updated: ["New Video Link", s => `here is the new link for your *${s}* consultation.`],
};

export async function sendClientWA(
  admin: SupabaseClient,
  appointmentId: string,
  type: ClientType,
  meetingUrl?: string | null,
): Promise<void> {
  try {
    const { data: a, error } = await admin
      .from("appointments")
      .select("ref, name, phone, service, starts_at, meta")
      .eq("id", appointmentId)
      .single();
    if (error || !a) {
      console.error("[whatsapp] Client message not sent: booking could not be read.", { appointmentId, type });
      return;
    }

    const url = meetingUrl ?? (a.meta as { meeting_url?: string } | null)?.meeting_url;
    const [title, line] = HEADINGS[type];
    const join = type === "cancelled" ? "" : url ? `\n\nVideo link: ${url}` : "\n\nWe will call you on WhatsApp at this time.";
    const text = `*Ferguson Law* — ${title}\n\nHi ${a.name || "there"}, ${line(a.service || "Consultation")}\n\n${fullWhenLabel(a.starts_at)}${join}\n\nRef: ${a.ref}\n\n${FOOTER}`;

    let result = a.phone ? await sendWhatsAppText(a.phone, text) : { skipped: true as const, reason: "no_phone_number" };
    if ("ok" in result && !result.ok) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      result = await sendWhatsAppText(a.phone, text);
    }

    await logReminderEvent(admin, {
      appointmentId,
      appointmentRef: a.ref,
      reminderType: type,
      channel: "whatsapp",
      destination: a.phone ?? null,
      status: "skipped" in result ? "skipped" : result.ok ? "sent" : "failed",
      forStartsAt: a.starts_at,
      errorMessage: "skipped" in result ? result.reason : result.ok ? null : result.error,
    });
  } catch (err) {
    // A WhatsApp problem must never undo a saved booking.
    console.error("[whatsapp] Client message failed.", { appointmentId, type, error: err instanceof Error ? err.message : String(err) });
  }
}
