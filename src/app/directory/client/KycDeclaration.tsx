// Wording is Owen K. Ferguson's KYC/AML documents (Individual and Entity). Change it only when the documents change.
export default function KycDeclaration({ entity }: { entity: boolean }) {
  const I = entity ? "We" : "I";
  const am = entity ? "are" : "am";
  const my = entity ? "our" : "my";
  const h: React.CSSProperties = { fontWeight: 700, margin: "12px 0 4px" };
  return (
    <div style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.55, marginBottom: 12 }}>
      <p style={h}>Source of funds</p>
      <p style={{ margin: 0 }}>{I} confirm that the funds are derived from lawful activities and are not proceeds of crime or connected with money laundering, terrorist financing, or any other unlawful activity.</p>
      <p style={h}>Beneficial ownership</p>
      <p style={{ margin: 0 }}>Where applicable, {I === "I" ? "I" : "we"} undertake to disclose the identity of all ultimate beneficial owners and persons exercising effective control over the transaction or entity.</p>
      <p style={h}>Declaration and undertaking</p>
      <p style={{ margin: 0 }}>{I} hereby declare and confirm that:</p>
      <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
        <li>The information provided in this declaration is true, accurate and complete to the best of {entity ? "our" : "my/our"} knowledge and belief.</li>
        <li>The funds and assets involved in the proposed transaction originate from legitimate and lawful sources.</li>
        <li>{I} {am} not knowingly using the services of Ferguson Law to facilitate money laundering, terrorist financing, sanctions evasion or any other unlawful activity.</li>
        <li>{I} have disclosed any person or entity on whose behalf {entity ? "we" : "I"} {am} acting and any relevant beneficial ownership interests.</li>
        <li>{I} undertake to notify Ferguson Law promptly of any material changes to the information provided, including changes in the source of funds, beneficial ownership or funding arrangements.</li>
        <li>{I} agree to provide additional information or supporting documentation reasonably requested by Ferguson Law for compliance with applicable legal and regulatory obligations.</li>
        <li>{I} acknowledge that Ferguson Law may decline, suspend or terminate its services, subject to applicable law and professional obligations, where satisfactory due diligence cannot be completed or where legal or regulatory concerns arise.</li>
        <li>{I} understand that Ferguson Law may be required or permitted by law to disclose relevant information to competent authorities, subject to applicable legal professional privilege and confidentiality obligations.</li>
      </ul>
      <p style={h}>Client acknowledgement</p>
      <p style={{ margin: 0 }}>{I} confirm that {entity ? "we" : "I"} have read and understood this declaration and make the statements contained herein voluntarily. Ticking the box below and typing {my} name records that acknowledgement.</p>
    </div>
  );
}
