import { CategoryId, OrderLineItem, Product, StoreConfig } from '../types';

export const RESTAURANT_THEME = {
  defaultMode: 'dark' as 'dark' | 'light',
  light: {
    bg: '#f6efe1',
    bg2: '#ece2cf',
    ink: '#1d1815',
    mut: '#6b5f4e',
    line: '#d8cbb3',
    acc: '#d2541c',
    accink: '#ffffff',
    ok: '#15803d',
    warn: '#b45309',
    err: '#b91c1c',
  },
  dark: {
    bg: '#14110f',
    bg2: '#1d1815',
    ink: '#f3ead9',
    mut: '#a89b86',
    line: '#33291f',
    acc: '#d2541c',
    accink: '#ffffff',
    ok: '#4ade80',
    warn: '#fbbf24',
    err: '#f87171',
  },
};

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'burgers', label: 'Hambúrgueres' },
  { id: 'dogs', label: 'Cachorros-quentes' },
  { id: 'porcoes', label: 'Porções' },
  { id: 'salgados', label: 'Salgados' },
  { id: 'combos', label: 'Combos' },
  { id: 'bebidas', label: 'Bebidas' },
  { id: 'doces', label: 'Sobremesas' },
];

export const STORE_INFO = {
  name: 'Brasa & Brito',
  shortName: 'Brasa&Brito',
  nameAccent: '&',
  eyebrow: 'Hamburgueria artesanal · desde 2016',
  taglinePrefix: 'Carne na brasa, ',
  taglineEmphasis: 'sem pressa',
  description:
    'Blends moídos na casa, pão de batata assado todo dia e molhos próprios. Peça aqui e retire no balcão ou receba em casa.',
  heroImage: '/src/assets/images/hero_brasa_burger.webp',
  heroImageAlt: 'Hambúrguer artesanal na brasa com cheddar derretido',
  whatsapp: '5541999999999',
  phoneDisplay: '+55 41 99999-9999',
  instagram: '@brasaebrito',
  address: 'Rua das Palmeiras, 123 – Centro',
  streetAddress: 'Rua das Palmeiras, 123',
  neighborhood: 'Centro',
  cityName: 'Paranaguá',
  stateCode: 'PR',
  postalCode: '83203-000',
  countryCode: 'BR',
  city: 'Paranaguá – PR',
  hours: [
    ['Seg a Qui', '18h às 23h'],
    ['Sex a Dom', '18h à 1h'],
  ] as [string, string][],
  openingHoursSchema: ['Mo-Th 18:00-23:00', 'Fr-Su 18:00-01:00'],
  mapsUrl: 'https://maps.google.com/?q=Paranaguá',
  deliveryAreas: 'Centro, Costeira e Jardim Esperança',
  dineInNote: 'Mesas no salão e na calçada. Sem reserva.',
  servesCuisine: ['Hambúrgueres artesanais', 'Lanches', 'Porções'],
  priceRange: '$$',
  about: {
    title: 'Fogo, tempo e ingrediente bom.',
    text: 'Começamos com uma churrasqueira de quintal e a mania de não terceirizar nada. Hoje a receita é a mesma: carne escolhida, ponto certo e atendimento de vizinho.',
    perks: [
      ['Blend', 'Moído diariamente'],
      ['Pão', 'Assado na casa'],
      ['Molhos', 'Receita própria'],
      ['Entrega', 'Em embalagem térmica'],
    ] as [string, string][],
  },
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  isOpen: true,
  deliveryFee: 6,
  freeDeliveryThreshold: 80,
  estimatedTime: '35 a 50 min',
};

export const SEED_PRODUCTS: Omit<Product, 'updatedAt'>[] = [
  {
    id: 'prod_01',
    cat: 'burgers',
    name: 'Clássico Brasa',
    desc: 'Blend 160 g, cheddar, cebola caramelizada e maionese da casa.',
    price: 28,
    emoji: '🍔',
    img: '/src/assets/images/menu_burger_classico.webp',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_02',
    cat: 'burgers',
    name: 'Bacon Brito',
    desc: 'Blend 160 g, bacon crocante, cheddar e barbecue defumado.',
    price: 34,
    emoji: '🥓',
    img: '/src/assets/images/menu_burger_bacon.webp',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_03',
    cat: 'burgers',
    name: 'Duplo Fumê',
    desc: 'Dois blends, queijo prato, picles e molho fumê.',
    price: 42,
    emoji: '🍔',
    img: '/src/assets/images/hero_brasa_burger.webp',
    tag: 'Mais pedido',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_04',
    cat: 'dogs',
    name: 'Dog Tradicional',
    desc: 'Salsicha, purê, vinagrete, batata palha e milho.',
    price: 18,
    emoji: '🌭',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_05',
    cat: 'dogs',
    name: 'Dog Calabresa',
    desc: 'Calabresa artesanal, queijo derretido e vinagrete.',
    price: 22,
    emoji: '🌭',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_06',
    cat: 'porcoes',
    name: 'Batata Frita',
    desc: 'Porção para dividir, com sal de ervas.',
    price: 24,
    emoji: '🍟',
    img: '/src/assets/images/menu_batata_ervas.webp',
    off: false,
    unit: 'porção',
  },
  {
    id: 'prod_07',
    cat: 'porcoes',
    name: 'Onion Rings',
    desc: 'Anéis empanados com molho agridoce.',
    price: 26,
    emoji: '🧅',
    off: true,
    unit: 'porção',
  },
  {
    id: 'prod_08',
    cat: 'salgados',
    name: 'Pastel de Carne',
    desc: 'Massa fina e sequinha, recheio caseiro.',
    price: 12,
    emoji: '🥟',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_09',
    cat: 'salgados',
    name: 'Coxinha de Frango',
    desc: 'Frango desfiado com catupiry.',
    price: 10,
    emoji: '🍗',
    off: false,
    unit: 'un',
  },
  {
    id: 'prod_10',
    cat: 'combos',
    name: 'Combo Clássico',
    desc: 'Clássico Brasa, batata pequena e refrigerante lata.',
    price: 42,
    emoji: '🍔',
    tag: 'Mais pedido',
    off: false,
    unit: 'combo',
  },
  {
    id: 'prod_11',
    cat: 'combos',
    name: 'Combo Casal',
    desc: '2 hambúrgueres, batata grande e 2 refrigerantes.',
    price: 79,
    emoji: '🍟',
    off: false,
    unit: 'combo',
  },
  {
    id: 'prod_12',
    cat: 'bebidas',
    name: 'Refrigerante lata',
    desc: '350 ml. Coca-Cola, Guaraná ou Sprite.',
    price: 6,
    emoji: '🥤',
    off: false,
    unit: 'lata',
  },
  {
    id: 'prod_13',
    cat: 'bebidas',
    name: 'Suco natural',
    desc: 'Laranja ou maracujá, 400 ml.',
    price: 9,
    emoji: '🍊',
    off: false,
    unit: 'copo',
  },
  {
    id: 'prod_14',
    cat: 'doces',
    name: 'Brownie com sorvete',
    desc: 'Brownie quente e bola de creme.',
    price: 16,
    emoji: '🍫',
    img: '/src/assets/images/menu_brownie_sorvete.webp',
    off: false,
    unit: 'un',
  },
];

export function computeOrderPricing(
  requestedItems: Array<{ productId: string; quantity: number }>,
  catalog: Array<Pick<Product, 'id' | 'name' | 'price' | 'off'>>,
  storeConfig: Pick<StoreConfig, 'isOpen' | 'deliveryFee' | 'freeDeliveryThreshold'>,
  mode: 'entrega' | 'retirada',
): {
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
} {
  if (!storeConfig.isOpen) {
    throw new Error('A loja está fechada para novos pedidos no momento.');
  }
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    throw new Error('Sua sacola está vazia.');
  }
  if (requestedItems.length > 30) {
    throw new Error('Limite máximo de 30 itens diferentes por pedido.');
  }

  const productMap = new Map(catalog.map((p) => [p.id, p]));
  const aggregated = new Map<string, number>();

  for (const entry of requestedItems) {
    const qty = Math.round(Number(entry.quantity));
    if (!entry.productId || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Quantidade inválida de item no pedido.');
    }
    aggregated.set(entry.productId, Math.min(50, (aggregated.get(entry.productId) || 0) + qty));
  }

  const items: OrderLineItem[] = [];
  let subtotal = 0;

  for (const [productId, quantity] of aggregated.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      throw new Error('Um dos itens selecionados não existe mais no cardápio.');
    }
    if (product.off) {
      throw new Error(`${product.name} está indisponível no momento.`);
    }
    const lineTotal = Math.round(product.price * quantity * 100) / 100;
    subtotal = Math.round((subtotal + lineTotal) * 100) / 100;
    items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity,
    });
  }

  const deliveryFee =
    mode === 'entrega' &&
    subtotal > 0 &&
    !(storeConfig.freeDeliveryThreshold > 0 && subtotal >= storeConfig.freeDeliveryThreshold)
      ? Math.max(0, Number(storeConfig.deliveryFee) || 0)
      : 0;

  const total = Math.round((subtotal + deliveryFee) * 100) / 100;

  return { items, subtotal, deliveryFee, total };
}
