import { NextRequest, NextResponse } from "next/server";
import { isAdminToken } from "@/lib/admin-token.server";

export async function POST(req: NextRequest) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== "string") return NextResponse.json({ ok: false }, { status: 400 });
    return NextResponse.json({ ok: await isAdminToken(token.trim()) });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
