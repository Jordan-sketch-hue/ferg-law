import { createHash } from 'crypto';
import { cookies } from 'next/headers';
import { getDb } from './db';
export async function currentAccount(){const token=(await cookies()).get('document_studio_session')?.value;if(!token)return null;const sql=getDb();if(!sql)return null;const hash=createHash('sha256').update(token).digest('hex');const rows=await sql`select a.id,a.email,a.display_name,a.role from account_sessions s join accounts a on a.id=s.account_id where s.token_hash=${hash} and s.expires_at>now() limit 1`;return rows[0]||null;}
export function isAdmin(account:any){return !!account&&(account.role==='owner'||account.role==='admin'||(process.env.ADMIN_REVIEW_EMAIL&&account.email===process.env.ADMIN_REVIEW_EMAIL));}
