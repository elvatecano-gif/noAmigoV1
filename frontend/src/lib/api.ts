import {
  Category,
  DeliveryType,
  OrderConfirmation,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/types/store";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export interface AuthResponse {
  token: string;
  fullName: string;
  email: string;
  roles: string[];
}

export interface TrackOrderResponse {
  orderNumber: string;
  status: OrderStatus;
  totalMzn: number;
  deliveryCity: string;
  paymentMethod?: PaymentMethod;
  createdAt: string;
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${API_BASE_URL}/api/categories`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Falha ao carregar categorias");
  const data = await res.json();
  return data.map((c: Category) => ({
    ...c,
    description: c.description || "",
    productCount: c.productCount ?? 0,
  }));
}

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch(`${API_BASE_URL}/api/products?size=50`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Falha ao carregar produtos");
  const data = await res.json();
  return (data.content || []).map((p: Product) => ({
    ...p,
    inStock: true,
    ratingAverage: Number(p.ratingAverage ?? 4.8),
    reviewCount: Number(p.reviewCount ?? 0),
  }));
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Credenciais inválidas.");
  }
  return data;
}

export async function registerUser(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível criar a conta.");
  }
  return data;
}

export async function createOrder(
  payload: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    deliveryCity: string;
    deliveryNeighborhood: string;
    deliveryAddress: string;
    deliveryType: DeliveryType;
    paymentMethod: PaymentMethod;
    promoCode: string | null;
    items: { productSku: string; quantity: number }[];
  },
  token?: string | null
): Promise<OrderConfirmation> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}/api/orders`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Erro ao registar encomenda.");
  }
  return {
    orderNumber: data.orderNumber,
    status: data.status,
    totalMzn: Number(data.totalMzn),
    paymentMethod: data.paymentMethod,
    estimatedDeliveryDays: 2,
  };
}

export async function trackOrder(
  orderNumber: string
): Promise<TrackOrderResponse> {
  const res = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(orderNumber)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error("Encomenda não encontrada.");
  }
  return res.json();
}

export interface AdminOrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryCity: string;
  status: OrderStatus;
  totalMzn: number;
  createdAt: string;
}

export interface AdminSupplier {
  id: string;
  name: string;
  contactName: string | null;
  whatsapp: string | null;
  email: string | null;
  city: string;
  defaultLeadTimeDays: number;
}

export async function fetchAdminOrders(
  token: string
): Promise<AdminOrderSummary[]> {
  const res = await fetch(`${API_BASE_URL}/api/admin/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Sem permissão ou falha ao carregar encomendas.");
  }
  return res.json();
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: OrderStatus,
  token: string
): Promise<{ orderNumber: string; status: OrderStatus }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível actualizar o estado da encomenda.");
  }
  return res.json();
}

export async function fetchAdminSuppliers(
  token: string
): Promise<AdminSupplier[]> {
  const res = await fetch(`${API_BASE_URL}/api/admin/suppliers`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar os fornecedores.");
  }
  return res.json();
}

export async function createAdminSupplier(
  payload: {
    name: string;
    contactName?: string;
    whatsapp?: string;
    email?: string;
    city: string;
    defaultLeadTimeDays: number;
  },
  token: string
): Promise<AdminSupplier> {
  const res = await fetch(`${API_BASE_URL}/api/admin/suppliers`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Não foi possível criar o fornecedor.");
  }
  return res.json();
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  priceMzn: number;
  compareAtPriceMzn: number | null;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  active: boolean;
  featured: boolean;
  estimatedDeliveryDays: number;
}

export async function fetchAdminProducts(
  token: string
): Promise<AdminProduct[]> {
  const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar os produtos.");
  }
  return res.json();
}

export async function createAdminProduct(
  payload: {
    name: string;
    sku: string;
    description?: string;
    priceMzn: number;
    compareAtPriceMzn?: number;
    categoryId: string;
    imageUrl?: string;
    featured: boolean;
    estimatedDeliveryDays: number;
  },
  token: string
): Promise<AdminProduct> {
  const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível criar o produto.");
  }
  return data;
}

export async function updateAdminProduct(
  productId: string,
  payload: {
    name?: string;
    description?: string;
    priceMzn?: number;
    compareAtPriceMzn?: number;
    categoryId?: string;
    imageUrl?: string;
    estimatedDeliveryDays?: number;
    active?: boolean;
    featured?: boolean;
  },
  token: string
): Promise<AdminProduct> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/products/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível actualizar o produto.");
  }
  return res.json();
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  iconName: string | null;
  displayOrder: number;
  active: boolean;
}

export async function fetchAdminCategories(
  token: string
): Promise<AdminCategory[]> {
  const res = await fetch(`${API_BASE_URL}/api/admin/categories`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar as categorias.");
  }
  return res.json();
}

export async function createAdminCategory(
  payload: {
    name: string;
    description?: string;
    iconName?: string;
    displayOrder?: number;
  },
  token: string
): Promise<AdminCategory> {
  const res = await fetch(`${API_BASE_URL}/api/admin/categories`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível criar a categoria.");
  }
  return data;
}

export async function updateAdminCategory(
  categoryId: string,
  payload: {
    name?: string;
    description?: string;
    iconName?: string;
    displayOrder?: number;
    active?: boolean;
  },
  token: string
): Promise<AdminCategory> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/categories/${encodeURIComponent(categoryId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível actualizar a categoria.");
  }
  return res.json();
}

export async function associateSupplierProduct(
  supplierId: string,
  payload: {
    productId: string;
    costPriceMzn: number;
    leadTimeDays?: number;
    supplierSku?: string;
    available: boolean;
  },
  token: string
): Promise<{ id: string; supplier: string; product: string }> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/suppliers/${encodeURIComponent(supplierId)}/products`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível associar o produto.");
  }
  return data;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalMzn: number;
  deliveryCity: string;
  deliveryNeighborhood: string;
  deliveryAddress: string;
  createdAt: string;
}

export interface CustomerAddress {
  id: string;
  label: string;
  city: string;
  neighborhood: string;
  streetDetails: string;
  referencePoint: string | null;
  isDefault: boolean;
}

export async function fetchCustomerOrders(
  token: string
): Promise<CustomerOrder[]> {
  const res = await fetch(`${API_BASE_URL}/api/customer/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar as suas encomendas.");
  }
  return res.json();
}

export async function fetchCustomerAddresses(
  token: string
): Promise<CustomerAddress[]> {
  const res = await fetch(`${API_BASE_URL}/api/customer/addresses`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar os seus endereços.");
  }
  return res.json();
}

export async function createCustomerAddress(
  payload: {
    label: string;
    city: string;
    neighborhood: string;
    streetDetails: string;
    referencePoint?: string;
    isDefault: boolean;
  },
  token: string
): Promise<CustomerAddress> {
  const res = await fetch(`${API_BASE_URL}/api/customer/addresses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("Não foi possível guardar o endereço.");
  }
  return res.json();
}

export interface ProductReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export async function fetchFavorites(token: string): Promise<string[]> {
  const res = await fetch(`${API_BASE_URL}/api/customer/favorites`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) return [];
  return res.json();
}

export async function toggleFavorite(
  productId: string,
  token: string
): Promise<{ favorited: boolean }> {
  const res = await fetch(
    `${API_BASE_URL}/api/customer/favorites/${encodeURIComponent(productId)}`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível actualizar os favoritos.");
  }
  return res.json();
}

export async function fetchProductReviews(
  slug: string
): Promise<ProductReview[]> {
  const res = await fetch(
    `${API_BASE_URL}/api/products/${encodeURIComponent(slug)}/reviews`,
    { cache: "no-store" }
  );
  if (!res.ok) return [];
  return res.json();
}

export async function createProductReview(
  slug: string,
  payload: { rating: number; comment: string },
  token: string
): Promise<{
  review: ProductReview;
  ratingAverage: number;
  reviewCount: number;
}> {
  const res = await fetch(
    `${API_BASE_URL}/api/products/${encodeURIComponent(slug)}/reviews`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível enviar a avaliação.");
  }
  return res.json();
}

export interface AdminPromotion {
  id: string;
  code: string;
  description: string | null;
  discountPercent: number;
  minOrderMzn: number;
  validFrom: string | null;
  validUntil: string | null;
  active: boolean;
}

export async function fetchAdminPromotions(
  token: string
): Promise<AdminPromotion[]> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promotions`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Não foi possível carregar as promoções.");
  }
  return res.json();
}

export async function createAdminPromotion(
  payload: {
    code: string;
    description?: string;
    discountPercent: number;
    minOrderMzn?: number;
    validUntil?: string;
  },
  token: string
): Promise<AdminPromotion> {
  const res = await fetch(`${API_BASE_URL}/api/admin/promotions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível criar o código promocional.");
  }
  return data;
}

export async function updateAdminPromotion(
  promotionId: string,
  payload: {
    description?: string;
    discountPercent?: number;
    minOrderMzn?: number;
    validUntil?: string;
    active?: boolean;
  },
  token: string
): Promise<AdminPromotion> {
  const res = await fetch(
    `${API_BASE_URL}/api/admin/promotions/${encodeURIComponent(promotionId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    throw new Error("Não foi possível actualizar o código promocional.");
  }
  return res.json();
}

export async function uploadAdminImage(
  file: File,
  token: string
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE_URL}/api/admin/uploads`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Não foi possível carregar a imagem.");
  }
  return `${API_BASE_URL}${data.url}`;
}
