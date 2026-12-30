"use client";
import { useEffect, useState } from "react";

const ITEMS: [string, string, string[]][] = [
  ["identity", "Identity verification", ["Completed", "Pending"]],
  ["beneficial_ownership", "Beneficial ownership verification", ["Completed", "Pending", "N/A"]],
  ["source_of_funds", "Source of funds reviewed", ["Yes", "Further information required"]],
  ["screening", "PEP / sanctions screening", ["Completed", "Pending"]],
  ["risk", "Client / matter risk assessment", ["Low", "Medium", "High"]],
  ["edd", "Enhanced due diligence", ["Required", "Not required"]],
  ["valid_id", "Valid ID presented", ["Yes", "No", "N/A"]],
  ["certified_copy", "Certified copy of ID (non face-to-face clients)", ["Yes", "No", "N/A"]],
  ["proof_address", "Proof of address presented", ["Yes", "No", "N/A"]],
  ["company_docs", "Company documents and directors' IDs presented", ["Yes", "No", "N/A"]],
  ["coj_search", "Companies Office search (overseas company)", ["Yes", "No", "N/A"]],
  ["docs_complete", "All supporting documents at hand", ["Yes", "No", "N/A"]],
  ["screening_hit", "Sanctions search returned a result", ["Yes", "No"]],
  ["questionnaire", "GLC risk factor questionnaire completed", ["Yes", "No"]],
  ["attorney_signoff", "High risk: responsible attorney satisfied to proceed", ["Yes", "No", "N/A"]],
];

export default function KycOfficeReview({ token, clientId }: { token: string; clientId: string }) {
  const [checks, setChecks] = useState<Record<string, string>>({});
  const [by, setBy] = useState("");
  const [date, setDate] = useState("");
  const [ready, setReady] = useState(false); // no saving until the stored record has loaded, so it is never overwritten with blanks
  const [msg, setMsg] = useState("Loading…");

  const call = async (save?: object) => {
    const res = await fetch("/api/admin/kyc-review", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, clientId, save }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Request failed");
    return json;
  };

  useEffect(() => {
    void call().then(({ review }) => {
      setChecks(review?.checks ?? {}); setBy(review?.reviewed_by ?? ""); setDate(review?.review_date ?? "");
      setReady(true); setMsg("");
    }).catch((e: Error) => setMsg("Could not load: " + e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- remounted per client via key

  const save = () => {
    setMsg("Saving…");
    void call({ checks, reviewed_by: by, review_date: date })
      .then(() => setMsg("Saved")).catch((e: Error) => setMsg("Not saved: " + e.message));
  };

  const input: React.CSSProperties = { width: "100%", padding: "8px 10px", border: "1px solid #ddd", borderRadius: 8, fontSize: 13, background: "#fff" };

  return (
    <div style={{ marginTop: 22, padding: 14, border: "1px solid #e7e1d6", borderRadius: 10, background: "#faf8f3" }}>
      <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>
        For Ferguson Law: internal use only
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
        {ITEMS.map(([key, label, options]) => (
          <label key={key} style={{ fontSize: 12 }}>{label}
            <select value={checks[key] ?? ""} onChange={e => setChecks({ ...checks, [key]: e.target.value })} style={input}>
              <option value="">Not recorded</option>
              {options.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        ))}
        <label style={{ fontSize: 12 }}>Name of responsible attorney<input value={checks.responsible_attorney ?? ""} onChange={e => setChecks({ ...checks, responsible_attorney: e.target.value })} style={input} /></label>
        <label style={{ fontSize: 12 }}>Reviewed by<input value={by} onChange={e => setBy(e.target.value)} style={input} /></label>
        <label style={{ fontSize: 12 }}>Date<input type="date" value={date} onChange={e => setDate(e.target.value)} style={input} /></label>
      </div>
      <a href="https://www.generallegalcouncil.org/wp-content/uploads/glc-client-risk-factor-questionnaire.pdf" target="_blank" rel="noopener" style={{ display: "inline-block", marginTop: 10, fontSize: 12 }}>
        Open the GLC risk factor questionnaire (keep the completed copy on the file)
      </a>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 12 }}>
        <button type="button" onClick={save} disabled={!ready}
          style={{ background: "#10211c", color: "#e9d9ae", border: "none", borderRadius: 10, padding: "9px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: ready ? 1 : .5 }}>
          Save office checks
        </button>
        <span role="status" style={{ fontSize: 12 }}>{msg}</span>
      </div>
    </div>
  );
}
