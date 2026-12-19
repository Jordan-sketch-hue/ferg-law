import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Draft = { id?: string; to_email?: string; cc?: string; bcc?: string; subject?: string; body?: string };

export async function POST(req: NextRequest) {
  const { token, action, draft } = (await req.json()) as { token?: string; action?: "list" | "save" | "delete"; draft?: Draft };
  if (!token || !action) return NextResponse.json({ error: "Missing params" }, { status: 400 });

  const supabase = createAdminClient();
  const { data: valid } = await supabase.rpc("fl_is_admin", { p_token: token });
  if (!valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const table = supabase.from("fl_mail_drafts");
  if (action === "list") {
    const { data, error } = await table.select("*").order("updated_at", { ascending: false }).limit(200);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ drafts: data });
  }
  if (action === "delete") {
    if (!draft?.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const { error } = await table.delete().eq("id", draft.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  const row = {
    ...(draft?.id ? { id: draft.id } : {}),
    to_email: draft?.to_email ?? "", cc: draft?.cc ?? "", bcc: draft?.bcc ?? "",
    subject: draft?.subject ?? "", body: draft?.body ?? "", updated_at: new Date().toISOString(),
  };
  const { data, error } = await table.upsert(row).select("id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}
