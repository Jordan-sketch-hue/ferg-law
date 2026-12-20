import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { currentAccount, isAdmin } from '../../../../lib/session';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const sql = getDb();
  if (!sql) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const { id } = await context.params;
  const account = await currentAccount();
  if (!isAdmin(account)) return NextResponse.json({ error: 'Owner or admin access required' }, { status: 403 });
  const matters = await sql`select * from matters where id = ${id} limit 1`;
  if (!matters[0]) return NextResponse.json({ error: 'Matter not found' }, { status: 404 });
  const versions = await sql`select id, version, content_hash, created_at from document_versions where matter_id = ${id} order by version desc`;
  const rubric = await sql`select id, title, severity, state, detail, created_at from rubric_items where matter_id = ${id} order by created_at asc`;
  const evidence = await sql`select e.id,e.rubric_item_id,e.excerpt,e.page,e.created_at from evidence_anchors e join rubric_items r on r.id=e.rubric_item_id where r.matter_id=${id} order by e.created_at asc`;
  const runs = await sql`select id, provider, model, prompt_version, status, created_at from ai_runs where matter_id = ${id} order by created_at desc`;
  const events = await sql`select event_type, actor_id, payload, created_at from audit_events where matter_id = ${id} order by created_at desc limit 100`;
  const blocking = rubric.some((item:any)=>item.severity==='blocking' && !['confirmed','resolved','escalated'].includes(item.state));
  return NextResponse.json({ matter: matters[0], versions, rubric, evidence, aiRuns: runs, events, deliveryLocked: matters[0].payment_status !== 'paid' || blocking });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const sql = getDb();
  if (!sql) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const { id } = await context.params;
  const account = await currentAccount();
  if (!isAdmin(account)) return NextResponse.json({ error: 'Owner or admin access required' }, { status: 403 });
  const body = await request.json();
  const state = String(body.state || 'not_reviewed');
  const itemId = String(body.rubricItemId || '');
  if (!itemId) return NextResponse.json({ error: 'rubricItemId is required' }, { status: 400 });
  const rows = await sql`update rubric_items set state = ${state} where id = ${itemId} and matter_id = ${id} returning id, state`;
  if (!rows[0]) return NextResponse.json({ error: 'Rubric item not found' }, { status: 404 });
  await sql`insert into audit_events (matter_id, actor_id, event_type, payload) values (${id}, 'owner-preview', 'rubric_state_changed', ${JSON.stringify({ rubricItemId: itemId, state })}::jsonb)`;
  return NextResponse.json({ rubricItem: rows[0] });
}
