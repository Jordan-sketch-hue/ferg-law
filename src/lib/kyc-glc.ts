// Extra fields from the General Legal Council's Client Information Forms (individual and corporate).
// One list drives both the client's form and the office view, so they cannot drift apart.
export type GlcField = [key: string, label: string];

export const GLC_INDIVIDUAL: GlcField[] = [
  ["title", "Title (Mr / Mrs / Miss / Dr)"],
  ["mothers_maiden_name", "Mother's maiden name"],
  ["place_of_birth", "Place of birth"],
  ["marital_status", "Marital status"],
  ["nature_of_business", "Nature of business (if self-employed)"],
  ["work_address", "Work address"],
  ["previous_address", "Previous address (if at your current address less than five years)"],
  ["id_country_issued", "Country that issued your primary ID"],
  ["id2_country_issued", "Country that issued your second ID (required if you live outside Jamaica)"],
  ["value_in_words", "Value of transaction in words"],
  ["funding_details", "For each source of funds: percentage, institution, address and amount"],
  ["wealth_details", "For each source of wealth: percentage and value or income band"],
  ["pep_family", "If politically exposed: names and addresses of your spouse and children"],
  ["agent_details", "If someone instructs us for you: name, address, occupation, date of birth, ID, TRN and authority (power of attorney, court order, trust deed or letter)"],
];

export const GLC_ENTITY: GlcField[] = [
  ["trading_name", "Trading name (if different from the legal name)"],
  ["mobile_fax", "Mobile and fax"],
  ["director_details", "For each director: address, ID type and number, country issued and expiry date"],
  ["shareholders", "Every shareholder or director holding 10% or more: name, address, nationality and shares (%)"],
  ["senior_managers", "Senior managers: name, address, nationality, ID type and number, country issued, expiry"],
  ["value_in_words", "Value of transaction in words"],
  ["funding_details", "For each source of funds: percentage, institution, address and amount"],
  ["wealth_details", "How the entity acquired its wealth: percentage and value band for each source"],
  ["licence", "Regulator and licence number (if the business is regulated)"],
  ["pep_family", "If any director or shareholder is politically exposed: their spouse and children, with addresses"],
  ["agent_details", "If someone instructs us for the entity: name, address, occupation, date of birth, ID, TRN and authority"],
];
