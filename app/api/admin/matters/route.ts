import { NextResponse } from 'next/server'
import { getDb } from '../../../../lib/db'
import { currentAccount, isAdmin } from '../../../../lib/session'

export async function GET() {
  const account = await currentAccount()
  if (!isAdmin(account)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 })
  const sql = getDb()
  if (!sql) return NextResponse.json({ configured: false, matters: [] })
  const matters = await sql`select m.id, m.document_type, m.jurisdiction, m.status, m.payment_status, m.created_at,
    count(ri.id)::int as rubric_total,
    count(ri.id) filter (where ri.state = 'confirmed')::int as rubric_confirmed,
    count(ri.id) filter (where ri.severity = 'blocking' and ri.state <> 'confirmed')::int as blocking_open
    from matters m left join rubric_items ri on ri.matter_id=m.id
    group by m.id order by m.created_at desc limit 100`
  return NextResponse.json({ configured: true, matters })
}
