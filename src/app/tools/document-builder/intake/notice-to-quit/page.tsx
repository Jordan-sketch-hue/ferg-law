"use client";

import Link from "next/link";
import Nav from "@/components/site/Nav";
import { useState } from "react";

const questions = [
  ["landlord", "Who is giving the notice?", "Landlord or owner name"],
  ["tenant", "Who is the notice for?", "Tenant name"],
  ["address", "Which property is involved?", "Full property address"],
  ["reason", "What is the reason for the notice?", "Explain the situation in plain language"],
] as const;

export default function NoticeToQuitPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ landlord: "", tenant: "", address: "", reason: "" });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [matterId, setMatterId] = useState("");

  const current = questions[step];
  const value = form[current[0]];
  const canContinue = value.trim().length > 0;

  async function save() {
    setBusy(true);
    setStatus("");
    const response = await fetch("/api/tools/document-builder/matters", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ intake: form }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setStatus(data.error || "Unable to save this intake.");
      return;
    }
    setMatterId(data.intake?.matter_id || "");
    setStatus("Draft saved. Your matter is ready for the next review step.");
  }

  return (
    <>
      <Nav />
      <main style={{ minHeight: "70vh", background: "var(--paper, #f7f3ed)", padding: "clamp(3rem, 8vw, 6rem) 1.5rem" }}>
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <Link href="/tools/document-builder/catalogue" style={{ color: "#8a6420", fontWeight: 700, textDecoration: "none" }}>← Document routes</Link>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(220px, .8fr) minmax(0, 1.2fr)", gap: "1rem", marginTop: "2rem" }}>
          <aside style={{ background: "#10211c", color: "#fff", borderRadius: 16, padding: "clamp(1.4rem, 4vw, 2.4rem)" }}>
            <span style={{ color: "#c9a86a", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>Guided intake · Jamaica</span>
            <h1 style={{ fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(2rem, 5vw, 3.5rem)", lineHeight: 1.05, margin: ".8rem 0 1rem" }}>Start with the facts.</h1>
            <p style={{ color: "rgba(255,255,255,.75)", lineHeight: 1.65 }}>Answer one question at a time. Your draft stays in the Ferguson Law matter system until the required review steps are complete.</p>
            <ol style={{ listStyle: "none", padding: 0, marginTop: "2rem" }}>
              {questions.map((question, index) => <li key={question[0]} style={{ padding: ".65rem 0", color: index === step ? "#c9a86a" : index < step ? "#fff" : "rgba(255,255,255,.5)", fontWeight: index === step ? 700 : 500 }}>{String(index + 1).padStart(2, "0")} · {question[2]}</li>)}
            </ol>
          </aside>
          <section style={{ background: "#fff", border: "1px solid #e7e1d6", borderRadius: 16, padding: "clamp(1.4rem, 4vw, 2.4rem)" }}>
            <span style={{ color: "#8a6420", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>Step {String(step + 1).padStart(2, "0")} of 04</span>
            <h2 style={{ color: "#10211c", fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(1.7rem, 4vw, 2.5rem)", margin: ".7rem 0 .5rem" }}>{current[1]}</h2>
            <p style={{ color: "#69736d", marginTop: 0 }}>{current[2]}</p>
            {current[0] === "address" || current[0] === "reason" ? <textarea rows={6} autoFocus value={value} onChange={(event) => setForm({ ...form, [current[0]]: event.target.value })} placeholder="Type your answer here…" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #d9d1c5", borderRadius: 10, padding: 12, font: "inherit", resize: "vertical" }} /> : <input autoFocus value={value} onChange={(event) => setForm({ ...form, [current[0]]: event.target.value })} placeholder="Type your answer here…" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #d9d1c5", borderRadius: 10, padding: 12, font: "inherit" }} />}
            <div style={{ display: "flex", gap: ".7rem", justifyContent: "space-between", marginTop: "1rem" }}>
              {step > 0 ? <button onClick={() => setStep(step - 1)} style={{ padding: "11px 16px", borderRadius: 9, border: "1px solid #d9d1c5", background: "#fff" }}>Back</button> : <span />}
              {step < questions.length - 1 ? <button disabled={!canContinue} onClick={() => setStep(step + 1)} style={{ padding: "11px 16px", borderRadius: 9, border: 0, background: canContinue ? "#10211c" : "#b8b8b8", color: "#fff", fontWeight: 700 }}>Continue</button> : <button disabled={!canContinue || busy || Boolean(matterId)} onClick={save} style={{ padding: "11px 16px", borderRadius: 9, border: 0, background: canContinue && !busy && !matterId ? "#c9a86a" : "#b8b8b8", color: "#10211c", fontWeight: 700 }}>{busy ? "Saving…" : matterId ? "Saved" : "Save draft"}</button>}
            </div>
            {status && <p role="status" style={{ color: matterId ? "#287a4b" : "#a33", lineHeight: 1.5 }}>{status}</p>}
            <p style={{ color: "#69736d", fontSize: ".85rem", lineHeight: 1.5, marginBottom: 0 }}>This guided intake is not legal advice. Complex or urgent matters should be discussed with Ferguson Law.</p>
          </section>
        </div>
      </div>
      </main>
    </>
  );
}
