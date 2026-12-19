// Proof that a signup came from an invite sent to that inbox. Signup does not
// verify email, so without this anyone could claim a client's matters.
import { createHmac, timingSafeEqual } from "crypto";

export function inviteToken(email: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return "";
  return createHmac("sha256", secret).update(`invite:${email.trim().toLowerCase()}`).digest("base64url");
}

export function isValidInvite(email: string, token: unknown): boolean {
  const expected = inviteToken(email);
  if (!expected || typeof token !== "string") return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
