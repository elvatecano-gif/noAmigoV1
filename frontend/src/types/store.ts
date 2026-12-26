export type CategorySlug =
  | "tecnologia"
  | "moda"
  | "beleza"
  | "casa"
  | "escritorio"
  | "desporto";

export interface Category {
  id: string;
  name: string;
  slug: CategorySlug;
  description: string;
  iconName: string;
  productCount: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  priceMzn: number;
  compareAtPriceMzn?: number;
  categorySlug: CategorySlug;
  categoryName: string;
  imageUrl: string;
  featured: boolean;
  estimatedDeliveryDays: number;
  ratingAverage: number;
  reviewCount: number;
  inStock: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type PaymentMethod =
  | "MPESA"
  | "EMOLA"
  | "MKESH"
  | "CARTAO"
  | "PAGAMENTO_ENTREGA";

export type DeliveryType = "PROPRIA" | "PARCEIRO" | "PONTO_RECOLHA";

export type OrderStatus =
  | "PENDENTE"
  | "AGUARDANDO_PAGAMENTO"
  | "AGUARDANDO_CONFIRMACAO"
  | "CONFIRMADA"
  | "EM_PROCESSAMENTO"
  | "AGUARDANDO_FORNECEDOR"
  | "PREPARADA"
  | "EM_TRANSITO"
  | "ENTREGUE"
  | "CANCELADA"
  | "DEVOLVIDA";

export interface OrderConfirmation {
  orderNumber: string;
  status: OrderStatus;
  totalMzn: number;
  paymentMethod: PaymentMethod;
  estimatedDeliveryDays: number;
}
