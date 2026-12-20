"use client";

export const dynamic = "force-dynamic";

import KycDeclaration from "./KycDeclaration";
import GlcDetails from "./GlcDetails";
import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { waLink } from "@/lib/site";
import NotificationBell from "@/components/client/NotificationBell";
import PushSubscribe from "@/components/pwa/PushSubscribe";

// ── Types ──────────────────────────────────────────────────────────────────

type MatterStatus = "intake" | "in_progress" | "awaiting_client" | "awaiting_third_party" | "completed" | "on_hold";
type MilestoneStatus = "pending" | "in_progress" | "done" | "blocked";

interface KycRecord {
  id: string;
  kyc_type: "individual" | "entity";
  // Individual
  full_legal_name: string | null;
  date_of_birth: string | null;
  nationality: string | null;
  address: string | null;
  trn: string | null;
  id_type: string | null;
  id_number: string | null;
  id_expiry_date: string | null;
  id_doc_url: string | null;
  id2_type: string | null;
  id2_number: string | null;
  id2_expiry_date: string | null;
  id2_doc_url: string | null;
  country_of_residence: string | null;
  occupation: string | null;
  source_of_funds: string | null;
  source_of_wealth: string | null;
  purpose_of_transaction: string | null;
  is_pep: boolean;
  pep_details: string | null;
  // Entity
  entity_name: string | null;
  entity_type: string | null;
  entity_registration_number: string | null;
  entity_date_of_incorporation: string | null;
  entity_country_of_incorporation: string | null;
  entity_registered_address: string | null;
  entity_principal_address: string | null;
  entity_nature_of_business: string | null;
  entity_trn: string | null;
  entity_resolution_url: string | null;
  entity_directors: Array<{ name: string; nationality: string; dob: string; role: string }> | null;
  entity_beneficial_owners: Array<{ name: string; nationality: string; dob: string; ownership_pct: string; is_pep: boolean; pep_details: string }> | null;
  entity_authorised_signatories: Array<{ name: string; id_type: string; id_number: string }> | null;
  entity_has_pep_director: boolean;
  entity_pep_details: string | null;
  aml_declared: boolean;
  submitted_at: string | null;
  status: string;
  reviewer_notes: string | null;
  // GLC AML v2 — Individual
  matter_type?: string | null;
  email_1?: string | null;
  email_2?: string | null;
  client_role?: string | null;
  entity_email?: string | null;
  entity_chairman?: { name: string; phone: string; email: string } | null;
  signatory_name?: string | null;
  signature_capacity?: string | null;
  signing_entity_name?: string | null;
  previous_name: string | null;
  glc_details?: Record<string, string> | null;
  proof_of_address_url?: string | null;
  employer: string | null;
  mailing_address: string | null;
  phone_1: string | null;
  phone_2: string | null;
  estimated_transaction_value: string | null;
  funds_country_origin: string | null;
  third_party_name: string | null;
  third_party_relationship: string | null;
  third_party_reason: string | null;
  beneficial_own_declaration: "self" | "other" | null;
  // GLC AML v2 — Entity
  entity_mailing_address: string | null;
  entity_phone: string | null;
  entity_principal_contact: { name: string; title: string; phone: string; email: string } | null;
}

interface Payment {
  id: string;
  kind: string;
  amount_jmd: number;
  method: string | null;
  reference: string | null;
  status: string;
  confirmed_at: string | null;
  receipt_issued: boolean;
  receipt_number: string | null;
  created_at: string;
}

interface Milestone {
  id: string;
  phase_order: number;
  phase_name: string;
  name: string;
  status: MilestoneStatus;
  completed_at: string | null;
}

interface Message {
  id: string;
  sender_type: "client" | "staff";
  sender_label: string | null;
  body: string;
  created_at: string;
  read_at: string | null;
}

interface MatterFile {
  id: string;
  uploader_type: "client" | "staff";
  file_name: string;
  file_url: string;
  file_size: number | null;
  mime_type?: string | null;
  created_at: string;
}

interface Matter {
  id: string;
  matter_type: "buying" | "selling" | "other";
  workflow_type: string | null;
  current_phase: number;
  status: MatterStatus;
  kyc_status: "pending" | "submitted" | "approved" | "flagged";
  title: string | null;
  notes: string | null;
  created_at: string;
  professional_name: string | null;
  professional_whatsapp: string | null;
  professional_phone: string | null;
  preliminary_summary: { objective?: string; recommendation?: string; how_we_assist?: string; expected_timing?: string; what_happens_next?: string; created_at?: string } | null;
  milestones: Milestone[];
  messages: Message[];
  files: MatterFile[];
}

// ── Config ─────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<MatterStatus, { label: string; color: string; bg: string; border: string }> = {
  intake:               { label: "Intake",                               color: "#5a5200", bg: "#fdfbe7", border: "#e8e09c" },
  in_progress:          { label: "In progress",                          color: "#1a4d28", bg: "#e8f3ec", border: "#bfe0cc" },
  awaiting_client:      { label: "Action required — we need from you",   color: "#7a2020", bg: "#fbeaea", border: "#eecaca" },
  awaiting_third_party: { label: "Awaiting third party",                 color: "#2a4a7a", bg: "#e8f0fb", border: "#b8ccf0" },
  completed:            { label: "Completed",                            color: "#2a4a2a", bg: "#dff0df", border: "#a5d4a5" },
  on_hold:              { label: "On hold",                              color: "#5a5a5a", bg: "#f0f0f0", border: "#d0d0d0" },
};

const MILESTONE_DOT: Record<MilestoneStatus, { color: string; bg: string }> = {
  pending:     { color: "#aaa", bg: "#f0f0f0" },
  in_progress: { color: "#C8A65C", bg: "#fdf3d9" },
  done:        { color: "#1a4d28", bg: "#dff0df" },
  blocked:     { color: "#7a2020", bg: "#fbeaea" },
};

const TYPE_LABEL: Record<string, string> = {
  buying: "Property Purchase", selling: "Property Sale", other: "General Matter",
};

const WF_LABEL: Record<string, string> = {
  property_purchase: "Property Purchase",
  property_sale: "Property Sale",
  lease_agreement: "Lease Agreement",
  title_search: "Title Search",
  transfer: "Title Transfer",
  power_of_attorney: "Power of Attorney",
  power_of_attorney_limited: "Power of Attorney (Limited)",
  lost_title: "Lost Title",
  first_registration: "First Registration",
  adverse_possession: "Adverse Possession",
  subdivision: "Subdivision",
  non_contentious_divorce: "Divorce",
  estate_will: "Estate & Will",
  commercial_lease: "Commercial Lease",
  commercial_purchase: "Commercial Purchase",
  easement: "Easement",
  court_order: "Court Order",
  general: "General Matter",
};

const KYC_LABEL: Record<string, { label: string; color: string }> = {
  pending:   { label: "KYC pending",   color: "#aaa" },
  submitted: { label: "KYC submitted", color: "#C8A65C" },
  approved:  { label: "KYC approved",  color: "#1a4d28" },
  flagged:   { label: "KYC flagged",   color: "#7a2020" },
};

// ── Helpers ────────────────────────────────────────────────────────────────

function fmt(date: string) {
  return new Date(date).toLocaleDateString("en-JM", { year: "numeric", month: "short", day: "numeric" });
}
function fmtTime(date: string) {
  return new Date(date).toLocaleString("en-JM", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function groupMilestones(milestones: Milestone[]) {
  const phases: Record<number, { name: string; items: Milestone[] }> = {};
  for (const m of milestones) {
    if (!phases[m.phase_order]) phases[m.phase_order] = { name: m.phase_name, items: [] };
    phases[m.phase_order].items.push(m);
  }
  return Object.entries(phases)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([order, v]) => ({ order: Number(order), ...v }));
}

// ── Onboarding checklist config ────────────────────────────────────────────

type ChecklistStep = { id: string; label: string; optional?: boolean };

function getChecklist(matterType: string | null): ChecklistStep[] {
  if (matterType === "estate_will") return [
    { id: "email", label: "Verify your email" },
    { id: "info", label: "Complete your basic information" },
    { id: "consult", label: "Attend your consultation" },
    { id: "docs", label: "Submit documents (after consultation)" },
  ];
  if (matterType === "diaspora") return [
    { id: "email", label: "Verify your email" },
    { id: "info", label: "Complete your basic information" },
    { id: "id", label: "Upload a valid ID" },
    { id: "poa", label: "Power of Attorney (if required)", optional: true },
    { id: "consult", label: "Attend your consultation" },
  ];
  // default: property_purchase / general
  return [
    { id: "email", label: "Verify your email" },
    { id: "info", label: "Complete your basic information" },
    { id: "id", label: "Upload a valid ID" },
    { id: "property", label: "Your property details (address, parish)" },
    { id: "consult", label: "Attend your consultation" },
  ];
}

function ls(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function lsSet(key: string, val: string) {
  try { localStorage.setItem(key, val); } catch { /* noop */ }
}

// ── Welcome overlay ─────────────────────────────────────────────────────────

function WelcomeOverlay({ onDismiss }: { onDismiss: () => void }) {
  const matterType = ls("fl_matter_type");
  const steps = getChecklist(matterType);
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try { return JSON.parse(ls("fl_checklist_done") ?? "[]") as string[]; } catch { return ["email"]; }
  });

  const doneCount = doneIds.length;
  const totalCount = steps.length;
  const pct = Math.round((doneCount / totalCount) * 100);

  function toggleStep(id: string) {
    setDoneIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      lsSet("fl_checklist_done", JSON.stringify(next));
      if (next.length === totalCount) lsSet("fl_onboarding_complete", "true");
      return next;
    });
  }

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onDismiss}
        style={{ position: "fixed", inset: 0, background: "rgba(13,31,21,.55)", zIndex: 100, backdropFilter: "blur(3px)" }}
      />
      {/* Modal */}
      <div style={{
        position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
        zIndex: 101, background: "#fbf8f1", borderRadius: 18, padding: "28px 26px",
        width: "min(480px,94vw)", boxShadow: "0 32px 80px -20px rgba(0,0,0,.45)",
        maxHeight: "90vh", overflowY: "auto",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "linear-gradient(150deg,#1B4D32,#0D3324)", color: "#C8A65C", display: "grid", placeItems: "center", fontFamily: "var(--serif)", fontWeight: 700, fontSize: "1.3rem", margin: "0 auto 14px", border: "1px solid rgba(200,166,92,.35)" }}>F</div>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.35rem", color: "#0D1F15", margin: "0 0 6px" }}>Welcome to your Ferguson Law portal</h2>
          <p style={{ color: "#69736d", fontSize: "0.87rem", margin: 0 }}>Everything about your matter is in one place.</p>
        </div>

        {/* Progress */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "#C8A65C" }}>
              {doneCount === totalCount ? "All steps complete!" : `${doneCount} of ${totalCount} complete`}
            </span>
          </div>
          <div style={{ height: 6, background: "#e8e0d8", borderRadius: 6, overflow: "hidden" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "#C8A65C", borderRadius: 6, transition: "width .4s" }} />
          </div>
        </div>

        {/* Checklist */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
          {steps.map((step, i) => {
            const done = doneIds.includes(step.id);
            const current = !done && i === steps.findIndex(s => !doneIds.includes(s.id));
            return (
              <button
                key={step.id}
                onClick={() => toggleStep(step.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "10px 12px",
                  borderRadius: 10, border: `1px solid ${done ? "#bfe0cc" : current ? "#f0e4b0" : "#e8e0d8"}`,
                  background: done ? "#f0f9f3" : current ? "#fffbf0" : "#fff",
                  cursor: "pointer", textAlign: "left",
                }}
              >
                <span style={{
                  width: 22, height: 22, borderRadius: "50%", flexShrink: 0,
                  display: "grid", placeItems: "center", fontSize: "0.75rem", fontWeight: 700,
                  background: done ? "#1a4d28" : current ? "#C8A65C" : "#e8e0d8",
                  color: done ? "#fff" : current ? "#fff" : "#999",
                }}>
                  {done ? "✓" : current ? "→" : "·"}
                </span>
                <span style={{ flex: 1, fontSize: "0.87rem", color: done ? "#69736d" : "#0D1F15", textDecoration: done ? "line-through" : "none" }}>
                  {step.label}{step.optional && <span style={{ marginLeft: 6, fontSize: "0.75rem", color: "#aaa" }}>(optional)</span>}
                </span>
              </button>
            );
          })}
        </div>

        {/* CTA + dismiss */}
        <button
          onClick={onDismiss}
          style={{ width: "100%", background: "#1B4D32", color: "#fbf8f1", border: "none", borderRadius: 10, padding: "12px 16px", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer", marginBottom: 10 }}
        >
          Go to my portal
        </button>
        <button
          onClick={onDismiss}
          style={{ display: "block", width: "100%", background: "none", border: "none", cursor: "pointer", color: "#69736d", fontSize: "0.8rem", textDecoration: "underline", textUnderlineOffset: 3 }}
        >
          Skip for now — I&apos;ll do this later
        </button>
      </div>

    </>
  );
}

// ── PWA Install Banner ──────────────────────────────────────────────────────

function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const deferredPrompt = useRef<Event & { prompt?: () => void; userChoice?: Promise<{ outcome: string }> } | null>(null);

  useEffect(() => {
    if (ls("fl_install_dismissed") === "true") return;
    const visits = Number(ls("fl_portal_visits") ?? "0") + 1;
    lsSet("fl_portal_visits", String(visits));
    if (visits < 2) return;

    const handler = (e: Event) => {
      e.preventDefault();
      deferredPrompt.current = e as typeof deferredPrompt.current;
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!show) return null;

  function onInstall() {
    if (deferredPrompt.current?.prompt) {
      deferredPrompt.current.prompt();
      deferredPrompt.current.userChoice?.then(() => setShow(false));
    }
  }

  function dismiss() {
    lsSet("fl_install_dismissed", "true");
    setShow(false);
  }

  return (
    <div style={{ position: "fixed", bottom: 16, left: 16, right: 16, zIndex: 90, background: "#1B4D32", color: "#fbf8f1", borderRadius: 14, padding: "14px 16px", boxShadow: "0 8px 32px -8px rgba(0,0,0,.5)", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <p style={{ flex: 1, margin: 0, fontSize: "0.85rem", lineHeight: 1.5 }}>
        Keep Ferguson Law on your phone — track your matter without searching for the website.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={onInstall} style={{ background: "#C8A65C", color: "#0D1F15", border: "none", borderRadius: 8, padding: "8px 14px", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer" }}>Add to Home Screen</button>
        <button onClick={dismiss} style={{ background: "transparent", border: "1px solid rgba(255,255,255,.25)", color: "#fbf8f1", borderRadius: 8, padding: "8px 12px", fontSize: "0.8rem", cursor: "pointer" }}>Not now</button>
      </div>
    </div>
  );
}

// ── App Orientation Modal ───────────────────────────────────────────────────

function AppOrientationModal() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
    if (!isStandalone) return;
    if (ls("fl_app_oriented") === "true") return;
    setShow(true);
  }, []);

  function done() {
    lsSet("fl_app_oriented", "true");
    setShow(false);
  }

  if (!show) return null;

  const tiles = [
    { icon: "📋", title: "Your Matter", desc: "Track exactly where your matter is." },
    { icon: "📄", title: "Documents", desc: "Upload and review documents securely." },
    { icon: "💬", title: "Messages", desc: "Message the Ferguson Law team." },
    { icon: "🔔", title: "Notifications", desc: "Get notified when something changes." },
  ];

  return (
    <>
      <div onClick={done} style={{ position: "fixed", inset: 0, background: "rgba(13,31,21,.6)", zIndex: 200, backdropFilter: "blur(4px)" }} />
      <div style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", zIndex: 201, background: "#fbf8f1", borderRadius: 20, padding: "28px 22px", width: "min(420px,92vw)", boxShadow: "0 32px 80px -20px rgba(0,0,0,.5)", textAlign: "center" }}>
        <div style={{ width: 52, height: 52, borderRadius: 14, background: "linear-gradient(150deg,#1B4D32,#0D3324)", color: "#C8A65C", display: "grid", placeItems: "center", fontFamily: "var(--serif)", fontWeight: 700, fontSize: "1.4rem", margin: "0 auto 16px", border: "1px solid rgba(200,166,92,.35)" }}>F</div>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: "1.3rem", color: "#0D1F15", margin: "0 0 6px" }}>Welcome to your Ferguson Law portal</h2>
        <p style={{ color: "#69736d", fontSize: "0.87rem", margin: "0 0 20px" }}>Everything related to your matter is now in one place.</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {tiles.map(t => (
            <div key={t.title} style={{ background: "#fff", border: "1px solid rgba(18,16,12,.08)", borderRadius: 12, padding: "14px 12px", textAlign: "left" }}>
              <div style={{ fontSize: "1.4rem", marginBottom: 6 }}>{t.icon}</div>
              <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#0D1F15", marginBottom: 3 }}>{t.title}</div>
              <div style={{ fontSize: "0.78rem", color: "#69736d", lineHeight: 1.45 }}>{t.desc}</div>
            </div>
          ))}
        </div>
        <button onClick={done} style={{ width: "100%", background: "#1B4D32", color: "#fbf8f1", border: "none", borderRadius: 10, padding: "12px 16px", fontWeight: 700, fontSize: "0.9rem", cursor: "pointer", marginBottom: 10 }}>Get Started</button>
        <button onClick={done} style={{ background: "none", border: "none", cursor: "pointer", color: "#69736d", fontSize: "0.8rem", textDecoration: "underline", textUnderlineOffset: 3 }}>Skip orientation</button>
      </div>
    </>
  );
}

// ── Passkey Banner ──────────────────────────────────────────────────────────

function PasskeyBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (ls("fl_passkey_prompted") === "true") return;
    if (typeof PublicKeyCredential === "undefined") return;
    setShow(true);
  }, []);

  function dismiss() {
    lsSet("fl_passkey_prompted", "true");
    setShow(false);
  }

  async function enablePasskey() {
    try {
      await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: "Ferguson Law", id: window.location.hostname },
          user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "client", displayName: "Client" },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "preferred" },
          timeout: 60000,
        },
      });
    } catch { /* user cancelled or not supported */ }
    lsSet("fl_passkey_prompted", "true");
    setShow(false);
  }

  if (!show) return null;

  return (
    <div style={{ marginBottom: 16, padding: "12px 14px", borderRadius: 12, background: "#fff", border: "1px solid rgba(200,166,92,.3)", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <p style={{ flex: 1, margin: 0, fontSize: "0.85rem", color: "#0D1F15", lineHeight: 1.5 }}>
        <strong>Make signing in faster</strong> — use Face ID next time.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={enablePasskey} style={{ background: "#C8A65C", color: "#0D1F15", border: "none", borderRadius: 8, padding: "7px 12px", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer" }}>Enable Face ID</button>
        <button onClick={dismiss} style={{ background: "none", border: "1px solid rgba(18,16,12,.15)", borderRadius: 8, padding: "7px 10px", fontSize: "0.8rem", color: "#69736d", cursor: "pointer" }}>Maybe later</button>
      </div>
    </div>
  );
}

// ── 5-Phase Stepper ─────────────────────────────────────────────────────────

const PHASES = [
  { key: 1, label: "Intake",       tooltip: "We open your file, collect initial information, and assign your attorney." },
  { key: 2, label: "KYC",          tooltip: "Identity verification, source of funds, and AML compliance checks." },
  { key: 3, label: "Title Search", tooltip: "We search the title register and flag any encumbrances or issues." },
  { key: 4, label: "Contracts",    tooltip: "Agreement for Sale or transfer documents are drafted and executed." },
  { key: 5, label: "Completion",   tooltip: "Stamp duty paid, title registered, keys or funds released." },
] as const;

function PhaseStepper({ currentPhase }: { currentPhase: number }) {
  const [tooltip, setTooltip] = useState<number | null>(null);
  return (
    <div style={{ marginBottom: 20, padding: "14px 16px", background: "#fff", border: "1px solid var(--line)", borderRadius: 12 }}>
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".12em", color: "var(--gold-deep)", fontWeight: 700, marginBottom: 12 }}>Matter Progress</div>
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {PHASES.map((phase, i) => {
          const done = currentPhase > phase.key;
          const active = currentPhase === phase.key;
          return (
            <div key={phase.key} style={{ display: "flex", alignItems: "center", flex: i < PHASES.length - 1 ? "1 1 0" : undefined, position: "relative" }}>
              {/* Phase circle */}
              <div style={{ position: "relative", flexShrink: 0 }}>
                <button
                  onClick={() => setTooltip(tooltip === phase.key ? null : phase.key)}
                  style={{
                    width: 32, height: 32, borderRadius: "50%", border: "none", cursor: "pointer",
                    background: done ? "#C8A65C" : active ? "#1B4D32" : "#e8e0d8",
                    color: done ? "#0D1F15" : active ? "#C8A65C" : "#999",
                    fontWeight: 700, fontSize: 13, display: "grid", placeItems: "center",
                    transition: "background .2s",
                  }}
                >
                  {done ? "✓" : phase.key}
                </button>
                {/* Label */}
                <div style={{ position: "absolute", top: 36, left: "50%", transform: "translateX(-50%)", whiteSpace: "nowrap", fontSize: 10, fontWeight: active ? 700 : 500, color: active ? "#1B4D32" : done ? "#C8A65C" : "#999", pointerEvents: "none" }}>
                  {phase.label}
                </div>
                {/* Tooltip */}
                {tooltip === phase.key && (
                  <div style={{ position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)", background: "#0D1F15", color: "#fbf8f1", borderRadius: 8, padding: "8px 12px", fontSize: 11, maxWidth: 180, textAlign: "center", zIndex: 10, lineHeight: 1.5, boxShadow: "0 4px 16px -4px rgba(0,0,0,.4)" }}>
                    {phase.tooltip}
                  </div>
                )}
              </div>
              {/* Connector */}
              {i < PHASES.length - 1 && (
                <div style={{ flex: 1, height: 3, background: done ? "#C8A65C" : "#e8e0d8", margin: "0 4px", transition: "background .3s", minWidth: 12 }} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{ height: 24 }} /> {/* space for labels */}
    </div>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

function ClientDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isNew = searchParams.get("new") === "true";
  const _sbRef = useRef<ReturnType<typeof createClient> | null>(null);
  const supabase = useCallback(() => { if (!_sbRef.current) _sbRef.current = createClient(); return _sbRef.current; }, []);

  const [matters, setMatters] = useState<Matter[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientId, setClientId] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"timeline" | "messages" | "files" | "kyc" | "payments">("timeline");
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [kyc, setKyc] = useState<KycRecord | null>(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [kycSubmitting, setKycSubmitting] = useState(false);
  const [kycError, setKycError] = useState<string | null>(null);
  const [kycOk, setKycOk] = useState(false);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);

  const [startIntent, setStartIntent] = useState<"property_purchase" | "property_sale" | "lease_agreement" | "title_search" | "transfer" | "power_of_attorney" | "power_of_attorney_limited" | "lost_title" | "first_registration" | "adverse_possession" | "subdivision" | "general">("property_purchase");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase().auth.getUser();
      if (!user) { router.push("/directory/client-login"); return; }
      setClientName(user.user_metadata?.full_name || user.email?.split("@")[0] || "");
      setClientId(user.id);

      const { data: mattersRaw } = await supabase()
        .from("fl_client_matters")
        .select(`
          id, matter_type, workflow_type, current_phase, status, kyc_status, title, notes, preliminary_summary, created_at,
          fl_partners!professional_id (business_name, phone, whatsapp)
        `)
        .eq("client_id", user.id)
        .order("created_at", { ascending: false });

      const matterIds = (mattersRaw ?? []).map((m: Record<string, unknown>) => m.id as string);

      const [{ data: milestonesRaw }, { data: messagesRaw }, { data: filesRaw }] = await Promise.all([
        matterIds.length ? supabase().from("fl_matter_milestones").select("*").in("matter_id", matterIds).order("phase_order").order("created_at") : { data: [] },
        matterIds.length ? supabase().from("fl_matter_messages").select("*").in("matter_id", matterIds).order("created_at") : { data: [] },
        matterIds.length ? supabase().from("fl_matter_files").select("*").in("matter_id", matterIds).order("created_at", { ascending: false }) : { data: [] },
      ]);

      const built = (mattersRaw ?? []).map((m: Record<string, unknown>) => {
        const p = m.fl_partners as Record<string, string> | null;
        const id = m.id as string;
        return {
          id,
          matter_type: m.matter_type as Matter["matter_type"],
          workflow_type: m.workflow_type as string | null,
          current_phase: (m.current_phase as number) ?? 1,
          status: m.status as MatterStatus,
          kyc_status: (m.kyc_status as Matter["kyc_status"]) ?? "pending",
          title: m.title as string | null,
          notes: m.notes as string | null,
          created_at: m.created_at as string,
          preliminary_summary: (m.preliminary_summary as Matter["preliminary_summary"]) ?? null,
          professional_name: p?.business_name ?? null,
          professional_phone: p?.phone ?? null,
          professional_whatsapp: p?.whatsapp ?? null,
          milestones: ((milestonesRaw ?? []) as Record<string, unknown>[]).filter(x => x.matter_id === id) as unknown as Milestone[],
          messages: ((messagesRaw ?? []) as Record<string, unknown>[]).filter(x => x.matter_id === id) as unknown as Message[],
          files: ((filesRaw ?? []) as Record<string, unknown>[]).filter(x => x.matter_id === id) as unknown as MatterFile[],
        };
      });

      setMatters(built);
      if (built.length === 1) setSelected(built[0].id);
      setLoading(false);
    })();
  }, [supabase]);

  // Show onboarding overlay when new=true or not yet seen
  useEffect(() => {
    if (ls("fl_onboarding_seen") === "true" && !isNew) return;
    if (ls("fl_onboarding_complete") === "true") return;
    setShowOnboarding(true);
  }, [isNew]);

  useEffect(() => {
    if (tab === "messages") messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    if (tab === "kyc" && kyc === null && !kycLoading) {
      setKycLoading(true);
      fetch("/api/client/kyc")
        .then(r => r.json())
        .then((j: { kyc: KycRecord | null }) => { setKyc(j.kyc); setKycLoading(false); })
        .catch(() => setKycLoading(false));
    }
    if (tab === "payments" && !paymentsLoading && selected) {
      setPayments([]);
      setPaymentsLoading(true);
      void (async () => {
        try {
          const { data } = await supabase().from("fl_matter_payments").select("*").eq("matter_id", selected).order("created_at", { ascending: false });
          setPayments((data ?? []) as Payment[]);
        } catch { /* ignore */ }
        finally { setPaymentsLoading(false); }
      })();
    }
  }, [tab, selected]);

  const activeMatter = matters.find(m => m.id === selected);

  async function sendMessage() {
    const clean = msgText.replace(/[﻿​‌‍⁠]/g, "").trim();
    if (!clean || !activeMatter) return;
    setSending(true);
    setSendError(null);
    try {
      const { data, error } = await supabase().from("fl_matter_messages").insert({
        matter_id: activeMatter.id,
        sender_id: clientId,
        sender_type: "client",
        sender_label: (clientName || "Client").replace(/[﻿]/g, ""),
        body: clean,
      }).select().single();
      if (error) throw error;
      if (data) {
        setMatters(prev => prev.map(m => m.id === activeMatter.id
          ? { ...m, messages: [...m.messages, data as Message] }
          : m
        ));
        setMsgText("");
        void fetch("/api/cms/notify", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ matterId: activeMatter.id, kind: "message" }),
        }).catch(() => null);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Failed to send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !activeMatter) return;
    setUploading(true);

    const ext = file.name.split(".").pop();
    const path = `matters/${activeMatter.id}/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase().storage.from("fl-matter-files").upload(path, file);
    if (upErr) { alert("Upload failed: " + upErr.message); setUploading(false); return; }

    const urlRes = await fetch("/api/client/file-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
    });
    const { url: signedUrl } = await urlRes.json() as { url: string };

    const { data } = await supabase().from("fl_matter_files").insert({
      matter_id: activeMatter.id,
      uploader_id: clientId,
      uploader_type: "client",
      file_name: file.name,
      file_url: signedUrl,
      file_size: file.size,
      mime_type: file.type,
    }).select().single();

    if (data) {
      setMatters(prev => prev.map(m => m.id === activeMatter.id
        ? { ...m, files: [data as MatterFile, ...m.files] }
        : m
      ));
      void fetch("/api/cms/notify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matterId: activeMatter.id, kind: "file", fileName: file.name }),
      }).catch(() => null);
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function onStartMatter() {
    setStarting(true);
    setStartError(null);
    try {
      const r = await fetch("/api/client/start-matter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intent: startIntent }),
      });
      const j = await r.json() as { ok?: boolean; matterId?: string; error?: string };
      if (!r.ok || j.error) throw new Error(j.error ?? "Couldn't start your matter. Please try again.");
      router.refresh();
      window.location.reload();
    } catch (e) {
      setStartError(e instanceof Error ? e.message : "Couldn't start your matter. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  async function onSignOut() {
    await supabase().auth.signOut();
    router.push("/directory/client-login");
  }

  return (
    <div className="dir-wrap" style={{ paddingTop: 32, paddingBottom: 60 }}>
      {/* Welcome overlay */}
      {showOnboarding && (
        <WelcomeOverlay onDismiss={() => { lsSet("fl_onboarding_seen", "true"); setShowOnboarding(false); }} />
      )}
      {/* App orientation (standalone mode only) */}
      <AppOrientationModal />
      {/* PWA install banner */}
      <PWAInstallBanner />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div className="eyebrow" style={{ fontSize: 11, letterSpacing: ".18em", textTransform: "uppercase", color: "var(--gold-deep)", fontWeight: 700 }}>
            Client Portal — Ferguson Law
          </div>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: "clamp(22px,4vw,32px)", color: "var(--ink)", marginTop: 6 }}>
            {clientName ? `Welcome back, ${clientName.split(" ")[0]}` : "Your matters"}
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <NotificationBell />
          {clientId && <PushSubscribe userRole="client" userRef={clientId} promptText="Get notified of updates" />}
          <button onClick={onSignOut} className="link-btn" style={{ fontSize: 13 }}>Sign out</button>
        </div>
      </div>

      {!loading && <PasskeyBanner />}

      {loading ? (
        <p style={{ color: "var(--muted)" }}>Loading your matters…</p>
      ) : matters.length === 0 ? (
        <div className="dir-empty">
          <h3>Let&apos;s get your matter moving</h3>
          <p>Tell us what you need and we&apos;ll open your matter right now — you&apos;ll land straight in your progress tracker, no waiting required.</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 16 }}>
            <select value={startIntent} onChange={e => setStartIntent(e.target.value as typeof startIntent)}
              style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid var(--line)", fontSize: 14, background: "#fff" }}>
              <optgroup label="Property">
                <option value="property_purchase">Buying a property</option>
                <option value="property_sale">Selling a property</option>
                <option value="transfer">Title Transfer</option>
                <option value="title_search">Title Search</option>
                <option value="lost_title">Lost Title</option>
                <option value="first_registration">First Registration</option>
                <option value="adverse_possession">Adverse Possession</option>
                <option value="subdivision">Subdivision</option>
                <option value="transmission_of_title">Transmission of Title</option>
              </optgroup>
              <optgroup label="Wills &amp; Estates">
                <option value="will_drafting">Will Drafting</option>
                <option value="probate">Probate</option>
                <option value="letters_of_administration">Letters of Administration</option>
                <option value="resealing">Resealing of Probate</option>
              </optgroup>
              <optgroup label="Other">
                <option value="lease_agreement">Lease Agreement</option>
                <option value="power_of_attorney">Power of Attorney</option>
                <option value="non_contentious_divorce">Divorce</option>
                <option value="general">Something else</option>
              </optgroup>
            </select>
            <button onClick={onStartMatter} disabled={starting} className="btn btn-gold" style={{ fontSize: 13 }}>
              {starting ? "Starting…" : "Start now →"}
            </button>
          </div>
          {startError && (
            <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 8, background: "#fbeaea", border: "1px solid #eecaca", fontSize: 13, color: "#7a2020" }}>
              {startError}
            </div>
          )}
          <p style={{ marginTop: 14, fontSize: 13 }}>Prefer to talk first?{" "}
            <a href={waLink()} style={{ color: "var(--ink)", fontWeight: 600 }}>Message us on WhatsApp</a>.
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
          {/* Sidebar — matter list */}
          {matters.length > 1 && (
            <aside style={{ width: 220, flexShrink: 0 }}>
              {matters.map(m => {
                const s = STATUS_CONFIG[m.status] ?? STATUS_CONFIG.intake;
                return (
                  <button
                    key={m.id}
                    onClick={() => { setSelected(m.id); setTab("timeline"); }}
                    style={{
                      display: "block", width: "100%", textAlign: "left",
                      padding: "12px 14px", borderRadius: 12, marginBottom: 8, cursor: "pointer",
                      border: `1.5px solid ${selected === m.id ? "var(--gold)" : "var(--line)"}`,
                      background: selected === m.id ? "#fffbf0" : "#fff",
                    }}
                  >
                    <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: ".12em", color: "var(--gold-deep)", fontWeight: 700, marginBottom: 3 }}>
                      {WF_LABEL[m.workflow_type ?? ""] || TYPE_LABEL[m.matter_type] || "Matter"}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ink)" }}>
                      {m.title || WF_LABEL[m.workflow_type ?? ""] || TYPE_LABEL[m.matter_type] || "Matter"}
                    </div>
                    <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 600, color: s.color }}>{s.label}</div>
                  </button>
                );
              })}
            </aside>
          )}

          {/* Main pane */}
          {activeMatter ? (
            <div style={{ flex: 1, minWidth: 0 }}>
              <MatterPane
                matter={activeMatter}
                tab={tab}
                setTab={setTab}
                msgText={msgText}
                setMsgText={setMsgText}
                sending={sending}
                uploading={uploading}
                onSendMessage={sendMessage}
                onUpload={uploadFile}
                fileRef={fileRef}
                messagesEndRef={messagesEndRef}
                sendError={sendError}
                kyc={kyc}
                kycLoading={kycLoading}
                kycSubmitting={kycSubmitting}
                kycError={kycError}
                kycOk={kycOk}
                onKycSubmit={async (fields) => {
                  setKycSubmitting(true); setKycError(null); setKycOk(false);
                  try {
                    const uploads = [["file", fields.id_doc_file], ["id2_file", fields.id2_doc_file], ["entity_resolution_file", fields.entity_resolution_file], ["proof_of_address_file", fields.proof_of_address_file], ["incorporation_file", fields.incorporation_file]]
                      .filter((u): u is [string, File] => u[1] instanceof File);
                    const payload = { ...fields };
                    delete payload.id_doc_file; delete payload.id2_doc_file; delete payload.entity_resolution_file; delete payload.proof_of_address_file; delete payload.incorporation_file;
                    let init: RequestInit = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) };
                    if (uploads.length > 0) {
                      const fd = new FormData();
                      for (const [name, f] of uploads) fd.append(name, f);
                      Object.entries(payload).forEach(([k, v]) => fd.append(k, String(v ?? "")));
                      init = { method: "POST", body: fd };
                    }
                    const r = await fetch("/api/client/kyc", init);
                    const j = await r.json() as { ok?: boolean; error?: string };
                    if (!r.ok || j.error) throw new Error(j.error ?? "Submission failed.");
                    setKycOk(true);
                    setKyc(prev => prev ? { ...prev, status: "submitted", submitted_at: new Date().toISOString(), ...payload } : null);
                  } catch (e) { setKycError(e instanceof Error ? e.message : "Submission failed."); }
                  finally { setKycSubmitting(false); }
                }}
                payments={payments}
                paymentsLoading={paymentsLoading}
              />
            </div>
          ) : (
            <div style={{ flex: 1, textAlign: "center", padding: "40px 0", color: "var(--muted)" }}>
              Select a matter to view details
            </div>
          )}
        </div>
      )}

      <div style={{ marginTop: 36, paddingTop: 22, borderTop: "1px solid var(--line)", display: "flex", gap: 16, flexWrap: "wrap" }}>
        <Link href="/" className="btn btn-ghost" style={{ fontSize: 13 }}>← Back to Ferguson Law</Link>
        <a href={waLink()} className="btn btn-gold" style={{ fontSize: 13 }}>Contact Ferguson Law</a>
      </div>
    </div>
  );
}

export default function ClientDashboardPage() {
  return (
    <Suspense fallback={<div className="dir-wrap" style={{ paddingTop: 32 }}><p style={{ color: "var(--muted)" }}>Loading…</p></div>}>
      <ClientDashboardInner />
    </Suspense>
  );
}

// ── MatterPane ──────────────────────────────────────────────────────────────

function MatterPane({
  matter, tab, setTab, msgText, setMsgText, sending, uploading,
  onSendMessage, onUpload, fileRef, messagesEndRef, sendError,
  kyc, kycLoading, kycSubmitting, kycError, kycOk, onKycSubmit,
  payments, paymentsLoading,
}: {
  matter: Matter;
  tab: "timeline" | "messages" | "files" | "kyc" | "payments";
  setTab: (t: "timeline" | "messages" | "files" | "kyc" | "payments") => void;
  msgText: string;
  setMsgText: (v: string) => void;
  sending: boolean;
  uploading: boolean;
  onSendMessage: () => void;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  fileRef: React.RefObject<HTMLInputElement | null>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  sendError: string | null;
  kyc: KycRecord | null;
  kycLoading: boolean;
  kycSubmitting: boolean;
  kycError: string | null;
  kycOk: boolean;
  onKycSubmit: (fields: Record<string, unknown>) => Promise<void>;
  payments: Payment[];
  paymentsLoading: boolean;
}) {
  const s = STATUS_CONFIG[matter.status] ?? STATUS_CONFIG.intake;
  const phases = groupMilestones(matter.milestones);
  const unread = matter.messages.filter(m => m.sender_type === "staff" && !m.read_at).length;

  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: 16, background: "#fff", overflow: "hidden" }}>
      {/* Matter header */}
      <div style={{ padding: "18px 22px", borderBottom: "1px solid var(--line)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: 11, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--gold-deep)", fontWeight: 700, marginBottom: 4 }}>
              {WF_LABEL[matter.workflow_type ?? ""] || TYPE_LABEL[matter.matter_type] || "Matter"}
            </div>
            <h2 style={{ fontFamily: "var(--serif)", fontSize: 22, color: "var(--ink)", margin: 0 }}>
              {matter.title || WF_LABEL[matter.workflow_type ?? ""] || TYPE_LABEL[matter.matter_type] || "Matter"}
            </h2>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 3 }}>
              Opened {fmt(matter.created_at)}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-end" }}>
            <span style={{
              background: s.bg, color: s.color, border: `1px solid ${s.border}`,
              borderRadius: 999, padding: "5px 12px", fontSize: 12.5, fontWeight: 600,
            }}>{s.label}</span>
          </div>
        </div>
        {matter.notes && (
          <p style={{ marginTop: 12, fontSize: 14, color: "var(--text)", lineHeight: 1.55, background: "var(--paper)", borderRadius: 10, padding: "10px 13px" }}>
            {matter.notes}
          </p>
        )}
        {matter.professional_name && (
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>
              Assigned: <strong style={{ color: "var(--ink)" }}>{matter.professional_name}</strong>
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              {matter.professional_whatsapp && (
                <a href={`whatsapp://send?phone=${matter.professional_whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener"
                  className="btn btn-gold" style={{ fontSize: 12, padding: "6px 14px" }}>WhatsApp</a>
              )}
              {matter.professional_phone && (
                <a href={`tel:${matter.professional_phone}`} className="btn btn-ghost" style={{ fontSize: 12, padding: "6px 14px" }}>Call</a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", borderBottom: "1px solid var(--line)", background: "#fafaf8", overflowX: "auto", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", msOverflowStyle: "none" }}>
        {(["timeline", "kyc", "messages", "files", "payments"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: "11px 16px", fontSize: 13, fontWeight: 600, border: "none", background: "none",
            cursor: "pointer", whiteSpace: "nowrap",
            color: tab === t ? "var(--ink)" : "var(--muted)",
            borderBottom: tab === t ? "2px solid var(--gold)" : "2px solid transparent",
          }}>
            {t === "timeline" ? "Progress" : t === "messages" ? (
              <>Messages{unread > 0 && <span style={{ marginLeft: 6, background: "#C8A65C", color: "#fff", borderRadius: 999, fontSize: 11, padding: "1px 6px" }}>{unread}</span>}</>
            ) : t === "files" ? "Files" : t === "kyc" ? "Identity (KYC)" : "Payments"}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ padding: "22px" }}>
        {/* TIMELINE */}
        {tab === "timeline" && (
          <div>
            {matter.preliminary_summary && (
              <div style={{ background: "#fdf9ef", border: "1px solid #e8d9a0", borderRadius: 10, padding: "18px 20px", marginBottom: 24 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "#8a6a22", marginBottom: 12, letterSpacing: "0.04em", textTransform: "uppercase" }}>Preliminary Summary</div>
                {matter.preliminary_summary.objective && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>Objective</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{matter.preliminary_summary.objective}</div>
                  </div>
                )}
                {matter.preliminary_summary.recommendation && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>Recommendation</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{matter.preliminary_summary.recommendation}</div>
                  </div>
                )}
                {matter.preliminary_summary.how_we_assist && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>How We Assist</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{matter.preliminary_summary.how_we_assist}</div>
                  </div>
                )}
                {matter.preliminary_summary.expected_timing && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>Expected Timing</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{matter.preliminary_summary.expected_timing}</div>
                  </div>
                )}
                {matter.preliminary_summary.what_happens_next && (
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--ink)", marginBottom: 3 }}>What Happens Next</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{matter.preliminary_summary.what_happens_next}</div>
                  </div>
                )}
                {matter.preliminary_summary.created_at && (
                  <div style={{ fontSize: 11, color: "#bbb", marginTop: 8 }}>Issued {new Date(matter.preliminary_summary.created_at).toLocaleDateString("en-JM", { year: "numeric", month: "long", day: "numeric" })}</div>
                )}
              </div>
            )}
            <PhaseStepper currentPhase={matter.current_phase} />
            {phases.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 14 }}>No milestones set up yet.</p>
            ) : (
              phases.map(phase => {
                const doneCount = phase.items.filter(i => i.status === "done").length;
                const isActive = phase.items.some(i => i.status === "in_progress");
                const pct = Math.round((doneCount / phase.items.length) * 100);
                return (
                  <div key={phase.order} style={{ marginBottom: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{
                          width: 22, height: 22, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center",
                          fontSize: 11, fontWeight: 700,
                          background: pct === 100 ? "#dff0df" : isActive ? "#fdf3d9" : "#f0f0f0",
                          color: pct === 100 ? "#1a4d28" : isActive ? "#C8A65C" : "#aaa",
                        }}>{phase.order}</span>
                        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{phase.name}</span>
                      </div>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>{doneCount}/{phase.items.length}</span>
                    </div>
                    {/* Progress bar */}
                    <div style={{ height: 4, background: "#f0f0f0", borderRadius: 4, marginBottom: 10, overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#1a4d28" : "#C8A65C", borderRadius: 4, transition: "width .4s" }} />
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      {phase.items.map(m => {
                        const dot = MILESTONE_DOT[m.status];
                        return (
                          <div key={m.id} style={{
                            display: "flex", alignItems: "center", gap: 10,
                            padding: "8px 10px", borderRadius: 8,
                            background: m.status === "in_progress" ? "#fffbf0" : "transparent",
                            border: m.status === "in_progress" ? "1px solid #f0e4b0" : "1px solid transparent",
                          }}>
                            <span style={{
                              width: 10, height: 10, borderRadius: "50%", flexShrink: 0,
                              background: dot.bg, border: `2px solid ${dot.color}`,
                            }} />
                            <span style={{
                              fontSize: 13, color: m.status === "done" ? "var(--muted)" : "var(--ink)",
                              textDecoration: m.status === "done" ? "line-through" : "none",
                              flex: 1,
                            }}>{m.name}</span>
                            <span style={{
                              fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6,
                              background: MILESTONE_DOT[m.status]?.bg ?? "#f0f0f0",
                              color: MILESTONE_DOT[m.status]?.color ?? "#888",
                              border: `1px solid ${MILESTONE_DOT[m.status]?.color ?? "#ccc"}22`,
                              whiteSpace: "nowrap", flexShrink: 0,
                            }}>
                              {{ pending: "pending", in_progress: "in progress", done: "done", blocked: "pending" }[m.status] ?? "pending"}
                            </span>
                            {m.status === "done" && m.completed_at && (
                              <span style={{ fontSize: 11, color: "var(--muted)" }}>{fmt(m.completed_at)}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* MESSAGES */}
        {tab === "messages" && (
          <div>
            <div style={{ maxHeight: 380, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              {matter.messages.length === 0 ? (
                <p style={{ color: "var(--muted)", fontSize: 14 }}>No messages yet. Send the firm a message below.</p>
              ) : (
                matter.messages.map(msg => (
                  <div key={msg.id} style={{
                    display: "flex",
                    justifyContent: msg.sender_type === "client" ? "flex-end" : "flex-start",
                  }}>
                    <div style={{
                      maxWidth: "78%",
                      padding: "10px 14px", borderRadius: 12,
                      background: msg.sender_type === "client" ? "var(--gold)" : "#f4f4f0",
                      color: msg.sender_type === "client" ? "#fff" : "var(--ink)",
                      fontSize: 13.5, lineHeight: 1.5,
                    }}>
                      {msg.sender_type === "staff" && (
                        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 4, opacity: .7 }}>
                          {msg.sender_label || "Ferguson Law"}
                        </div>
                      )}
                      <div style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}>{msg.body}</div>
                      <div style={{ fontSize: 10.5, marginTop: 4, opacity: .6, textAlign: "right" }}>
                        {fmtTime(msg.created_at)}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
            {sendError && (
              <div style={{ marginBottom: 8, padding: "8px 12px", borderRadius: 8, background: "#fbeaea", border: "1px solid #eecaca", fontSize: 13, color: "#7a2020" }}>
                {sendError}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
              <textarea
                value={msgText}
                onChange={e => setMsgText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSendMessage(); } }}
                rows={2}
                placeholder="Type a message… (Enter to send)"
                style={{
                  flex: 1, resize: "none", borderRadius: 10, border: "1px solid var(--line)",
                  padding: "10px 12px", fontSize: 13.5, fontFamily: "inherit", outline: "none",
                }}
              />
              <button onClick={onSendMessage} disabled={sending || !msgText.trim()}
                className="btn btn-gold" style={{ fontSize: 13, padding: "10px 18px", height: "auto" }}>
                {sending ? "…" : "Send"}
              </button>
            </div>
          </div>
        )}


        {/* FILES */}
        {tab === "files" && (
          <div>
            <div style={{ marginBottom: 14 }}>
              <input type="file" ref={fileRef} onChange={onUpload} style={{ display: "none" }} />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="btn btn-ghost" style={{ fontSize: 13 }}>
                {uploading ? "Uploading…" : "+ Upload document"}
              </button>
            </div>
            {matter.files.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 14 }}>No files yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {matter.files.map(f => (
                  <a key={f.id} href={f.file_url} target="_blank" rel="noopener"
                    style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "#fafaf8", textDecoration: "none" }}>
                    <span style={{ fontSize: 20 }}>{f.mime_type?.includes("pdf") ? "📄" : f.mime_type?.includes("image") ? "🖼️" : "📎"}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ink)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {f.file_name}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                        {f.uploader_type === "client" ? "You" : "Ferguson Law"} · {fmtTime(f.created_at)}
                        {f.file_size && ` · ${(f.file_size / 1024).toFixed(1)} KB`}
                      </div>
                    </div>
                    <span style={{ fontSize: 12, color: "var(--gold-deep)", fontWeight: 600 }}>↓</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {/* KYC */}
        {tab === "kyc" && (
          <KycTab
            kyc={kyc}
            loading={kycLoading}
            submitting={kycSubmitting}
            error={kycError}
            submitted={kycOk}
            onSubmit={onKycSubmit}
          />
        )}

        {/* PAYMENTS */}
        {tab === "payments" && (
          <div>
            <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 16, lineHeight: 1.55 }}>
              Payments confirmed by Ferguson Law appear here. Contact us on WhatsApp with any payment queries.
            </p>
            {paymentsLoading ? (
              <p style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</p>
            ) : payments.length === 0 ? (
              <p style={{ color: "var(--muted)", fontSize: 14 }}>No payments recorded yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {payments.map(p => {
                  const confirmed = p.status === "confirmed";
                  return (
                    <div key={p.id} style={{ padding: "14px 16px", borderRadius: 12, border: "1px solid var(--line)", background: "#fafaf8" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, flexWrap: "wrap" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: "var(--ink)" }}>
                            JMD {p.amount_jmd.toLocaleString()}
                          </div>
                          <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>
                            {p.kind}{p.method ? ` · ${p.method}` : ""}{p.reference ? ` · Ref: ${p.reference}` : ""}
                          </div>
                        </div>
                        <span style={{
                          padding: "4px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600,
                          background: confirmed ? "#dff0df" : "#f0f0f0",
                          color: confirmed ? "#1a4d28" : "#5a5a5a",
                          border: confirmed ? "1px solid #a5d4a5" : "1px solid #d0d0d0",
                        }}>
                          {confirmed ? "Confirmed" : "Pending"}
                        </span>
                      </div>
                      {confirmed && p.confirmed_at && (
                        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>
                          Confirmed {fmt(p.confirmed_at)}
                          {p.receipt_issued && p.receipt_number && ` · Receipt #${p.receipt_number}`}
                        </div>
                      )}
                      {p.receipt_issued && (
                        <div style={{ marginTop: 8, fontSize: 12.5, color: "#1a4d28", fontWeight: 600 }}>
                          Receipt issued — contact us if you need a PDF copy
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── KycTab ──────────────────────────────────────────────────────────────────

type Director = { name: string; nationality: string; dob: string; role: string };
type BeneficialOwner = { name: string; nationality: string; dob: string; ownership_pct: string; is_pep: boolean; pep_details: string };
type AuthSignatory = { name: string; id_type: string; id_number: string };

function emptyDirector(): Director { return { name: "", nationality: "", dob: "", role: "" }; }
function emptyOwner(): BeneficialOwner { return { name: "", nationality: "", dob: "", ownership_pct: "", is_pep: false, pep_details: "" }; }
function emptySignatory(): AuthSignatory { return { name: "", id_type: "national_id", id_number: "" }; }

function KycTab({ kyc, loading, submitting, error, submitted, onSubmit }: {
  kyc: KycRecord | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  submitted: boolean;
  onSubmit: (fields: Record<string, unknown>) => Promise<void>;
}) {
  const [kycType, setKycType] = useState<"individual" | "entity">(kyc?.kyc_type ?? "individual");

  const [ind, setInd] = useState({
    full_legal_name: kyc?.full_legal_name ?? "",
    date_of_birth: kyc?.date_of_birth ?? "",
    nationality: kyc?.nationality ?? "",
    country_of_residence: kyc?.country_of_residence ?? "",
    occupation: kyc?.occupation ?? "",
    address: kyc?.address ?? "",
    trn: kyc?.trn ?? "",
    id_type: kyc?.id_type ?? "national_id",
    id_number: kyc?.id_number ?? "",
    id_expiry_date: kyc?.id_expiry_date ?? "",
    id2_type: kyc?.id2_type ?? "",
    id2_number: kyc?.id2_number ?? "",
    id2_expiry_date: kyc?.id2_expiry_date ?? "",
    source_of_funds: kyc?.source_of_funds ?? "",
    source_of_wealth: kyc?.source_of_wealth ?? "",
    purpose_of_transaction: kyc?.purpose_of_transaction ?? "",
    is_pep: kyc?.is_pep ?? false,
    pep_details: kyc?.pep_details ?? "",
    aml_declared: kyc?.aml_declared ?? false,
    matter_type: kyc?.matter_type ?? "", email_1: kyc?.email_1 ?? "", email_2: kyc?.email_2 ?? "",
      client_role: kyc?.client_role ?? "", signing_entity_name: kyc?.signing_entity_name ?? "",
      signatory_name: kyc?.signatory_name ?? "", signature_capacity: kyc?.signature_capacity ?? "",
    previous_name: kyc?.previous_name ?? "",
    employer: kyc?.employer ?? "",
    mailing_address: kyc?.mailing_address ?? "",
    phone_1: kyc?.phone_1 ?? "",
    phone_2: kyc?.phone_2 ?? "",
    estimated_transaction_value: kyc?.estimated_transaction_value ?? "",
    funds_country_origin: kyc?.funds_country_origin ?? "",
    third_party_name: kyc?.third_party_name ?? "",
    third_party_relationship: kyc?.third_party_relationship ?? "",
    third_party_reason: kyc?.third_party_reason ?? "",
    beneficial_own_declaration: (kyc?.beneficial_own_declaration ?? "self") as "self" | "other",
  });

  const [ent, setEnt] = useState({
    entity_name: kyc?.entity_name ?? "",
    entity_type: kyc?.entity_type ?? "private_limited",
    entity_registration_number: kyc?.entity_registration_number ?? "",
    entity_date_of_incorporation: kyc?.entity_date_of_incorporation ?? "",
    entity_country_of_incorporation: kyc?.entity_country_of_incorporation ?? "Jamaica",
    entity_registered_address: kyc?.entity_registered_address ?? "",
    entity_principal_address: kyc?.entity_principal_address ?? "",
    entity_nature_of_business: kyc?.entity_nature_of_business ?? "",
    entity_trn: kyc?.entity_trn ?? "",
    source_of_funds: kyc?.source_of_funds ?? "",
    source_of_wealth: kyc?.source_of_wealth ?? "",
    purpose_of_transaction: kyc?.purpose_of_transaction ?? "",
    entity_has_pep_director: kyc?.entity_has_pep_director ?? false,
    entity_pep_details: kyc?.entity_pep_details ?? "",
    aml_declared: kyc?.aml_declared ?? false,
    matter_type: kyc?.matter_type ?? "", entity_email: kyc?.entity_email ?? "",
      chairman_name: kyc?.entity_chairman?.name ?? "", chairman_phone: kyc?.entity_chairman?.phone ?? "", chairman_email: kyc?.entity_chairman?.email ?? "",
      signatory_name: kyc?.signatory_name ?? "", signature_capacity: kyc?.signature_capacity ?? "",
    entity_mailing_address: kyc?.entity_mailing_address ?? "",
    entity_phone: kyc?.entity_phone ?? "",
    entity_principal_contact_name: kyc?.entity_principal_contact?.name ?? "",
    entity_principal_contact_title: kyc?.entity_principal_contact?.title ?? "",
    entity_principal_contact_phone: kyc?.entity_principal_contact?.phone ?? "",
    entity_principal_contact_email: kyc?.entity_principal_contact?.email ?? "",
    estimated_transaction_value: kyc?.estimated_transaction_value ?? "",
    funds_country_origin: kyc?.funds_country_origin ?? "",
    third_party_name: kyc?.third_party_name ?? "",
    third_party_relationship: kyc?.third_party_relationship ?? "",
    third_party_reason: kyc?.third_party_reason ?? "",
    beneficial_own_declaration: (kyc?.beneficial_own_declaration ?? "self") as "self" | "other",
  });
  const [directors, setDirectors] = useState<Director[]>(kyc?.entity_directors?.length ? kyc.entity_directors : [emptyDirector()]);
  const [owners, setOwners] = useState<BeneficialOwner[]>(kyc?.entity_beneficial_owners?.length ? kyc.entity_beneficial_owners : [emptyOwner()]);
  const [signatories, setSignatories] = useState<AuthSignatory[]>(kyc?.entity_authorised_signatories?.length ? kyc.entity_authorised_signatories : [emptySignatory()]);

  useEffect(() => {
    if (!kyc) return;
    setKycType(kyc.kyc_type ?? "individual");
    setInd({
      full_legal_name: kyc.full_legal_name ?? "", date_of_birth: kyc.date_of_birth ?? "",
      nationality: kyc.nationality ?? "", country_of_residence: kyc.country_of_residence ?? "",
      occupation: kyc.occupation ?? "", address: kyc.address ?? "", trn: kyc.trn ?? "",
      id_type: kyc.id_type ?? "national_id", id_number: kyc.id_number ?? "",
      id_expiry_date: kyc.id_expiry_date ?? "", id2_type: kyc.id2_type ?? "",
      id2_number: kyc.id2_number ?? "", id2_expiry_date: kyc.id2_expiry_date ?? "",
      source_of_funds: kyc.source_of_funds ?? "", source_of_wealth: kyc.source_of_wealth ?? "",
      purpose_of_transaction: kyc.purpose_of_transaction ?? "",
      is_pep: kyc.is_pep ?? false, pep_details: kyc.pep_details ?? "",
      aml_declared: kyc.aml_declared ?? false,
      matter_type: kyc.matter_type ?? "", email_1: kyc.email_1 ?? "", email_2: kyc.email_2 ?? "",
      client_role: kyc.client_role ?? "", signing_entity_name: kyc.signing_entity_name ?? "",
      signatory_name: kyc.signatory_name ?? "", signature_capacity: kyc.signature_capacity ?? "",
      previous_name: kyc.previous_name ?? "", employer: kyc.employer ?? "",
      mailing_address: kyc.mailing_address ?? "", phone_1: kyc.phone_1 ?? "",
      phone_2: kyc.phone_2 ?? "", estimated_transaction_value: kyc.estimated_transaction_value ?? "",
      funds_country_origin: kyc.funds_country_origin ?? "",
      third_party_name: kyc.third_party_name ?? "", third_party_relationship: kyc.third_party_relationship ?? "",
      third_party_reason: kyc.third_party_reason ?? "",
      beneficial_own_declaration: (kyc.beneficial_own_declaration ?? "self") as "self" | "other",
    });
    setEnt({
      entity_name: kyc.entity_name ?? "", entity_type: kyc.entity_type ?? "private_limited",
      entity_registration_number: kyc.entity_registration_number ?? "",
      entity_date_of_incorporation: kyc.entity_date_of_incorporation ?? "",
      entity_country_of_incorporation: kyc.entity_country_of_incorporation ?? "Jamaica",
      entity_registered_address: kyc.entity_registered_address ?? "",
      entity_principal_address: kyc.entity_principal_address ?? "",
      entity_nature_of_business: kyc.entity_nature_of_business ?? "",
      entity_trn: kyc.entity_trn ?? "", source_of_funds: kyc.source_of_funds ?? "",
      source_of_wealth: kyc.source_of_wealth ?? "",
      purpose_of_transaction: kyc.purpose_of_transaction ?? "",
      entity_has_pep_director: kyc.entity_has_pep_director ?? false,
      entity_pep_details: kyc.entity_pep_details ?? "",
      aml_declared: kyc.aml_declared ?? false,
      matter_type: kyc.matter_type ?? "", entity_email: kyc.entity_email ?? "",
      chairman_name: kyc.entity_chairman?.name ?? "", chairman_phone: kyc.entity_chairman?.phone ?? "", chairman_email: kyc.entity_chairman?.email ?? "",
      signatory_name: kyc.signatory_name ?? "", signature_capacity: kyc.signature_capacity ?? "",
      entity_mailing_address: kyc.entity_mailing_address ?? "",
      entity_phone: kyc.entity_phone ?? "",
      entity_principal_contact_name: kyc.entity_principal_contact?.name ?? "",
      entity_principal_contact_title: kyc.entity_principal_contact?.title ?? "",
      entity_principal_contact_phone: kyc.entity_principal_contact?.phone ?? "",
      entity_principal_contact_email: kyc.entity_principal_contact?.email ?? "",
      estimated_transaction_value: kyc.estimated_transaction_value ?? "",
      funds_country_origin: kyc.funds_country_origin ?? "",
      third_party_name: kyc.third_party_name ?? "", third_party_relationship: kyc.third_party_relationship ?? "",
      third_party_reason: kyc.third_party_reason ?? "",
      beneficial_own_declaration: (kyc.beneficial_own_declaration ?? "self") as "self" | "other",
    });
    if (kyc.entity_directors?.length) setDirectors(kyc.entity_directors);
    if (kyc.entity_beneficial_owners?.length) setOwners(kyc.entity_beneficial_owners);
    if (kyc.entity_authorised_signatories?.length) setSignatories(kyc.entity_authorised_signatories);
  }, [kyc]);

  const [glc, setGlc] = useState<Record<string, string>>(kyc?.glc_details ?? {});
  const [glcFiles, setGlcFiles] = useState<Record<string, File | undefined>>({});
  useEffect(() => { setGlc(kyc?.glc_details ?? {}); }, [kyc]);
  const setI = (k: string, v: string | boolean) => setInd(f => ({ ...f, [k]: v }));
  const setE = (k: string, v: string | boolean) => setEnt(f => ({ ...f, [k]: v }));

  if (loading) return <p style={{ color: "var(--muted)", fontSize: 14 }}>Loading...</p>;

  const isApproved = kyc?.status === "approved";
  const isSubmitted = kyc?.status === "submitted";

  const statusBanner = isApproved ? (
    <div style={{ marginBottom: 18, padding: "10px 14px", borderRadius: 10, background: "#dff0df", border: "1px solid #a5d4a5", fontSize: 13.5, color: "#1a4d28", fontWeight: 600 }}>
      Your identity has been verified. No further action needed.
    </div>
  ) : isSubmitted ? (
    <div style={{ marginBottom: 18, padding: "10px 14px", borderRadius: 10, background: "#fdf3d9", border: "1px solid #f0e4b0", fontSize: 13.5, color: "#5a5200" }}>
      Your KYC information has been submitted and is under review.
    </div>
  ) : kyc?.status === "flagged" ? (
    <div style={{ marginBottom: 18, padding: "10px 14px", borderRadius: 10, background: "#fbeaea", border: "1px solid #eecaca", fontSize: 13.5, color: "#7a2020" }}>
      Your submission was flagged.{kyc.reviewer_notes ? ` Note: ${kyc.reviewer_notes}` : " Please update and resubmit."}
    </div>
  ) : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (kycType === "individual") {
      await onSubmit({ ...ind, ...glcFiles, glc_details: JSON.stringify(glc), kyc_type: "individual" });
    } else {
      await onSubmit({
        ...ent, ...glcFiles, glc_details: JSON.stringify(glc), kyc_type: "entity",
        entity_principal_contact: JSON.stringify({ name: ent.entity_principal_contact_name, title: ent.entity_principal_contact_title, phone: ent.entity_principal_contact_phone, email: ent.entity_principal_contact_email }),
        entity_chairman: JSON.stringify({ name: ent.chairman_name, phone: ent.chairman_phone, email: ent.chairman_email }),
        entity_directors: JSON.stringify(directors),
        entity_beneficial_owners: JSON.stringify(owners),
        entity_authorised_signatories: JSON.stringify(signatories),
      });
    }
  }

  const toggleStyle = (active: boolean) => ({
    flex: 1, padding: "9px 14px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700,
    fontSize: 13.5, background: active ? "#1B4D32" : "#f4f0e8", color: active ? "#C8A65C" : "#69736d",
    transition: "background .2s, color .2s",
  } as React.CSSProperties);

  const inpStyle: React.CSSProperties = {
    width: "100%", padding: "9px 10px", borderRadius: 8, border: "1px solid var(--line)",
    fontSize: 14, background: "#fff", boxSizing: "border-box",
  };
  const selStyle: React.CSSProperties = { ...inpStyle };
  const taStyle: React.CSSProperties = { ...inpStyle, resize: "vertical", fontFamily: "inherit" };

  const sofOptions = kycType === "individual" ? [
    "Employment income / Personal savings", "Mortgage / Bank financing", "Sale of property or other assets",
    "Inheritance / Gift", "Investment income", "Other",
  ] : [
    "Business income / Profits", "Mortgage / Bank financing", "Sale of property or other assets",
    "Investment income", "Other",
  ];
  const textField = (label: string, value: string, set: (v: string) => void, type = "text") => (
    <KycField label={label}><input type={type} style={inpStyle} value={value} onChange={e => set(e.target.value)} /></KycField>
  );
  const fundsFields = (v: { estimated_transaction_value: string; funds_country_origin: string }, set: (k: string, val: string) => void) => (
    <>
      {textField("Estimated transaction value", v.estimated_transaction_value, x => set("estimated_transaction_value", x))}
      {textField("Country from which funds will originate", v.funds_country_origin, x => set("funds_country_origin", x))}
    </>
  );

  function addRow<T>(setter: React.Dispatch<React.SetStateAction<T[]>>, empty: T) {
    setter(prev => [...prev, { ...empty }]);
  }
  function removeRow<T>(setter: React.Dispatch<React.SetStateAction<T[]>>, idx: number) {
    setter(prev => prev.filter((_, i) => i !== idx));
  }
  function updateRow<T>(setter: React.Dispatch<React.SetStateAction<T[]>>, idx: number, key: keyof T, val: string | boolean) {
    setter(prev => prev.map((row, i) => i === idx ? { ...row, [key]: val } : row));
  }

  return (
    <div>
      <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 16, lineHeight: 1.6 }}>
        Ferguson Law is required by law to verify the identity of all clients (KYC / AML). Please complete the form accurately. This is linked to your account and only needs to be submitted once.
      </p>

      {!isApproved && (
        <div style={{ display: "flex", gap: 6, background: "#f4f0e8", padding: 5, borderRadius: 10, marginBottom: 20, border: "1px solid var(--line)" }}>
          <button type="button" style={toggleStyle(kycType === "individual")} onClick={() => setKycType("individual")}>Individual</button>
          <button type="button" style={toggleStyle(kycType === "entity")} onClick={() => setKycType("entity")}>Entity / Company</button>
        </div>
      )}

      {statusBanner}
      {submitted && (
        <div style={{ marginBottom: 16, padding: "10px 14px", borderRadius: 10, background: "#dff0df", border: "1px solid #a5d4a5", fontSize: 13.5, color: "#1a4d28", fontWeight: 600 }}>
          KYC submitted successfully. Ferguson Law will review your information shortly.
        </div>
      )}
      {error && (
        <div style={{ marginBottom: 14, padding: "8px 12px", borderRadius: 8, background: "#fbeaea", border: "1px solid #eecaca", fontSize: 13, color: "#7a2020" }}>
          {error}
        </div>
      )}

      {!isApproved && (
        <form onSubmit={handleSubmit} noValidate>
          {kycType === "individual" && (
            <div style={{ display: "grid", gap: 14 }}>
              <KycSection label="A. Personal Information">
                <KycField label="Full legal name (as on ID)">
                  <input style={inpStyle} value={ind.full_legal_name} onChange={e => setI("full_legal_name", e.target.value)} required placeholder="e.g. Jane Mary Smith" />
                </KycField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Date of birth">
                    <input type="date" style={inpStyle} value={ind.date_of_birth} onChange={e => setI("date_of_birth", e.target.value)} required />
                  </KycField>
                  <KycField label="Nationality">
                    <input style={inpStyle} value={ind.nationality} onChange={e => setI("nationality", e.target.value)} placeholder="e.g. Jamaican" />
                  </KycField>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Country of residence">
                    <input style={inpStyle} value={ind.country_of_residence} onChange={e => setI("country_of_residence", e.target.value)} placeholder="e.g. Jamaica" />
                  </KycField>
                  <KycField label="Occupation">
                    <input style={inpStyle} value={ind.occupation} onChange={e => setI("occupation", e.target.value)} placeholder="e.g. Attorney, Teacher" />
                  </KycField>
                </div>
                <KycField label="Residential address">
                  <textarea rows={2} style={taStyle} value={ind.address} onChange={e => setI("address", e.target.value)} placeholder="Full street address, parish" />
                </KycField>
                {textField("Previous name, if applicable", ind.previous_name, v => setI("previous_name", v))}
                {textField("Employer", ind.employer, v => setI("employer", v))}
                {textField("Mailing address (if different)", ind.mailing_address, v => setI("mailing_address", v))}
                {textField("Phone 1", ind.phone_1, v => setI("phone_1", v), "tel")}
                {textField("Phone 2", ind.phone_2, v => setI("phone_2", v), "tel")}
                {textField("Email 1", ind.email_1, v => setI("email_1", v), "email")}
                {textField("Email 2", ind.email_2, v => setI("email_2", v), "email")}
                {textField("Matter type", ind.matter_type, v => setI("matter_type", v))}
                {textField("Your role in the matter", ind.client_role, v => setI("client_role", v))}
                <KycField label="TRN (Tax Registration Number)">
                  <input style={inpStyle} value={ind.trn} onChange={e => setI("trn", e.target.value)} placeholder="000-000-000" />
                </KycField>
              </KycSection>

              <KycSection label="B. Identity Document - Primary">
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="ID type">
                    <select style={selStyle} value={ind.id_type} onChange={e => setI("id_type", e.target.value)}>
                      <option value="national_id">National ID</option>
                      <option value="passport">Passport</option>
                      <option value="drivers_license">Driver&apos;s Licence</option>
                    </select>
                  </KycField>
                  <KycField label="ID number">
                    <input style={inpStyle} value={ind.id_number} onChange={e => setI("id_number", e.target.value)} required placeholder="As printed on ID" />
                  </KycField>
                </div>
                <KycField label="Expiry date">
                  <input type="date" style={inpStyle} value={ind.id_expiry_date} onChange={e => setI("id_expiry_date", e.target.value)} />
                </KycField>
                <KycField label="Upload a copy of your primary ID (photo or PDF)">
                  <input type="file" accept="image/*,.pdf"
                    onChange={e => setI("id_doc_file", e.target.files?.[0] as unknown as string)}
                    style={{ fontSize: 13, padding: "6px 0" }} />
                  {kyc?.id_doc_url && <a href={kyc.id_doc_url} target="_blank" rel="noopener" style={{ fontSize: 12, color: "var(--gold-deep)" }}>Previously uploaded</a>}
                </KycField>
              </KycSection>

              <KycSection label="C. Identity Document - Secondary (Enhanced Due Diligence)">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  A second form of ID may be required for high-value or complex matters. Leave blank if not applicable.
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Second ID type">
                    <select style={selStyle} value={ind.id2_type} onChange={e => setI("id2_type", e.target.value)}>
                      <option value="">Not applicable</option>
                      <option value="passport">Passport</option>
                      <option value="national_id">National ID</option>
                      <option value="drivers_license">Driver&apos;s Licence</option>
                      <option value="voter_id">Voter ID</option>
                      <option value="utility_bill">Utility Bill (address proof)</option>
                      <option value="bank_statement">Bank Statement (address proof)</option>
                    </select>
                  </KycField>
                  <KycField label="Second ID number">
                    <input style={inpStyle} value={ind.id2_number} onChange={e => setI("id2_number", e.target.value)} placeholder="If applicable" />
                  </KycField>
                </div>
                {ind.id2_type && ind.id2_type !== "" && (
                  <>
                    <KycField label="Second ID expiry date">
                      <input type="date" style={inpStyle} value={ind.id2_expiry_date} onChange={e => setI("id2_expiry_date", e.target.value)} />
                    </KycField>
                    <KycField label="Upload second ID (photo or PDF)">
                      <input type="file" accept="image/*,.pdf"
                        onChange={e => setI("id2_doc_file", e.target.files?.[0] as unknown as string)}
                        style={{ fontSize: 13, padding: "6px 0" }} />
                      {kyc?.id2_doc_url && <a href={kyc.id2_doc_url} target="_blank" rel="noopener" style={{ fontSize: 12, color: "var(--gold-deep)" }}>Previously uploaded</a>}
                    </KycField>
                  </>
                )}
              </KycSection>

              <KycSection label="D. Source of Funds &amp; Wealth">
                <KycField label="Source of funds (funds used in this specific transaction)">
                  <select style={selStyle} value={ind.source_of_funds} onChange={e => setI("source_of_funds", e.target.value)}>
                    <option value="">Select...</option>
                    {sofOptions.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </KycField>
                {fundsFields(ind, setI)}
                <KycField label="Source of wealth (how your overall assets were accumulated)">
                  <input style={inpStyle} value={ind.source_of_wealth} onChange={e => setI("source_of_wealth", e.target.value)} placeholder="e.g. 20 years of employment, family business, property portfolio" />
                </KycField>
                <KycField label="Purpose of this transaction / matter">
                  <input style={inpStyle} value={ind.purpose_of_transaction} onChange={e => setI("purpose_of_transaction", e.target.value)} placeholder="e.g. Purchase of residential property, estate planning" />
                </KycField>
              </KycSection>

              <KycSection label="Beneficial Ownership &amp; Third-Party Funds">
                <label style={{ display: "flex", gap: 8, fontSize: 13 }}>
                  <input type="radio" checked={ind.beneficial_own_declaration === "self"} onChange={() => setI("beneficial_own_declaration", "self")} />
                  I am acting on my own behalf and for my own benefit.
                </label>
                <label style={{ display: "flex", gap: 8, fontSize: 13 }}>
                  <input type="radio" checked={ind.beneficial_own_declaration === "other"} onChange={() => setI("beneficial_own_declaration", "other")} />
                  I am acting on behalf of another individual or entity.
                </label>
                {textField("Name of third party providing funds (if any)", ind.third_party_name, v => setI("third_party_name", v))}
                {textField("Relationship to you", ind.third_party_relationship, v => setI("third_party_relationship", v))}
                {textField("Reason for third-party funding", ind.third_party_reason, v => setI("third_party_reason", v))}
              </KycSection>

              <KycSection label="E. Politically Exposed Person (PEP) Declaration">
                <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={ind.is_pep} onChange={e => setI("is_pep", e.target.checked)}
                    style={{ marginTop: 3, flexShrink: 0, accentColor: "var(--gold)", width: 16, height: 16 }} />
                  <span style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.55 }}>
                    I am, or a close relative or close associate of mine is or has at any time been, a Politically Exposed Person (PEP): a Head of State or Government, member of Parliament, Minister, member of the judiciary, military officer above the rank of captain, Assistant Commissioner of Police or higher, Permanent Secretary, Chief Technical Director, chief officer of a Ministry, department, executive agency or statutory body, director or chief executive of a government-controlled company, political party official, or senior manager of an international organisation.
                  </span>
                </label>
                {ind.is_pep && (
                  <KycField label="PEP details (describe the role or relationship)">
                    <textarea rows={3} style={taStyle} value={ind.pep_details} onChange={e => setI("pep_details", e.target.value)}
                      required placeholder="e.g. Former Minister of Finance 2018-2022; father is a sitting Member of Parliament" />
                  </KycField>
                )}
              </KycSection>
            </div>
          )}

          {kycType === "entity" && (
            <div style={{ display: "grid", gap: 14 }}>
              <KycSection label="A. Entity Registration Details">
                <KycField label="Registered entity / company name">
                  <input style={inpStyle} value={ent.entity_name} onChange={e => setE("entity_name", e.target.value)} required placeholder="As registered with Companies Office of Jamaica" />
                </KycField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Entity type">
                    <select style={selStyle} value={ent.entity_type} onChange={e => setE("entity_type", e.target.value)}>
                      <option value="private_limited">Incorporated for-profit</option>
                      <option value="ngo">Incorporated not-for-profit</option>
                      <option value="unincorporated">Unincorporated (Association / Club / Church / School)</option>
                      <option value="partnership">Partnership</option>
                      <option value="sole_trader">Sole Trader</option>
                      <option value="other">Other</option>
                    </select>
                  </KycField>
                  <KycField label="Registration number (COJ)">
                    <input style={inpStyle} value={ent.entity_registration_number} onChange={e => setE("entity_registration_number", e.target.value)} required placeholder="e.g. 123456789" />
                  </KycField>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Date of incorporation">
                    <input type="date" style={inpStyle} value={ent.entity_date_of_incorporation} onChange={e => setE("entity_date_of_incorporation", e.target.value)} />
                  </KycField>
                  <KycField label="Country of incorporation">
                    <input style={inpStyle} value={ent.entity_country_of_incorporation} onChange={e => setE("entity_country_of_incorporation", e.target.value)} placeholder="e.g. Jamaica" />
                  </KycField>
                </div>
                <KycField label="Registered address">
                  <textarea rows={2} style={taStyle} value={ent.entity_registered_address} onChange={e => setE("entity_registered_address", e.target.value)} placeholder="As per Companies Office registration" />
                </KycField>
                <KycField label="Principal place of business (if different)">
                  <textarea rows={2} style={taStyle} value={ent.entity_principal_address} onChange={e => setE("entity_principal_address", e.target.value)} placeholder="Leave blank if same as registered address" />
                </KycField>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <KycField label="Nature of business / industry">
                    <input style={inpStyle} value={ent.entity_nature_of_business} onChange={e => setE("entity_nature_of_business", e.target.value)} placeholder="e.g. Real estate development, Import/Export" />
                  </KycField>
                  <KycField label="Company TRN">
                    <input style={inpStyle} value={ent.entity_trn} onChange={e => setE("entity_trn", e.target.value)} placeholder="000-000-000" />
                  </KycField>
                </div>
              </KycSection>

              <KycSection label="Contacts &amp; Matter">
                {textField("Mailing address (if different)", ent.entity_mailing_address, v => setE("entity_mailing_address", v))}
                {textField("Telephone", ent.entity_phone, v => setE("entity_phone", v), "tel")}
                {textField("Email", ent.entity_email, v => setE("entity_email", v), "email")}
                {textField("Matter type", ent.matter_type, v => setE("matter_type", v))}
                {textField("Principal contact name", ent.entity_principal_contact_name, v => setE("entity_principal_contact_name", v))}
                {textField("Principal contact title / role", ent.entity_principal_contact_title, v => setE("entity_principal_contact_title", v))}
                {textField("Principal contact phone", ent.entity_principal_contact_phone, v => setE("entity_principal_contact_phone", v), "tel")}
                {textField("Principal contact email", ent.entity_principal_contact_email, v => setE("entity_principal_contact_email", v), "email")}
                {textField("Director / Chairman name", ent.chairman_name, v => setE("chairman_name", v))}
                {textField("Director / Chairman phone", ent.chairman_phone, v => setE("chairman_phone", v), "tel")}
                {textField("Director / Chairman email", ent.chairman_email, v => setE("chairman_email", v), "email")}
              </KycSection>

              <KycSection label="B. Directors">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  List all current directors. Provide full name, nationality, and date of birth at minimum.
                </p>
                {directors.map((d, i) => (
                  <div key={i} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "#fafaf8", marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--gold-deep)", textTransform: "uppercase", letterSpacing: ".08em" }}>Director {i + 1}</span>
                      {directors.length > 1 && (
                        <button type="button" onClick={() => removeRow(setDirectors, i)} style={{ background: "none", border: "none", color: "#7a2020", fontSize: 12, cursor: "pointer" }}>Remove</button>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <KycField label="Full name"><input style={inpStyle} value={d.name} onChange={e => updateRow(setDirectors, i, "name", e.target.value)} placeholder="Full legal name" /></KycField>
                      <KycField label="Nationality"><input style={inpStyle} value={d.nationality} onChange={e => updateRow(setDirectors, i, "nationality", e.target.value)} placeholder="e.g. Jamaican" /></KycField>
                      <KycField label="Date of birth"><input type="date" style={inpStyle} value={d.dob} onChange={e => updateRow(setDirectors, i, "dob", e.target.value)} /></KycField>
                      <KycField label="Role / title"><input style={inpStyle} value={d.role} onChange={e => updateRow(setDirectors, i, "role", e.target.value)} placeholder="e.g. CEO, Director" /></KycField>
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => addRow(setDirectors, emptyDirector())}
                  style={{ background: "none", border: "1px solid var(--line)", borderRadius: 8, padding: "7px 14px", fontSize: 12.5, cursor: "pointer", color: "var(--gold-deep)", fontWeight: 600 }}>
                  + Add director
                </button>
              </KycSection>

              <KycSection label="C. Beneficial Owners (10% or more)">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.55 }}>
                  Under the FATF Recommendations and Jamaica&apos;s Proceeds of Crime Act, Ferguson Law is required to identify all individuals who ultimately own or control 10% or more of this entity.
                </p>
                {owners.map((o, i) => (
                  <div key={i} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "#fafaf8", marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--gold-deep)", textTransform: "uppercase", letterSpacing: ".08em" }}>Beneficial Owner {i + 1}</span>
                      {owners.length > 1 && (
                        <button type="button" onClick={() => removeRow(setOwners, i)} style={{ background: "none", border: "none", color: "#7a2020", fontSize: 12, cursor: "pointer" }}>Remove</button>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      <KycField label="Full name"><input style={inpStyle} value={o.name} onChange={e => updateRow(setOwners, i, "name", e.target.value)} placeholder="Full legal name" /></KycField>
                      <KycField label="Nationality"><input style={inpStyle} value={o.nationality} onChange={e => updateRow(setOwners, i, "nationality", e.target.value)} placeholder="e.g. Jamaican" /></KycField>
                      <KycField label="Date of birth"><input type="date" style={inpStyle} value={o.dob} onChange={e => updateRow(setOwners, i, "dob", e.target.value)} /></KycField>
                      <KycField label="Ownership %"><input style={inpStyle} value={o.ownership_pct} onChange={e => updateRow(setOwners, i, "ownership_pct", e.target.value)} placeholder="e.g. 50" type="number" min="25" max="100" /></KycField>
                    </div>
                    <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer", marginTop: 10 }}>
                      <input type="checkbox" checked={o.is_pep} onChange={e => updateRow(setOwners, i, "is_pep", e.target.checked)}
                        style={{ marginTop: 3, flexShrink: 0, accentColor: "var(--gold)", width: 15, height: 15 }} />
                      <span style={{ fontSize: 12.5, color: "var(--text)", lineHeight: 1.5 }}>This person is or has been a Politically Exposed Person (PEP)</span>
                    </label>
                    {o.is_pep && (
                      <KycField label="PEP details">
                        <textarea rows={2} style={{ ...taStyle, marginTop: 8 }} value={o.pep_details} onChange={e => updateRow(setOwners, i, "pep_details", e.target.value)} placeholder="Describe the public role or relationship" />
                      </KycField>
                    )}
                  </div>
                ))}
                <button type="button" onClick={() => addRow(setOwners, emptyOwner())}
                  style={{ background: "none", border: "1px solid var(--line)", borderRadius: 8, padding: "7px 14px", fontSize: 12.5, cursor: "pointer", color: "var(--gold-deep)", fontWeight: 600 }}>
                  + Add beneficial owner
                </button>
              </KycSection>

              <KycSection label="D. Authorised Signatories">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  Persons authorised to sign on behalf of the entity in this matter.
                </p>
                {signatories.map((s, i) => (
                  <div key={i} style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid var(--line)", background: "#fafaf8", marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: "var(--gold-deep)", textTransform: "uppercase", letterSpacing: ".08em" }}>Signatory {i + 1}</span>
                      {signatories.length > 1 && (
                        <button type="button" onClick={() => removeRow(setSignatories, i)} style={{ background: "none", border: "none", color: "#7a2020", fontSize: 12, cursor: "pointer" }}>Remove</button>
                      )}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                      <KycField label="Full name"><input style={inpStyle} value={s.name} onChange={e => updateRow(setSignatories, i, "name", e.target.value)} placeholder="Full legal name" /></KycField>
                      <KycField label="ID type">
                        <select style={selStyle} value={s.id_type} onChange={e => updateRow(setSignatories, i, "id_type", e.target.value)}>
                          <option value="national_id">National ID</option>
                          <option value="passport">Passport</option>
                          <option value="drivers_license">Driver&apos;s Licence</option>
                        </select>
                      </KycField>
                      <KycField label="ID number"><input style={inpStyle} value={s.id_number} onChange={e => updateRow(setSignatories, i, "id_number", e.target.value)} placeholder="As on ID" /></KycField>
                    </div>
                  </div>
                ))}
                <button type="button" onClick={() => addRow(setSignatories, emptySignatory())}
                  style={{ background: "none", border: "1px solid var(--line)", borderRadius: 8, padding: "7px 14px", fontSize: 12.5, cursor: "pointer", color: "var(--gold-deep)", fontWeight: 600 }}>
                  + Add signatory
                </button>
              </KycSection>

              <KycSection label="E. Source of Funds &amp; Wealth">
                <KycField label="Source of funds (funds used in this specific transaction)">
                  <select style={selStyle} value={ent.source_of_funds} onChange={e => setE("source_of_funds", e.target.value)}>
                    <option value="">Select...</option>
                    {sofOptions.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </KycField>
                {fundsFields(ent, setE)}
                <KycField label="Source of wealth (how the entity&apos;s overall assets were accumulated)">
                  <input style={inpStyle} value={ent.source_of_wealth} onChange={e => setE("source_of_wealth", e.target.value)} placeholder="e.g. 10 years of commercial operations, sale of real estate portfolio" />
                </KycField>
                <KycField label="Purpose of this transaction / matter">
                  <input style={inpStyle} value={ent.purpose_of_transaction} onChange={e => setE("purpose_of_transaction", e.target.value)} placeholder="e.g. Acquisition of commercial property, company formation" />
                </KycField>
              </KycSection>

              <KycSection label="F. PEP Declaration (Entity)">
                <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
                  <input type="checkbox" checked={ent.entity_has_pep_director} onChange={e => setE("entity_has_pep_director", e.target.checked)}
                    style={{ marginTop: 3, flexShrink: 0, accentColor: "var(--gold)", width: 16, height: 16 }} />
                  <span style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.55 }}>
                    One or more directors, beneficial owners, or authorised signatories of this entity is, or has at any time been, a Politically Exposed Person (PEP), or is a close relative or close associate of one.
                  </span>
                </label>
                {ent.entity_has_pep_director && (
                  <KycField label="PEP details (name(s) and relevant role or relationship)">
                    <textarea rows={3} style={taStyle} value={ent.entity_pep_details} onChange={e => setE("entity_pep_details", e.target.value)}
                      required placeholder="e.g. John Smith (Director) - former Minister of Finance; Jane Brown (Beneficial Owner) - spouse of sitting Member of Parliament" />
                  </KycField>
                )}
              </KycSection>

              <KycSection label="G. Third Party &amp; Beneficial Ownership">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  Confirm beneficial ownership and declare any third-party arrangement.
                </p>
                <KycField label="Are the funds/assets in this matter beneficially owned by the entity itself?">
                  <div style={{ display: "flex", gap: 20, marginTop: 4 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer", fontSize: 13 }}>
                      <input type="radio" name="ent_beneficial_own" value="self"
                        checked={ent.beneficial_own_declaration === "self"}
                        onChange={() => setE("beneficial_own_declaration", "self")}
                        style={{ accentColor: "var(--gold)" }} />
                      Yes — the entity is the beneficial owner
                    </label>
                    <label style={{ display: "flex", alignItems: "center", gap: 7, cursor: "pointer", fontSize: 13 }}>
                      <input type="radio" name="ent_beneficial_own" value="other"
                        checked={ent.beneficial_own_declaration === "other"}
                        onChange={() => setE("beneficial_own_declaration", "other")}
                        style={{ accentColor: "var(--gold)" }} />
                      No — acting on behalf of another
                    </label>
                  </div>
                </KycField>
                {ent.beneficial_own_declaration === "other" && (
                  <>
                    <KycField label="Third party full name">
                      <input style={inpStyle} value={ent.third_party_name} onChange={e => setE("third_party_name", e.target.value)} placeholder="Full legal name of beneficial owner" />
                    </KycField>
                    <KycField label="Relationship to third party">
                      <input style={inpStyle} value={ent.third_party_relationship} onChange={e => setE("third_party_relationship", e.target.value)} placeholder="e.g. Principal, Ultimate Beneficial Owner" />
                    </KycField>
                    <KycField label="Reason for acting on their behalf">
                      <textarea rows={2} style={taStyle} value={ent.third_party_reason} onChange={e => setE("third_party_reason", e.target.value)} placeholder="Briefly explain the arrangement" />
                    </KycField>
                  </>
                )}
              </KycSection>

              <KycSection label="H. Corporate Resolution / Board Minutes">
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 10, lineHeight: 1.5 }}>
                  Upload a signed board resolution or minutes authorising this transaction and the named signatories.
                </p>
                <input type="file" accept="image/*,.pdf"
                  onChange={e => setE("entity_resolution_file", e.target.files?.[0] as unknown as string)}
                  style={{ fontSize: 13, padding: "6px 0" }} />
                {kyc?.entity_resolution_url && (
                  <a href={kyc.entity_resolution_url} target="_blank" rel="noopener" style={{ fontSize: 12, color: "var(--gold-deep)" }}>Previously uploaded</a>
                )}
              </KycSection>
            </div>
          )}

          <GlcDetails
            entity={kycType === "entity"} values={glc} inputStyle={inpStyle} proofUrl={kyc?.proof_of_address_url}
            onChange={(k, v) => setGlc(g => ({ ...g, [k]: v }))}
            onFile={(k, f) => setGlcFiles(x => ({ ...x, [k]: f }))}
          />

          <div style={{ marginTop: 20 }}>
            <KycDeclaration entity={kycType === "entity"} />
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
              <input type="checkbox" required
                checked={kycType === "individual" ? ind.aml_declared : ent.aml_declared}
                onChange={e => kycType === "individual" ? setI("aml_declared", e.target.checked) : setE("aml_declared", e.target.checked)}
                style={{ marginTop: 3, flexShrink: 0, accentColor: "var(--gold)", width: 16, height: 16 }} />
              <span style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.55 }}>
                {kycType === "individual" ? "I have read and confirm the declaration above." : "We have read and confirm the declaration above."}
              </span>
            </label>
          </div>

          <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
            {textField("Signature (type your full name)", kycType === "individual" ? ind.signatory_name : ent.signatory_name, v => kycType === "individual" ? setI("signatory_name", v) : setE("signatory_name", v))}
            {textField(kycType === "individual" ? "Capacity / authority (only if signing for an entity)" : "Capacity / authority", kycType === "individual" ? ind.signature_capacity : ent.signature_capacity, v => kycType === "individual" ? setI("signature_capacity", v) : setE("signature_capacity", v))}
            {kycType === "individual" && textField("Entity name (only if signing for an entity)", ind.signing_entity_name, v => setI("signing_entity_name", v))}
          </div>

          <button type="submit" disabled={submitting} className="btn btn-gold" style={{ marginTop: 20, width: "100%" }}>
            {submitting ? "Submitting..." : isSubmitted ? "Re-submit KYC" : "Submit KYC"}
          </button>
        </form>
      )}
    </div>
  );
}

function KycSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: "16px 18px", borderRadius: 12, border: "1px solid var(--line)", background: "#fafaf8" }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--gold-deep)", marginBottom: 14, paddingBottom: 8, borderBottom: "1px solid var(--line)" }} dangerouslySetInnerHTML={{ __html: label }} />
      <div style={{ display: "grid", gap: 12 }}>{children}</div>
    </div>
  );
}

function KycField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="dform-field" style={{ margin: 0 }}>
      <label style={{ fontSize: 12.5, fontWeight: 700, color: "var(--ink)", display: "block", marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}


