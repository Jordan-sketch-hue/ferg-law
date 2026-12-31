import Link from "next/link";

const pilotIntake = "https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev/intake/notice-to-quit";

export default function NoticeToQuitPage() {
  return (
    <main style={{ minHeight: "70vh", background: "var(--paper, #f7f3ed)", padding: "clamp(3rem, 8vw, 6rem) 1.5rem" }}>
      <div style={{ maxWidth: 920, margin: "0 auto" }}>
        <Link href="/tools/document-builder/catalogue" style={{ color: "#8a6420", fontWeight: 700, textDecoration: "none" }}>← Document routes</Link>
        <section style={{ marginTop: "2rem", background: "#10211c", color: "#fff", borderRadius: 16, padding: "clamp(1.5rem, 5vw, 3rem)" }}>
          <span style={{ color: "#c9a86a", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>Property & tenancy · Guided intake</span>
          <h1 style={{ fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(2.2rem, 5vw, 4rem)", lineHeight: 1.05, margin: ".8rem 0 1rem" }}>Notice to Quit</h1>
          <p style={{ maxWidth: 650, color: "rgba(255,255,255,.78)", fontSize: "1.05rem", lineHeight: 1.7 }}>
            Prepare the facts for a clear tenancy notice through a guided route. You can review the information before choosing what happens next.
          </p>
          <a href={pilotIntake} style={{ display: "inline-block", marginTop: "1.2rem", background: "#c9a86a", color: "#10211c", padding: "13px 20px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>
            Start the guided intake →
          </a>
        </section>
        <section style={{ marginTop: "1rem", background: "#fff", border: "1px solid #e7e1d6", borderRadius: 14, padding: "1.35rem" }}>
          <h2 style={{ color: "#10211c", fontSize: "1.25rem", marginTop: 0 }}>Before you begin</h2>
          <ul style={{ color: "#69736d", lineHeight: 1.7, paddingLeft: "1.2rem" }}>
            <li>Have the relevant tenancy, property and party details available.</li>
            <li>Check every answer before submitting or requesting review.</li>
            <li>This guided route is not a substitute for legal advice or lawyer review.</li>
          </ul>
          <p style={{ color: "#69736d", lineHeight: 1.6, marginBottom: 0 }}>If the situation is complex or urgent, <Link href="/booking" style={{ color: "#8a6420", fontWeight: 700 }}>book a consultation</Link> with Ferguson Law.</p>
        </section>
      </div>
    </main>
  );
}
