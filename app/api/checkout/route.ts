import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';
import { configuredProvider, createProviderCheckout } from '../../../lib/payments';

const plans: Record<string, number> = { guided_draft: 1000, lawyer_review: 3000, individual_monthly: 900, plus_monthly: 1900, small_business_monthly: 3000 };

export async function POST(request: Request) {
  const body = await request.json(); const plan = String(body.plan || ''); const amount = plans[plan];
  if (!amount) return NextResponse.json({ error: 'Unknown plan' }, { status: 400 });
  const sql = getDb();
  if (!sql) return NextResponse.json({ error: 'Database is not configured' }, { status: 503 });
  const rows = await sql`insert into payment_orders (matter_id, plan_code, amount_cents, currency, status) values (${body.matterId || null}, ${plan}, ${amount}, 'USD', 'created') returning id, plan_code, amount_cents, currency, status`;
  const provider=configuredProvider();
  if(!provider)return NextResponse.json({ order: rows[0], mode: 'sandbox_unconfigured', message: 'Payment adapter credentials and merchant webhooks are required before checkout can redirect.' });
  try { const checkout=await createProviderCheckout(provider,{id:rows[0].id,amountCents:rows[0].amount_cents,currency:rows[0].currency,description:`Ferguson Law ${plan}`}); await sql`update payment_orders set provider=${provider},provider_reference=${String(checkout.reference||checkout.id||'')} where id=${rows[0].id}`; return NextResponse.json({order:rows[0],provider,checkout}); }
  catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Provider checkout failed',order:rows[0]},{status:502});}
}
