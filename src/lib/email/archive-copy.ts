// Owen's off-site backup mailbox: receives a copy of mail in and out.
export const ARCHIVE_COPY = "fergusonlawja@gmail.com";

export function parseRecipients(value: string | undefined): string[] | null {
  const list = (value ?? "").split(/[,;]/).map((v) => v.trim()).filter(Boolean);
  return list.every((v) => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v)) ? list : null;
}
