import Link from "next/link";
import Nav from "@/components/site/Nav";

const routes = [
  ["Property & tenancy", "Start with a guided Notice to Quit route and keep the next step clear.", "Notice to Quit"],
  ["Wills, estates & trusts", "Organise the facts before requesting professional review.", "Explore route"],
  ["Contracts & business", "Prepare a clear first draft for a common business need.", "Explore route"],
  ["Lawyer document review", "Bring an existing online or AI draft to Ferguson Law for review.", "Book review"],
] as const;

export default function DocumentBuilderPage() {
  return (
    <>
      <Nav />
      <main style={{ minHeight: "70vh", background: "var(--paper, #f7f3ed)" }}>
      <section style={{ background: "#10211c", color: "#fff", padding: "clamp(4rem, 9vw, 7rem) 1.5rem 4rem" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
          <span style={{ color: "#c9a86a", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>
            Ferguson Law · Document Builder
          </span>
          <h1 style={{ maxWidth: 760, margin: "1rem 0", fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(2.4rem, 6vw, 5rem)", lineHeight: 1.02 }}>
            Start with clarity. Add human review when it matters.
          </h1>
          <p style={{ maxWidth: 650, color: "rgba(255,255,255,.78)", fontSize: "1.08rem", lineHeight: 1.7 }}>
            Choose a guided document route, prepare the facts, and understand the next step before anything is finalised.
          </p>
          <div style={{ display: "flex", gap: ".8rem", flexWrap: "wrap", marginTop: "1.6rem" }}>
            <a href="/tools/document-builder/catalogue" style={{ background: "#c9a86a", color: "#10211c", padding: "13px 20px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>
              Open current document routes →
            </a>
            <Link href="/tools/document-builder/how-it-works" style={{ border: "1px solid rgba(255,255,255,.45)", color: "#fff", padding: "13px 20px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>How it works</Link>\n            <Link href="/tools/document-builder/pricing" style={{ border: "1px solid rgba(255,255,255,.45)", color: "#fff", padding: "13px 20px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>
              View options
            </Link>
          </div>
        </div>
      </section>
      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "3rem 1.5rem 5rem" }}>
        <span style={{ color: "#8a6420", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>Choose a starting point</span>
        <h2 style={{ fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(1.8rem, 4vw, 3rem)", margin: ".6rem 0 1.8rem", color: "#10211c" }}>Useful routes, without the runaround.</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1rem" }}>
          {routes.map(([title, body, action]) => (
            <article key={title} style={{ background: "#fff", border: "1px solid #e7e1d6", borderRadius: 14, padding: "1.35rem", minHeight: 190 }}>
              <span style={{ color: "#8a6420", fontSize: ".68rem", fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" }}>Document Studio</span>
              <h3 style={{ color: "#10211c", margin: ".7rem 0 .5rem", fontSize: "1.2rem" }}>{title}</h3>
              <p style={{ color: "#69736d", lineHeight: 1.55, margin: 0 }}>{body}</p>
              <a href="/tools/document-builder/catalogue" style={{ display: "inline-block", marginTop: "1rem", color: "#8a6420", fontWeight: 700, textDecoration: "none" }}>{action} →</a>
            </article>
          ))}
        </div>
      </section>
      </main>
    </>
  );
}
