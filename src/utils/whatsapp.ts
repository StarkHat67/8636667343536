import { STORE_INFO } from '../config/restaurant';
import { OrderLineItem, PaymentMethod } from '../types';
import { formatBRL } from './format';

export interface WhatsAppOrderPayload {
  orderNumber?: string;
  customerName: string;
  phone?: string;
  mode: 'entrega' | 'retirada';
  address?: string;
  note?: string;
  paymentMethod: PaymentMethod;
  paymentRef: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export function buildWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const header = payload.orderNumber
    ? `*Pedido ${payload.orderNumber} – ${STORE_INFO.name}*`
    : `*Novo pedido – ${STORE_INFO.name}*`;

  const lines: string[] = [header];
  lines.push(`Cliente: ${payload.customerName.trim()}`);
  if (payload.phone?.trim()) {
    lines.push(`Telefone: ${payload.phone.trim()}`);
  }
  lines.push(`Tipo: ${payload.mode === 'entrega' ? 'Entrega' : 'Retirada / no local'}`);
  if (payload.mode === 'entrega' && payload.address?.trim()) {
    lines.push(`Endereço: ${payload.address.trim()}`);
  }
  lines.push(`Pagamento: ${payload.paymentRef}`);
  lines.push('');

  for (const item of payload.items) {
    lines.push(`${item.quantity}x ${item.name} – ${formatBRL(item.price * item.quantity)}`);
  }

  if (payload.note?.trim()) {
    lines.push('');
    lines.push(`Obs: ${payload.note.trim()}`);
  }

  lines.push('');
  lines.push(`Subtotal: ${formatBRL(payload.subtotal)}`);
  if (payload.mode === 'entrega') {
    lines.push(`Entrega: ${payload.deliveryFee > 0 ? formatBRL(payload.deliveryFee) : 'Grátis'}`);
  }
  lines.push(`*Total: ${formatBRL(payload.total)}*`);

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(payload: WhatsAppOrderPayload): string {
  const message = buildWhatsAppOrderMessage(payload);
  return `https://wa.me/${STORE_INFO.whatsapp}?text=${encodeURIComponent(message)}`;
}
