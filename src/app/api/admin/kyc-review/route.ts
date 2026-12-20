import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Office-only KYC checks ("For Ferguson Law - internal use only"). Never readable by the client portal.
export async function POST(req: NextRequest) {
  const { token, clientId, save } = (await req.json()) as {
    token?: string; clientId?: string;
    save?: { checks?: Record<string, string>; reviewed_by?: string; review_date?: string };
  };
  if (!token || !clientId) return NextResponse.json({ error: "Missing params" }, { status: 400 });

  const supabase = createAdminClient();
  const { data: valid } = await supabase.rpc("fl_is_admin", { p_token: token });
  if (!valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const table = supabase.from("fl_kyc_office_reviews");
  if (save) {
    const { error } = await table.upsert({
      client_id: clientId, checks: save.checks ?? {}, reviewed_by: save.reviewed_by ?? "",
      review_date: save.review_date || null, updated_at: new Date().toISOString(),
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  const { data, error } = await table.select("checks, reviewed_by, review_date").eq("client_id", clientId).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ review: data });
}
