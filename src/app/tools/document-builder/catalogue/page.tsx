import Link from "next/link";

const groups = [
  { name: "Property & tenancy", description: "Property-led routes for landlords, tenants and common tenancy documents.", items: ["Notice to Quit", "Property document review"] },
  { name: "Wills, estates & trusts", description: "Begin organising the people, property and intentions that matter.", items: ["Basic will preparation", "Estate intake", "Will review"] },
  { name: "Family & matrimonial", description: "A discreet starting point for sensitive family matters.", items: ["Divorce intake", "Separation agreement intake", "Custody and maintenance intake"] },
  { name: "Business & contracts", description: "Simple agreements and professional review for everyday business needs.", items: ["Service contract", "Independent contractor agreement", "NDA/confidentiality agreement"] },
  { name: "Motor vehicle & titles", description: "Ownership, transfer and supporting-document routes.", items: ["Motor vehicle title/transfer", "Sale or purchase agreement review"] },
] as const;

const pilotCatalogue = "https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev/catalogue";
const pilotNotice = "https://legal-document-studio-worker-preview.jordanmorrisr.workers.dev/intake/notice-to-quit";

export default function DocumentBuilderCataloguePage() {
  return (
    <main style={{ minHeight: "70vh", background: "var(--paper, #f7f3ed)", padding: "clamp(3rem, 8vw, 6rem) 1.5rem" }}>
      <div style={{ maxWidth: 1080, margin: "0 auto" }}>
        <Link href="/tools/document-builder" style={{ color: "#8a6420", fontWeight: 700, textDecoration: "none" }}>← Document Builder</Link>
        <span style={{ display: "block", marginTop: "2rem", color: "#8a6420", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".16em", textTransform: "uppercase" }}>Choose your route</span>
        <h1 style={{ color: "#10211c", fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(2.2rem, 5vw, 4rem)", lineHeight: 1.05, maxWidth: 780, margin: ".7rem 0 1rem" }}>Find the right starting point.</h1>
        <p style={{ color: "#69736d", maxWidth: 680, fontSize: "1.05rem", lineHeight: 1.7, marginBottom: "2.4rem" }}>Every route should make the scope, review option and next step clear. Select a category to continue.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
          {groups.map((group) => (
            <article key={group.name} style={{ background: "#fff", border: "1px solid #e7e1d6", borderRadius: 14, padding: "1.35rem" }}>
              <span style={{ color: "#8a6420", fontSize: ".68rem", fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" }}>Document route</span>
              <h2 style={{ color: "#10211c", fontSize: "1.35rem", margin: ".6rem 0 .5rem" }}>{group.name}</h2>
              <p style={{ color: "#69736d", lineHeight: 1.55 }}>{group.description}</p>
              <ul style={{ padding: 0, margin: "1rem 0 0", listStyle: "none" }}>
                {group.items.map((item) => {
                  const notice = item === "Notice to Quit";
                  return (
                    <li key={item} style={{ borderTop: "1px solid #eee8df", padding: ".75rem 0" }}>
                      <a href={notice ? pilotNotice : pilotCatalogue} style={{ color: "#10211c", fontWeight: 700, textDecoration: "none" }}>
                        {item} <span style={{ color: "#8a6420" }}>↗</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
        <section style={{ marginTop: "2rem", background: "#10211c", color: "#fff", borderRadius: 14, padding: "1.5rem", display: "flex", gap: "1rem", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <strong style={{ display: "block", fontSize: "1.15rem" }}>Not sure where to start?</strong>
            <span style={{ color: "rgba(255,255,255,.72)" }}>Tell us what is happening and we’ll help identify the right route.</span>
          </div>
          <Link href="/booking" style={{ background: "#c9a86a", color: "#10211c", padding: "11px 17px", borderRadius: 9, fontWeight: 700, textDecoration: "none" }}>Book a consultation</Link>
        </section>
      </div>
    </main>
  );
}
