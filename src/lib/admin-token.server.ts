import { createAdminClient } from "@/lib/supabase/server";

/** True only for a current admin session or a code the database still accepts. */
export async function isAdminToken(token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;
  const { data, error } = await createAdminClient().rpc("fl_is_admin", { p_token: token });
  return !error && data === true;
}
