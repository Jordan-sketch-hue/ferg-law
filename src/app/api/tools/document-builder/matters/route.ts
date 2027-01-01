import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

const REQUIRED = ["landlord", "tenant", "address", "reason"] as const;

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const intake = body?.intake;
  if (!intake || typeof intake !== "object") {
    return NextResponse.json({ error: "intake is required" }, { status: 400 });
  }

  const missing = REQUIRED.filter((key) => typeof intake[key] !== "string" || !intake[key].trim());
  if (missing.length) {
    return NextResponse.json({ error: "Complete all required fields.", missing }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: matterId, error: matterError } = await admin.rpc("fl_open_matter", {
    p_client_id: user.id,
    p_workflow_type: "notice_to_quit",
    p_title: "Notice to Quit",
  });
  if (matterError || !matterId) {
    return NextResponse.json({ error: matterError?.message || "Unable to create matter." }, { status: 500 });
  }

  const { data: saved, error: saveError } = await admin
    .from("fl_document_intakes")
    .insert({
      matter_id: matterId,
      document_type: "notice_to_quit",
      jurisdiction: "Jamaica",
      payload: Object.fromEntries(REQUIRED.map((key) => [key, intake[key].trim()])),
      created_by: user.id,
    })
    .select("id,matter_id,created_at")
    .single();

  if (saveError) return NextResponse.json({ error: saveError.message }, { status: 500 });
  return NextResponse.json({ ok: true, intake: saved }, { status: 201 });
}
