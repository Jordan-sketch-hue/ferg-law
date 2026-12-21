import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read-only view of records kept after a client is deleted. POST so the token stays out of URLs.
export async function POST(req: NextRequest) {
  const { token, id } = (await req.json()) as { token?: string; id?: string };
  if (!token) return NextResponse.json({ error: "Missing params" }, { status: 400 });

  const supabase = createAdminClient();
  const { data: valid } = await supabase.rpc("fl_is_admin", { p_token: token });
  if (!valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const table = supabase.from("fl_aml_retention");
  if (!id) {
    const { data, error } = await table
      .select("id, client_email, relationship_ended_at, retain_until")
      .order("relationship_ended_at", { ascending: false }).limit(500);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ rows: data });
  }

  const { data, error } = await table.select("record, file_paths").eq("id", id).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const paths = (data.file_paths ?? []) as string[];
  let files: { name: string; url: string | null }[] = [];
  if (paths.length) {
    // Fresh short-lived links each time; the links saved inside the record may have expired.
    const { data: signed, error: signError } = await supabase.storage.from("fl-matter-files").createSignedUrls(paths, 600);
    if (signError) return NextResponse.json({ error: signError.message }, { status: 500 });
    files = paths.map((p, i) => ({ name: p.split("/").pop() ?? p, url: signed?.[i]?.signedUrl ?? null }));
  }
  return NextResponse.json({ record: data.record, files });
}
