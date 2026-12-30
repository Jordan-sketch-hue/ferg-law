import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { isAdminToken } from "@/lib/admin-token.server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { token, original, instruction } = await req.json().catch(() => ({}));
  if (!(await isAdminToken(token))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!original || !instruction) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  try {
  const msg = await client.messages.create({
    model: "claude-haiku-5-5",
    // Haiku 5.5 thinks by default: max_tokens covers thinking and text,
    // and the first content block can be a thinking block.
    max_tokens: 1200,
    output_config: { effort: "low" },
    messages: [
      {
        role: "user",
        content: `You are rewriting copy for a Ferguson Law partner invitation email. Keep the professional, authoritative tone of a Jamaican law firm.

Original text:
"${original}"

Instruction: ${instruction}

Return ONLY the rewritten text. No explanation, no quotes, no preamble.`,
      },
    ],
  });

  const result = msg.content
    .flatMap((block) => block.type === "text" ? [block.text] : [])
    .join("")
    .trim();
  if (!result) {
    console.error(`[email-draft-ai] no text (stop_reason=${msg.stop_reason})`);
    return NextResponse.json({ error: "AI returned no text. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ result });
  } catch (err) {
    console.error("[email-draft-ai] Anthropic failed:", err);
    return NextResponse.json({ error: "AI rewrite is unavailable." }, { status: 502 });
  }
}
