import { NextResponse } from 'next/server';
import { getDb } from '../../../../lib/db';
import { currentAccount } from '../../../../lib/session';
export async function GET(){const account=await currentAccount();if(!account)return NextResponse.json({error:'Sign in required'},{status:401});const sql=getDb();if(!sql)return NextResponse.json({error:'Database is not configured'},{status:503});const matters=await sql`select id,document_type,jurisdiction,status,payment_status,created_at from matters where account_id=${account.id} order by created_at desc`;return NextResponse.json({account,matters});}
