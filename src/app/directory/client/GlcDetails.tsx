import { GLC_ENTITY, GLC_INDIVIDUAL } from "@/lib/kyc-glc";

export default function GlcDetails({ entity, values, onChange, onFile, proofUrl, inputStyle }: {
  entity: boolean;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onFile: (key: "proof_of_address_file" | "incorporation_file", file: File | undefined) => void;
  proofUrl?: string | null;
  inputStyle: React.CSSProperties;
}) {
  const label: React.CSSProperties = { display: "block", fontSize: 12.5, fontWeight: 600, marginBottom: 4 };
  return (
    <div style={{ marginTop: 20, display: "grid", gap: 10 }}>
      <div style={{ fontWeight: 700 }}>Additional information required by the General Legal Council</div>
      <a href={entity ? "/forms/glc-corporate-cif.pdf" : "/forms/glc-individual-cif.pdf"} download style={{ fontSize: 12.5, fontWeight: 600 }}>
        Download the official {entity ? "Corporate" : "Individual"} Client Information Form (PDF)
      </a>
      {(entity ? GLC_ENTITY : GLC_INDIVIDUAL).map(([key, text, options]) => {
        if (options) {
          const picked = (values[key] ?? "").split("; ").filter(Boolean);
          return (
            <fieldset key={key} style={{ border: "none", padding: 0, margin: 0 }}>
              <legend style={label}>{text}</legend>
              {options.map(o => (
                <label key={o} style={{ display: "flex", gap: 8, fontSize: 13, marginBottom: 4 }}>
                  <input type="checkbox" checked={picked.includes(o)}
                    onChange={e => onChange(key, options.filter(x => x === o ? e.target.checked : picked.includes(x)).join("; "))} />
                  {o}
                </label>
              ))}
            </fieldset>
          );
        }
        return (
          <label key={key} style={label}>{text}
            <textarea rows={1} value={values[key] ?? ""} onChange={e => onChange(key, e.target.value)}
              style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit", fontWeight: 400, marginTop: 4 }} />
          </label>
        );
      })}
      <label style={label}>Proof of address, dated within the last three months (utility bill, bank statement or JP / Notary letter)
        <input type="file" accept="image/*,.pdf" onChange={e => onFile("proof_of_address_file", e.target.files?.[0])} style={{ display: "block", marginTop: 4 }} />
      </label>
      {proofUrl && <a href={proofUrl} target="_blank" rel="noopener" style={{ fontSize: 12 }}>Previously uploaded proof of address</a>}
      {entity && (
        <label style={label}>Certificate of incorporation, articles and latest annual return (one PDF)
          <input type="file" accept="image/*,.pdf" onChange={e => onFile("incorporation_file", e.target.files?.[0])} style={{ display: "block", marginTop: 4 }} />
        </label>
      )}
    </div>
  );
}
