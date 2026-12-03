export type CategoryId =
  | 'burgers'
  | 'dogs'
  | 'porcoes'
  | 'salgados'
  | 'combos'
  | 'bebidas'
  | 'doces';

export interface Product {
  id: string;
  cat: CategoryId;
  name: string;
  desc: string;
  price: number;
  emoji?: string;
  img?: string;
  tag?: string;
  off: boolean;
  stock: number;
  minStock: number;
  unit: string;
  updatedAt?: unknown;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  reason: 'order' | 'restock' | 'adjustment';
  actorUid: string;
  createdAt?: unknown;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus =
  | 'received'
  | 'preparing'
  | 'ready'
  | 'delivering'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'card_delivery' | 'cash' | 'credit_card' | 'pix';
export type PaymentStatus = 'pending' | 'paid' | 'failed';

export interface OrderLineItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail?: string;
  mode: 'entrega' | 'retirada';
  address?: string;
  note?: string;
  items: OrderLineItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef: string;
  status: OrderStatus;
  reviewed: boolean;
  loyaltyPointsEarned: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  orderId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  loyaltyPoints: number;
  ordersCount: number;
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  email: string;
  phone?: string;
  defaultAddress?: string;
  updatedAt?: unknown;
}

export interface StoreConfig {
  isOpen: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedTime: string;
  pixKey?: string;
  updatedAt?: unknown;
}
