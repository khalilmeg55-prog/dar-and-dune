import 'server-only';
import { appendFile } from 'node:fs/promises';
import path from 'node:path';
import type { Order, OrderItem } from '@prisma/client';
import { formatPrice, vatBreakdown } from './money';
import { invoicePath } from './invoice';
import { configuredSiteUrl } from './site';

type Mail = { to: string; subject: string; text: string };
type OrderWithItems = Order & { items: OrderItem[] };

async function deliver(mail: Mail): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (apiKey && from) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text })
    });
    if (!response.ok) {
      console.error('Email provider error', response.status, await response.text());
    }
    return;
  }

  const entry = [
    `===== ${new Date().toISOString()} =====`,
    `To: ${mail.to}`,
    `Subject: ${mail.subject}`,
    '',
    mail.text,
    ''
  ].join('\n');
  await appendFile(path.join(process.cwd(), '.dev-emails.log'), entry, 'utf8');
  console.info(`[email:dev] to=${mail.to} subject=${mail.subject}`);
}

export async function sendEmail(mail: Mail): Promise<void> {
  try {
    await deliver(mail);
  } catch (error) {
    console.error('Email delivery failed', error);
  }
}

function orderRef(order: Order): string {
  return order.id.slice(-8).toUpperCase();
}

function euro(cents: number): string {
  return formatPrice(cents, 'fr');
}

function addressLines(order: Order): string {
  return [order.fullName, order.address, `${order.city} ${order.postalCode ?? ''}`.trim(), order.country].join('\n');
}

export async function sendOrderConfirmation(order: OrderWithItems): Promise<void> {
  const short = orderRef(order);
  const site = configuredSiteUrl();
  const items = order.items
    .map((item) => `- ${item.title} × ${item.quantity} : ${euro(item.unitPriceCents * item.quantity)}`)
    .join('\n');
  const { netCents, vatCents } = vatBreakdown(order.subtotalCents);

  await sendEmail({
    to: order.email,
    subject: `Commande #${short} confirmée — Dar & Dune`,
    text: [
      `Bonjour ${order.fullName},`,
      '',
      `Merci pour votre commande #${short}. Votre paiement a bien été reçu.`,
      '',
      'Vos pièces :',
      items,
      '',
      `Total HT : ${euro(netCents)}`,
      `TVA 20 % : ${euro(vatCents)}`,
      `Livraison : ${order.shippingCents > 0 ? euro(order.shippingCents) : 'DHL'}`,
      `Total TTC : ${euro(order.totalCents)}`,
      '',
      'Livraison à :',
      addressLines(order),
      '',
      `Suivre votre commande : ${site}/${order.locale}/commande/suivi`,
      `Télécharger la facture : ${site}${invoicePath(order.id)}`,
      '',
      'Une question ? contact@dardune.com',
      'Dar & Dune — le Maroc, à portée de main.'
    ].join('\n')
  });
}

export async function sendShippingUpdate(order: OrderWithItems): Promise<void> {
  const short = orderRef(order);
  const site = configuredSiteUrl();
  const lines = [
    `Bonjour ${order.fullName},`,
    '',
    `Votre commande #${short} vient d'être expédiée.`
  ];

  if (order.carrier) lines.push(`Transporteur : ${order.carrier}`);
  if (order.trackingNumber) lines.push(`Numéro de suivi : ${order.trackingNumber}`);
  if (order.trackingUrl) lines.push(`Suivi en ligne : ${order.trackingUrl}`);

  lines.push(
    '',
    `Suivre votre commande : ${site}/${order.locale}/commande/suivi`,
    '',
    'Merci de votre confiance,',
    'Dar & Dune — contact@dardune.com'
  );

  await sendEmail({
    to: order.email,
    subject: `Commande #${short} expédiée — Dar & Dune`,
    text: lines.join('\n')
  });
}

export async function sendPasswordReset(params: { to: string; name: string; url: string }): Promise<void> {
  await sendEmail({
    to: params.to,
    subject: 'Réinitialisation de votre mot de passe — Dar & Dune',
    text: [
      `Bonjour ${params.name},`,
      '',
      'Vous avez demandé à réinitialiser votre mot de passe Dar & Dune.',
      'Ce lien est valable une heure :',
      params.url,
      '',
      "Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.",
      '',
      'Dar & Dune — contact@dardune.com'
    ].join('\n')
  });
}

export async function sendVerificationEmail(params: { to: string; name: string; url: string }): Promise<void> {
  await sendEmail({
    to: params.to,
    subject: 'Confirmez votre adresse e-mail — Dar & Dune',
    text: [
      `Bonjour ${params.name},`,
      '',
      'Merci de votre inscription sur Dar & Dune.',
      'Confirmez votre adresse e-mail en cliquant sur ce lien :',
      params.url,
      '',
      'Ce lien est valable 24 heures.',
      "Si vous n'êtes pas à l'origine de cette inscription, ignorez simplement cet e-mail.",
      '',
      'Dar & Dune — contact@dardune.com'
    ].join('\n')
  });
}
