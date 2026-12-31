import PDFDocument from 'pdfkit';
import { prisma } from '@/lib/db';
import { verifyInvoiceToken } from '@/lib/invoice';
import { countryName } from '@/lib/countries';
import { formatPrice, vatBreakdown } from '@/lib/money';

export const runtime = 'nodejs';

function euro(cents: number): string {
  return `${formatPrice(cents, 'fr').replace(/\u202f|\u00a0/g, ' ')}`;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;
  const token = new URL(request.url).searchParams.get('token');

  if (!verifyInvoiceToken(orderId, token)) {
    return new Response('Forbidden', { status: 403 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) {
    return new Response('Not found', { status: 404 });
  }

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const short = order.id.slice(-8).toUpperCase();
  const issuedAt = order.paidAt ?? order.createdAt;
  const { netCents, vatCents } = vatBreakdown(order.subtotalCents);
  const gold = '#A5471D';
  const ink = '#1f1b16';
  const muted = '#6b6259';

  doc.fillColor(gold).font('Helvetica-Bold').fontSize(22).text('DAR & DUNE');
  doc
    .fillColor(muted)
    .font('Helvetica')
    .fontSize(9)
    .text('Marketplace artisanale marocaine');
  doc.text('contact@dardune.com');

  doc.moveDown(1.2);
  doc.fillColor(ink).font('Helvetica-Bold').fontSize(18).text(`Facture #${short}`);
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor(muted)
    .text(`Émise le ${issuedAt.toLocaleDateString('fr-FR')}`);
  if (order.paidAt) doc.text(`Payée le ${order.paidAt.toLocaleDateString('fr-FR')}`);

  doc.moveDown(1.2);
  const top = doc.y;
  doc.fillColor(ink).font('Helvetica-Bold').fontSize(10).text('Client', 50, top);
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor(muted)
    .text(order.fullName, 50, top + 14)
    .text(`${order.address}`, 50)
    .text(`${order.city} ${order.postalCode ?? ''}`.trim(), 50)
    .text(countryName(order.country, 'fr'), 50)
    .text(order.email, 50);

  doc.fillColor(ink).font('Helvetica-Bold').fontSize(10).text('Livraison', 330, top);
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor(muted)
    .text(order.fullName, 330, top + 14)
    .text(order.address, 330)
    .text(`${order.city} ${order.postalCode ?? ''}`.trim(), 330)
    .text(countryName(order.country, 'fr'), 330);

  const tableTop = top + 95;
  doc.fillColor(gold).rect(50, tableTop, 495, 22).fill();
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9);
  doc.text('Article', 58, tableTop + 7, { width: 260 });
  doc.text('Qté', 330, tableTop + 7, { width: 40, align: 'right' });
  doc.text('Prix unitaire TTC', 380, tableTop + 7, { width: 75, align: 'right' });
  doc.text('Total TTC', 465, tableTop + 7, { width: 72, align: 'right' });

  let y = tableTop + 30;
  doc.font('Helvetica').fontSize(9);
  for (const item of order.items) {
    const title = item.title.length > 58 ? `${item.title.slice(0, 55)}…` : item.title;
    doc.fillColor(ink).text(title, 58, y, { width: 260 });
    doc.fillColor(muted).text(String(item.quantity), 330, y, { width: 40, align: 'right' });
    doc.text(euro(item.unitPriceCents), 380, y, { width: 75, align: 'right' });
    doc.text(euro(item.unitPriceCents * item.quantity), 465, y, { width: 72, align: 'right' });
    y += 20;
  }

  const totalsTop = y + 10;
  doc.moveTo(300, totalsTop).lineTo(545, totalsTop).strokeColor('#e5ddd1').stroke();

  let lineY = totalsTop + 10;
  doc.font('Helvetica').fontSize(9).fillColor(muted);
  doc.text('Total HT', 330, lineY, { width: 140, align: 'right' });
  doc.fillColor(ink).text(euro(netCents), 470, lineY, { width: 67, align: 'right' });
  lineY += 16;
  doc.fillColor(muted).text('TVA 20 %', 330, lineY, { width: 140, align: 'right' });
  doc.fillColor(ink).text(euro(vatCents), 470, lineY, { width: 67, align: 'right' });
  lineY += 16;
  doc.fillColor(muted).text('Livraison', 330, lineY, { width: 140, align: 'right' });
  doc
    .fillColor(ink)
    .text(order.shippingCents > 0 ? euro(order.shippingCents) : 'DHL', 470, lineY, {
      width: 67,
      align: 'right'
    });
  lineY += 20;
  doc.font('Helvetica-Bold').fontSize(11).fillColor(ink);
  doc.text('Total TTC', 330, lineY, { width: 140, align: 'right' });
  doc.text(euro(order.totalCents), 450, lineY, { width: 87, align: 'right' });

  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(muted)
    .text(
      'Dar & Dune — paiement sécurisé, artisanat marocain authentique. Merci de votre confiance.',
      50,
      760,
      { width: 495, align: 'center' }
    );

  doc.end();
  const pdf = await finished;

  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="facture-dar-and-dune-${short}.pdf"`,
      'Cache-Control': 'private, no-store'
    }
  });
}
