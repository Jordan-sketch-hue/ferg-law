"use client";
import { useState } from "react";

type Row = { id: string; client_email: string; relationship_ended_at: string; retain_until: string };
type Detail = { record: Record<string, Record<string, unknown>[]>; files: { name: string; url: string | null }[] };

const SECTIONS: [string, string][] = [
  ["kyc", "KYC"], ["office_reviews", "Office checks"], ["clients", "Client profile"],
  ["matters", "Matters"], ["payments", "Payments"], ["contacts", "Contacts"],
];
const HIDDEN = /(^id$|_id$|_url$)/; // internal ids, and stored links that expire (files are listed separately)
const label = (k: string) => k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());
const show = (v: unknown) => (typeof v === "object" ? JSON.stringify(v) : String(v));
const day = (v: string) => new Date(v).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function AmlArchive({ token }: { token: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [msg, setMsg] = useState("");
  const [query, setQuery] = useState("");

  async function call<T>(id?: string): Promise<T> {
    const res = await fetch("/api/admin/aml-archive", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, id }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Request failed");
    return json as T;
  }
  const load = () => {
    setMsg("Loading…");
    void call<{ rows: Row[] }>().then(r => { setRows(r.rows); setMsg(""); }).catch((e: Error) => setMsg("Could not load: " + e.message));
  };
  const open = (id: string) => {
    if (openId === id) { setOpenId(null); return; }
    setOpenId(id); setDetail(null); setMsg("Loading…");
    void call<Detail>(id).then(d => { setDetail(d); setMsg(""); }).catch((e: Error) => setMsg("Could not load: " + e.message));
  };

  const button: React.CSSProperties = { border: "1px solid #d9d2c3", background: "#fff", borderRadius: 999, padding: "7px 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" };

  return (
    <div style={{ marginTop: 28, padding: 16, border: "1px solid #e7e1d6", borderRadius: 12, background: "#faf8f3" }}>
      <div style={{ fontWeight: 700 }}>Archived records of deleted clients</div>
      <p style={{ fontSize: 12.5, margin: "4px 0 10px" }}>Kept for seven years under anti-money-laundering law. View only.</p>
      <button type="button" onClick={load} style={button}>{rows ? "Refresh list" : "Show archive"}</button>
      <span role="status" style={{ fontSize: 12, marginLeft: 10 }}>{msg}</span>
      {rows && rows.length === 0 && <p style={{ fontSize: 13 }}>No archived records yet.</p>}
      {rows && rows.length > 0 && (
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by email" aria-label="Search archived records by email"
          style={{ display: "block", marginTop: 10, padding: "7px 12px", borderRadius: 8, border: "1px solid #d9d2c3", fontSize: 13, width: "100%", maxWidth: 320 }} />
      )}
      {rows?.filter(r => r.client_email.toLowerCase().includes(query.trim().toLowerCase())).map(r => (
        <div key={r.id} style={{ borderTop: "1px solid #e7e1d6", marginTop: 10, paddingTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: 13 }}><strong>{r.client_email}</strong> · deleted {day(r.relationship_ended_at)} · keep until {day(r.retain_until)}</span>
            <button type="button" onClick={() => open(r.id)} style={button}>{openId === r.id ? "Close" : "View"}</button>
          </div>
          {openId === r.id && detail && (
            <div style={{ fontSize: 12.5, marginTop: 8, overflowWrap: "anywhere" }}>
              {SECTIONS.filter(([k]) => detail.record[k]?.length).map(([k, title]) => (
                <div key={k} style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700 }}>{title}</div>
                  {detail.record[k].map((item, i) => (
                    <div key={i} style={{ marginTop: 4 }}>
                      {Object.entries(item)
                        .filter(([key, v]) => !HIDDEN.test(key) && v !== null && v !== "" && v !== undefined)
                        .map(([key, v]) => <div key={key}><span style={{ color: "#69736d" }}>{label(key)}:</span> {show(v)}</div>)}
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ fontWeight: 700 }}>Documents</div>
              {detail.files.length === 0 && <div>None</div>}
              {detail.files.map((f, i) => f.url
                ? <a key={i} href={f.url} target="_blank" rel="noopener" style={{ display: "block", color: "#8a6a22" }}>{f.name}</a>
                : <div key={i}>{f.name} (file not found)</div>)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
