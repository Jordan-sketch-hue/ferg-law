import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';
import { createHash } from 'crypto';
import { runAiReview } from '../../../lib/ai';
import { currentAccount } from '../../../lib/session';

export async function GET() {
  const sql = getDb();
  if (!sql) return NextResponse.json({ configured: false, matters: [] });
  const matters = await sql`select id, document_type, jurisdiction, status, payment_status, created_at from matters order by created_at desc limit 50`;
  return NextResponse.json({ configured: true, matters });
}

export async function POST(request: Request) {
  const sql = getDb();
  if (!sql) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const body = await request.json();
  const documentType = String(body.documentType || 'notice_to_quit');
  const jurisdiction = String(body.jurisdiction || 'Jamaica');
  const intake = JSON.stringify(body.intake || {});
  const account = await currentAccount();
  const rows = await sql`insert into matters (account_id, document_type, jurisdiction) values (${account?.id || null}, ${documentType}, ${jurisdiction}) returning id, document_type, jurisdiction, status, payment_status, created_at`;
  const matter = rows[0];
  const text = `Landlord / owner: ${body.intake?.landlord || ''}\nTenant: ${body.intake?.tenant || ''}\nProperty address: ${body.intake?.address || ''}\nReason: ${body.intake?.reason || ''}`;
  const hash = createHash('sha256').update(text).digest('hex');
  const versionRows = await sql`insert into document_versions (matter_id, version, content, content_hash) values (${matter.id}, 1, ${text}, ${hash}) returning id, version`;
  const ai = await runAiReview({ matterId: matter.id, documentVersionHash: hash, rubricVersion: 'notice-to-quit-jamaica-v1', text });
  await sql`insert into ai_runs (matter_id, provider, model, prompt_version, input_hash, output, status) values (${matter.id}, ${ai.provider}, ${'model' in ai ? ai.model || null : null}, 'notice-to-quit-jamaica-v1', ${hash}, ${JSON.stringify(ai)}::jsonb, ${ai.status})`;
  const findings = 'content' in ai && Array.isArray(ai.content) ? ai.content : [];
  const rubricRows = await sql`insert into rubric_items (matter_id, title, severity, state, detail) values (${matter.id}, 'AI review completed', ${ai.status === 'completed' ? 'warning' : 'info'}, ${ai.status === 'completed' ? 'ai_suggested' : 'not_reviewed'}, ${JSON.stringify(findings)}) returning id`;
  if (body.intake?.supportingFile && rubricRows[0]?.id) await sql`insert into evidence_anchors (rubric_item_id, document_version_id, excerpt, anchor_hash) values (${rubricRows[0].id}, ${versionRows[0].id}, ${String(body.intake.supportingFile)}, ${hash})`;
  await sql`insert into audit_events (matter_id, event_type, payload) values (${matter.id}, 'intake_saved', ${intake}::jsonb)`;
  return NextResponse.json({ matter, version: versionRows[0], ai: { status: ai.status, provider: ai.provider } }, { status: 201 });
}

