import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getDb } from '../../../../../lib/db';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const sql = getDb();
  if (!sql) return new Response('Database is not configured', { status: 503 });
  const { id } = await context.params;
  const rows = await sql`select m.document_type, m.jurisdiction, m.payment_status, v.version, v.content from matters m join document_versions v on v.matter_id = m.id where m.id = ${id} order by v.version desc limit 1`;
  if (!rows[0]) return new Response('Matter not found', { status: 404 });
  if (rows[0].payment_status !== 'paid') return new Response('PDF release is locked until payment and lawyer approval.', { status: 423 });
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([612, 792]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  page.drawText('FERGUSON LAW · DOCUMENT STUDIO', { x: 54, y: 740, size: 10, font: bold, color: rgb(.12,.16,.2) });
  page.drawText(String(rows[0].document_type).replaceAll('_', ' ').toUpperCase(), { x: 54, y: 700, size: 18, font: bold });
  page.drawText(`Jurisdiction: ${rows[0].jurisdiction}   Version: ${rows[0].version}`, { x: 54, y: 678, size: 9, font });
  let currentPage = page; let y = 640;
  for (const line of String(rows[0].content).split('\n')) { if (y < 60) { currentPage = pdf.addPage([612,792]); y = 740; } currentPage.drawText(line.slice(0, 105), { x: 54, y, size: 11, font, maxWidth: 500 }); y -= 22; }
  currentPage.drawText('PREVIEW — lawyer review and payment required before release.', { x: 54, y: 34, size: 8, font, color: rgb(.45,.1,.1) });
  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes) as unknown as BodyInit, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="ferguson-${id}.pdf"` } });
}
