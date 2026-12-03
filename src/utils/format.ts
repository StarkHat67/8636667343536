import { OrderStatus } from '../types';

export function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDateTime(ts: unknown): string {
  if (!ts) return 'Agora';
  let date: Date;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    date = new Date(ts);
  } else {
    return 'Agora';
  }
  if (Number.isNaN(date.getTime())) return 'Agora';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; customerHint: string; tone: 'neutral' | 'warn' | 'ok' | 'err' }
> = {
  received: {
    label: 'Recebido',
    customerHint: 'Pedido confirmado e enviado para a cozinha.',
    tone: 'neutral',
  },
  preparing: {
    label: 'Em preparo',
    customerHint: 'Seu lanche está na brasa neste momento.',
    tone: 'warn',
  },
  ready: {
    label: 'Pronto p/ retirada',
    customerHint: 'Tudo pronto! Pode retirar no balcão.',
    tone: 'ok',
  },
  delivering: {
    label: 'Saiu p/ entrega',
    customerHint: 'O entregador está a caminho do seu endereço.',
    tone: 'warn',
  },
  delivered: {
    label: 'Entregue',
    customerHint: 'Pedido entregue. Bom apetite!',
    tone: 'ok',
  },
  cancelled: {
    label: 'Cancelado',
    customerHint: 'Pedido cancelado pela loja.',
    tone: 'err',
  },
};

export function toMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts).getTime();
    return Number.isNaN(d) ? 0 : d;
  }
  return 0;
}

export function formatPaymentMethod(method: string): string {
  switch (method) {
    case 'card_delivery':
      return 'Cartão na entrega/balcão';
    case 'cash':
      return 'Dinheiro';
    case 'credit_card':
      return 'Cartão';
    case 'pix':
      return 'PIX';
    default:
      return method;
  }
}

export function exportOrdersCSV(
  orders: Array<{
    orderNumber: string;
    customerName: string;
    mode: string;
    paymentMethod: string;
    paymentStatus: string;
    status: string;
    subtotal: number;
    deliveryFee: number;
    total: number;
    createdAt?: unknown;
  }>,
) {
  const header = ['Pedido', 'Data', 'Cliente', 'Modalidade', 'Pagamento', 'Status Pagto', 'Status Pedido', 'Subtotal', 'Taxa Entrega', 'Total'];
  const rows = orders.map((o) => [
    o.orderNumber,
    formatDateTime(o.createdAt),
    `"${o.customerName.replace(/"/g, '""')}"`,
    o.mode,
    formatPaymentMethod(o.paymentMethod),
    o.paymentStatus,
    ORDER_STATUS_META[o.status as OrderStatus]?.label || o.status,
    o.subtotal.toFixed(2),
    o.deliveryFee.toFixed(2),
    o.total.toFixed(2),
  ]);
  const csv = [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio-brasa-brito-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
