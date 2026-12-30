// Extra fields from the General Legal Council's Client Information Forms (individual and corporate).
// One list drives both the client's form and the office view, so they cannot drift apart.
// A field with options is shown to the client as tick boxes; the ticked ones are stored as one comma-separated string.
export type GlcField = [key: string, label: string, options?: string[]];

const TRANSACTION_TYPES: GlcField = ["transaction_types", "Transaction particulars (tick all that apply)", [
  "Purchasing or selling real estate",
  "Managing money, securities or other assets",
  "Managing bank, savings or securities accounts",
  "Organising contributions for the creation, operation or management of companies",
  "Creating, operating or managing a legal person or legal arrangement (such as a trust or settlement)",
  "Purchasing or selling a business entity",
  "Other",
]];

export const GLC_INDIVIDUAL: GlcField[] = [
  ["title", "Title (Mr / Mrs / Miss / Dr)"],
  ["other_names", "Other names (including aliases)"],
  ["mothers_maiden_name", "Mother's maiden name"],
  ["place_of_birth", "Place of birth"],
  ["marital_status", "Marital status"],
  ["nature_of_business", "Nature of business (if self-employed)"],
  ["work_address", "Work address"],
  ["home_phone", "Home telephone"],
  ["work_phone", "Work telephone"],
  ["fax", "Fax"],
  ["previous_address", "Previous address (if at your current address less than five years)"],
  ["id_country_issued", "Country that issued your primary ID"],
  ["id2_country_issued", "Country that issued your second ID (required if you live outside Jamaica)"],
  ["other_id", "Other ID, if used (type, number, country issued and expiry date)"],
  TRANSACTION_TYPES,
  ["value_in_words", "Value of transaction in words"],
  ["funding_details", "For each source of funds: percentage, institution, address and amount"],
  ["wealth_details", "For each source of wealth: percentage and value or income band"],
  ["pep_family", "If politically exposed: names and addresses of your spouse and children"],
  ["pep_associates", "If you are a close relative or associate of a politically exposed person: their name, position and relationship"],
  ["agent_details", "If someone instructs us for you: name, address, occupation, date of birth, gender, ID, TRN and authority (power of attorney, court order, trust deed or letter)"],
];

export const GLC_ENTITY: GlcField[] = [
  ["trading_name", "Trading name (if different from the legal name)"],
  ["mobile_fax", "Mobile and fax"],
  ["local_overseas", "Is the entity local or overseas?"],
  ["director_details", "For each director: address, ID type and number, country issued and expiry date"],
  ["shareholders", "Every shareholder or director holding 10% or more: name, address, nationality and shares (%)"],
  ["senior_managers", "Senior managers: name, address, nationality, ID type and number, country issued, expiry"],
  TRANSACTION_TYPES,
  ["value_in_words", "Value of transaction in words"],
  ["funding_details", "For each source of funds: percentage, institution, address and amount"],
  ["wealth_details", "How the entity acquired its wealth: percentage and value band for each source"],
  ["licence", "Regulator and licence number (if the business is regulated)"],
  ["constituting_documents", "Corporate documents provided (tick those attached)", [
    "Certificate of Incorporation / Registration", "Memorandum and Articles of Association", "Articles of Incorporation",
    "Form 23 (change of director)", "Partnership Agreement", "Other constituting document",
  ]],
  ["pep_family", "If any director or shareholder is politically exposed: their spouse and children, with addresses"],
  ["agent_details", "If someone instructs us for the entity: name, address, occupation, date of birth, gender, ID, TRN and authority"],
];
