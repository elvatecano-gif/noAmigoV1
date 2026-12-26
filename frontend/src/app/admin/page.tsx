"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Package,
  Truck,
  Users,
  ShieldCheck,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  AdminCategory,
  AdminOrderSummary,
  AdminProduct,
  AdminPromotion,
  AdminSupplier,
  associateSupplierProduct,
  createAdminCategory,
  createAdminProduct,
  createAdminPromotion,
  createAdminSupplier,
  fetchAdminCategories,
  fetchAdminOrders,
  fetchAdminProducts,
  fetchAdminPromotions,
  fetchAdminSuppliers,
  fetchCategories,
  updateAdminCategory,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminPromotion,
  uploadAdminImage,
} from "@/lib/api";
import { formatMzn } from "@/lib/format";
import { Category, OrderStatus } from "@/types/store";

const ORDER_STATUSES: OrderStatus[] = [
  "PENDENTE",
  "AGUARDANDO_PAGAMENTO",
  "AGUARDANDO_CONFIRMACAO",
  "CONFIRMADA",
  "EM_PROCESSAMENTO",
  "AGUARDANDO_FORNECEDOR",
  "PREPARADA",
  "EM_TRANSITO",
  "ENTREGUE",
  "CANCELADA",
  "DEVOLVIDA",
];

const STAFF_ROLES = [
  "ROLE_ADMIN",
  "ROLE_GESTOR_ENCOMENDAS",
  "ROLE_GESTOR_ENTREGAS",
];

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const [tab, setTab] = useState<"orders" | "products" | "categories" | "promotions" | "suppliers">("orders");
  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [adminCategories, setAdminCategories] = useState<AdminCategory[]>([]);
  const [promotions, setPromotions] = useState<AdminPromotion[]>([]);
  const [suppliers, setSuppliers] = useState<AdminSupplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState("");
  const [prodSku, setProdSku] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodComparePrice, setProdComparePrice] = useState("");
  const [prodCategoryId, setProdCategoryId] = useState("");
  const [prodImageUrl, setProdImageUrl] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [prodDesc, setProdDesc] = useState("");
  const [prodFeatured, setProdFeatured] = useState(false);
  const [creatingProd, setCreatingProd] = useState(false);

  const [promoCode, setPromoCode] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoDiscount, setPromoDiscount] = useState("10");
  const [promoMinOrder, setPromoMinOrder] = useState("0");
  const [creatingPromo, setCreatingPromo] = useState(false);

  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catIcon, setCatIcon] = useState("Smartphone");
  const [creatingCat, setCreatingCat] = useState(false);

  const [supName, setSupName] = useState("");
  const [supContact, setSupContact] = useState("");
  const [supWhatsapp, setSupWhatsapp] = useState("");
  const [supCity, setSupCity] = useState("Maputo");
  const [supLeadDays, setSupLeadDays] = useState(2);
  const [creatingSup, setCreatingSup] = useState(false);

  const [assocSupId, setAssocSupId] = useState("");
  const [assocProdId, setAssocProdId] = useState("");
  const [assocCost, setAssocCost] = useState("");
  const [assocSku, setAssocSku] = useState("");
  const [associating, setAssociating] = useState(false);

  const isAdmin = roles.includes("ROLE_ADMIN");
  const isStaff = roles.some((r) => STAFF_ROLES.includes(r));
  const canManageSuppliers = roles.some((r) =>
    ["ROLE_ADMIN", "ROLE_GESTOR_ENCOMENDAS"].includes(r)
  );

  const loadData = async (authToken: string, userRoles: string[]) => {
    setLoading(true);
    setError(null);
    try {
      const ordData = await fetchAdminOrders(authToken);
      setOrders(ordData);
      if (
        userRoles.some((r) =>
          ["ROLE_ADMIN", "ROLE_GESTOR_ENCOMENDAS"].includes(r)
        )
      ) {
        const [supData, catsData] = await Promise.all([
          fetchAdminSuppliers(authToken),
          fetchCategories(),
        ]);
        setSuppliers(supData);
        setCategories(catsData);
        if (catsData.length > 0 && !prodCategoryId) {
          setProdCategoryId(catsData[0].id);
        }
        if (supData.length > 0 && !assocSupId) {
          setAssocSupId(supData[0].id);
        }
      }
      if (userRoles.includes("ROLE_ADMIN")) {
        const [prodData, admCatData, promoData] = await Promise.all([
          fetchAdminProducts(authToken),
          fetchAdminCategories(authToken),
          fetchAdminPromotions(authToken),
        ]);
        setProducts(prodData);
        setAdminCategories(admCatData);
        setPromotions(promoData);
        if (prodData.length > 0 && !assocProdId) {
          setAssocProdId(prodData[0].id);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados administrativos."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem("noamigo_token");
    const savedUser = localStorage.getItem("noamigo_user");
    const savedRolesRaw = localStorage.getItem("noamigo_roles");
    let parsedRoles: string[] = [];
    if (savedRolesRaw) {
      try {
        parsedRoles = JSON.parse(savedRolesRaw);
      } catch {
        parsedRoles = [];
      }
    }
    setToken(savedToken);
    setUserName(savedUser);
    setRoles(parsedRoles);
    setReady(true);

    if (savedToken && parsedRoles.some((r) => STAFF_ROLES.includes(r))) {
      loadData(savedToken, parsedRoles);
    }
  }, []);

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    if (!token) return;
    setUpdatingOrderId(orderId);
    setError(null);
    try {
      await updateAdminOrderStatus(orderId, newStatus, token);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao actualizar estado."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !supName.trim()) return;
    setCreatingSup(true);
    setError(null);
    try {
      const created = await createAdminSupplier(
        {
          name: supName.trim(),
          contactName: supContact.trim() || undefined,
          whatsapp: supWhatsapp.trim() || undefined,
          city: supCity,
          defaultLeadTimeDays: supLeadDays,
        },
        token
      );
      setSuppliers((prev) => [...prev, created]);
      if (!assocSupId) setAssocSupId(created.id);
      setSupName("");
      setSupContact("");
      setSupWhatsapp("");
      setSuccessMsg(`Fornecedor "${created.name}" registado.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao registar fornecedor."
      );
    } finally {
      setCreatingSup(false);
    }
  };

  const startEditProduct = (p: AdminProduct) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdSku(p.sku);
    setProdPrice(String(p.priceMzn));
    setProdComparePrice(p.compareAtPriceMzn ? String(p.compareAtPriceMzn) : "");
    setProdCategoryId(p.categoryId);
    setProdImageUrl(p.imageUrl || "");
    setProdDesc(p.description || "");
    setProdFeatured(p.featured);
  };

  const cancelEditProduct = () => {
    setEditingProductId(null);
    setProdName("");
    setProdSku("");
    setProdPrice("");
    setProdComparePrice("");
    setProdImageUrl("");
    setProdDesc("");
    setProdFeatured(false);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !prodName.trim() || !prodCategoryId) return;
    setCreatingProd(true);
    setError(null);
    setSuccessMsg(null);
    try {
      if (editingProductId) {
        const updated = await updateAdminProduct(
          editingProductId,
          {
            name: prodName.trim(),
            description: prodDesc.trim(),
            priceMzn: Number(prodPrice),
            compareAtPriceMzn: prodComparePrice ? Number(prodComparePrice) : 0,
            categoryId: prodCategoryId,
            imageUrl: prodImageUrl.trim() || undefined,
            featured: prodFeatured,
          },
          token
        );
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProductId ? updated : p))
        );
        cancelEditProduct();
        setSuccessMsg(`Produto "${updated.name}" actualizado com sucesso.`);
      } else {
        if (!prodSku.trim()) return;
        const created = await createAdminProduct(
          {
            name: prodName.trim(),
            sku: prodSku.trim(),
            description: prodDesc.trim() || undefined,
            priceMzn: Number(prodPrice),
            compareAtPriceMzn: prodComparePrice
              ? Number(prodComparePrice)
              : undefined,
            categoryId: prodCategoryId,
            imageUrl: prodImageUrl.trim() || undefined,
            featured: prodFeatured,
            estimatedDeliveryDays: 2,
          },
          token
        );
        setProducts((prev) => [created, ...prev]);
        cancelEditProduct();
        setSuccessMsg(`Produto "${created.name}" criado com sucesso.`);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao guardar produto."
      );
    } finally {
      setCreatingProd(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !catName.trim()) return;
    setCreatingCat(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await createAdminCategory(
        {
          name: catName.trim(),
          description: catDesc.trim() || undefined,
          iconName: catIcon,
          displayOrder: adminCategories.length + 1,
        },
        token
      );
      setAdminCategories((prev) => [...prev, created]);
      setCatName("");
      setCatDesc("");
      setSuccessMsg(`Categoria "${created.name}" criada com sucesso.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao criar categoria."
      );
    } finally {
      setCreatingCat(false);
    }
  };

  const handleToggleCategory = async (cat: AdminCategory) => {
    if (!token) return;
    setError(null);
    try {
      const updated = await updateAdminCategory(
        cat.id,
        { active: !cat.active },
        token
      );
      setAdminCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? updated : c))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao actualizar categoria."
      );
    }
  };

  const handleToggleProduct = async (
    product: AdminProduct,
    field: "active" | "featured"
  ) => {
    if (!token) return;
    setError(null);
    try {
      const updated = await updateAdminProduct(
        product.id,
        { [field]: !product[field] },
        token
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? updated : p))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao actualizar produto."
      );
    }
  };

  const handleAssociateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !assocSupId || !assocProdId || !assocCost) return;
    setAssociating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await associateSupplierProduct(
        assocSupId,
        {
          productId: assocProdId,
          costPriceMzn: Number(assocCost),
          supplierSku: assocSku.trim() || undefined,
          available: true,
        },
        token
      );
      setAssocCost("");
      setAssocSku("");
      setSuccessMsg(
        `Produto "${res.product}" associado ao fornecedor "${res.supplier}".`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao associar produto."
      );
    } finally {
      setAssociating(false);
    }
  };

  if (!ready) {
    return null;
  }

  if (!token || !isStaff) {
    return (
      <div className="min-h-screen bg-brand-soft flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-brand-border bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-ink">Acesso restrito</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta área é exclusiva para administradores e gestores da noAmigo.
            Entre na loja com uma conta autorizada.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar à loja
          </Link>
        </div>
      </div>
    );
  }

  const activeOrdersCount = orders.filter(
    (o) => !["ENTREGUE", "CANCELADA", "DEVOLVIDA"].includes(o.status)
  ).length;

  return (
    <div className="min-h-screen bg-muted/30 text-ink">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Loja
            </Link>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand" />
              <span className="font-extrabold text-base">
                Painel Administrativo <span className="text-brand">noAmigo</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block rounded-full bg-brand-soft border border-brand-border px-3 py-1 text-xs font-bold text-brand">
              {roles.join(", ")}
            </span>
            <span className="text-xs font-semibold text-muted-foreground">
              {userName}
            </span>
            <button
              onClick={() => loadData(token, roles)}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-brand hover:text-brand transition cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Actualizar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border bg-white p-5 flex items-center gap-4">
            <div className="rounded-xl bg-brand-soft p-3 text-brand">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Total de Encomendas
              </p>
              <p className="text-2xl font-extrabold text-ink">{orders.length}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 flex items-center gap-4">
            <div className="rounded-xl bg-brand-soft p-3 text-brand">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Em Curso / Pendentes
              </p>
              <p className="text-2xl font-extrabold text-ink">
                {activeOrdersCount}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-5 flex items-center gap-4">
            <div className="rounded-xl bg-brand-soft p-3 text-brand">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Fornecedores Activos
              </p>
              <p className="text-2xl font-extrabold text-ink">
                {suppliers.length}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setTab("orders")}
            className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "orders"
                ? "bg-brand text-white"
                : "bg-white border border-border text-ink hover:border-brand"
            }`}
          >
            Gestão de Encomendas ({orders.length})
          </button>
          {isAdmin && (
            <>
              <button
                onClick={() => setTab("products")}
                className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === "products"
                    ? "bg-brand text-white"
                    : "bg-white border border-border text-ink hover:border-brand"
                }`}
              >
                Produtos ({products.length})
              </button>
              <button
                onClick={() => setTab("categories")}
                className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === "categories"
                    ? "bg-brand text-white"
                    : "bg-white border border-border text-ink hover:border-brand"
                }`}
              >
                Categorias ({adminCategories.length})
              </button>
              <button
                onClick={() => setTab("promotions")}
                className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === "promotions"
                    ? "bg-brand text-white"
                    : "bg-white border border-border text-ink hover:border-brand"
                }`}
              >
                Promoções ({promotions.length})
              </button>
            </>
          )}
          {canManageSuppliers && (
            <button
              onClick={() => setTab("suppliers")}
              className={`rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                tab === "suppliers"
                  ? "bg-brand text-white"
                  : "bg-white border border-border text-ink hover:border-brand"
              }`}
            >
              Fornecedores ({suppliers.length})
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {successMsg}
          </div>
        )}

        {tab === "orders" && (
          <div className="rounded-2xl border border-border bg-white overflow-hidden">
            {orders.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                Ainda não existem encomendas registadas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs uppercase text-muted-foreground border-b border-border">
                    <tr>
                      <th className="px-4 py-3">Encomenda</th>
                      <th className="px-4 py-3">Cliente</th>
                      <th className="px-4 py-3">Cidade</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-bold text-ink">
                          <Link
                            href={`/encomendas/${order.orderNumber}`}
                            className="text-brand hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-ink">
                            {order.customerName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.customerPhone}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {order.deliveryCity}
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {formatMzn(order.totalMzn)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Estado da encomenda ${order.orderNumber}`}
                            value={order.status}
                            disabled={updatingOrderId === order.id}
                            onChange={(e) =>
                              handleStatusChange(
                                order.id,
                                e.target.value as OrderStatus
                              )
                            }
                            className="rounded-xl border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "products" && isAdmin && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateProduct}
              className="rounded-2xl border border-border bg-white p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                  <Plus className="h-4 w-4 text-brand" />
                  {editingProductId ? "Editar Produto" : "Novo Produto"}
                </h2>
                {editingProductId && (
                  <button
                    type="button"
                    onClick={cancelEditProduct}
                    className="text-xs font-semibold text-muted-foreground hover:text-brand cursor-pointer"
                  >
                    Cancelar
                  </button>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nome</label>
                <input
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ex: Teclado Mecânico Sem Fio"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">SKU</label>
                  <input
                    required={!editingProductId}
                    disabled={Boolean(editingProductId)}
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="TEC-004"
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none disabled:bg-muted/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Preço (MZN)
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    step="0.01"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="2500"
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Preço Anterior / Promo (MZN, opcional)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={prodComparePrice}
                  onChange={(e) => setProdComparePrice(e.target.value)}
                  placeholder="3000"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Categoria
                </label>
                <select
                  value={prodCategoryId}
                  onChange={(e) => setProdCategoryId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Imagem do Produto (URL ou Upload)
                </label>
                <div className="space-y-2">
                  <input
                    value={prodImageUrl}
                    onChange={(e) => setProdImageUrl(e.target.value)}
                    placeholder="/images/products/tec-001.jpg"
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-soft px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand cursor-pointer transition">
                      <span>{uploadingImg ? "A carregar..." : "Carregar ficheiro"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={uploadingImg}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !token) return;
                          setUploadingImg(true);
                          setError(null);
                          try {
                            const url = await uploadAdminImage(file, token);
                            setProdImageUrl(url);
                            setSuccessMsg("Imagem carregada com sucesso.");
                          } catch (err) {
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Erro ao carregar imagem."
                            );
                          } finally {
                            setUploadingImg(false);
                            e.target.value = "";
                          }
                        }}
                      />
                    </label>
                    {prodImageUrl && (
                      <img
                        src={prodImageUrl}
                        alt="Pré-visualização"
                        className="h-9 w-9 rounded-lg border border-border object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Descrição breve do produto"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={prodFeatured}
                  onChange={(e) => setProdFeatured(e.target.checked)}
                />
                Destacar como Popular
              </label>
              <button
                type="submit"
                disabled={creatingProd}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition cursor-pointer disabled:opacity-60"
              >
                {creatingProd
                  ? "A guardar..."
                  : editingProductId
                  ? "Guardar Alterações"
                  : "Criar Produto"}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-border bg-white overflow-hidden">
              <div className="divide-y divide-border">
                {products.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl || "/images/noamigo-logo.png"}
                        alt={p.name}
                        className="h-12 w-12 rounded-xl object-cover bg-brand-soft border border-border"
                      />
                      <div>
                        <p className="font-bold text-sm text-ink">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.sku} • {p.categoryName} • {formatMzn(p.priceMzn)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => startEditProduct(p)}
                        className="rounded-full border border-border px-3 py-1 text-xs font-bold text-ink hover:border-brand hover:text-brand cursor-pointer transition"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleToggleProduct(p, "featured")}
                        className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition ${
                          p.featured
                            ? "bg-brand-soft text-brand border border-brand-border"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {p.featured ? "Popular" : "Normal"}
                      </button>
                      <button
                        onClick={() => handleToggleProduct(p, "active")}
                        className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition ${
                          p.active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}
                      >
                        {p.active ? "Activo" : "Inactivo"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "categories" && isAdmin && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateCategory}
              className="rounded-2xl border border-border bg-white p-5 space-y-3 h-fit"
            >
              <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand" />
                Nova Categoria
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Nome</label>
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex: Alimentação e Bebidas"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Ícone
                </label>
                <select
                  value={catIcon}
                  onChange={(e) => setCatIcon(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                >
                  <option value="Smartphone">Smartphone</option>
                  <option value="Shirt">Shirt</option>
                  <option value="Sparkles">Sparkles</option>
                  <option value="Home">Home</option>
                  <option value="Briefcase">Briefcase</option>
                  <option value="Dumbbell">Dumbbell</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Descrição da categoria"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creatingCat}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition cursor-pointer disabled:opacity-60"
              >
                {creatingCat ? "A criar..." : "Criar Categoria"}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-border bg-white overflow-hidden">
              <div className="divide-y divide-border">
                {adminCategories.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm text-ink">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        /{c.slug} • Ícone: {c.iconName || "Smartphone"}
                      </p>
                    </div>
                    <button
                      onClick={() => handleToggleCategory(c)}
                      className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition ${
                        c.active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {c.active ? "Activa" : "Inactiva"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "promotions" && isAdmin && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!token) return;
                setCreatingPromo(true);
                setError(null);
                setSuccessMsg(null);
                try {
                  const created = await createAdminPromotion(
                    {
                      code: promoCode,
                      description: promoDesc.trim() || undefined,
                      discountPercent: Number(promoDiscount),
                      minOrderMzn: Number(promoMinOrder || 0),
                    },
                    token
                  );
                  setPromotions((prev) => [...prev, created]);
                  setPromoCode("");
                  setPromoDesc("");
                  setPromoDiscount("10");
                  setPromoMinOrder("0");
                  setSuccessMsg(`Código "${created.code}" criado.`);
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Erro ao criar código promocional."
                  );
                } finally {
                  setCreatingPromo(false);
                }
              }}
              className="rounded-2xl border border-border bg-white p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand" />
                Novo Código Promocional
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Código
                </label>
                <input
                  required
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Ex: NATAL15"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm uppercase focus:border-brand focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Desconto (%)
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={90}
                    step="0.01"
                    value={promoDiscount}
                    onChange={(e) => setPromoDiscount(e.target.value)}
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Mínimo (MZN)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={promoMinOrder}
                    onChange={(e) => setPromoMinOrder(e.target.value)}
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Descrição
                </label>
                <input
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="Ex: Campanha de fim de ano"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creatingPromo}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition cursor-pointer disabled:opacity-60"
              >
                {creatingPromo ? "A guardar..." : "Criar Promoção"}
              </button>
            </form>

            <div className="lg:col-span-2 rounded-2xl border border-border bg-white overflow-hidden">
              <div className="divide-y divide-border">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-sm text-ink">
                        {promo.code} — {promo.discountPercent}% de desconto
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {promo.description || "Sem descrição"} • Mínimo:{" "}
                        {formatMzn(promo.minOrderMzn || 0)}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        if (!token) return;
                        try {
                          const updated = await updateAdminPromotion(
                            promo.id,
                            { active: !promo.active },
                            token
                          );
                          setPromotions((prev) =>
                            prev.map((p) => (p.id === promo.id ? updated : p))
                          );
                        } catch {
                          setError("Não foi possível actualizar a promoção.");
                        }
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer transition ${
                        promo.active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-red-50 text-red-700 border border-red-200"
                      }`}
                    >
                      {promo.active ? "Activa" : "Inactiva"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "suppliers" && canManageSuppliers && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={handleCreateSupplier}
              className="rounded-2xl border border-border bg-white p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand" />
                Novo Fornecedor
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Nome</label>
                <input
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="Ex: TechMaputo Lda"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Contacto
                </label>
                <input
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  placeholder="Nome do responsável"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    WhatsApp
                  </label>
                  <input
                    value={supWhatsapp}
                    onChange={(e) => setSupWhatsapp(e.target.value)}
                    placeholder="+25884..."
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Prazo (dias)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={supLeadDays}
                    onChange={(e) => setSupLeadDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Cidade
                </label>
                <select
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                >
                  <option value="Maputo">Maputo</option>
                  <option value="Matola">Matola</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={creatingSup}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition cursor-pointer disabled:opacity-60"
              >
                {creatingSup ? "A guardar..." : "Registar Fornecedor"}
              </button>
            </form>

            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-2xl border border-border bg-white overflow-hidden">
                {suppliers.length === 0 ? (
                  <div className="p-10 text-center text-sm text-muted-foreground">
                    Nenhum fornecedor registado.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {suppliers.map((sup) => (
                      <div
                        key={sup.id}
                        className="p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-ink">{sup.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {sup.city} • Prazo: {sup.defaultLeadTimeDays}d
                            {sup.contactName ? ` • ${sup.contactName}` : ""}
                            {sup.whatsapp ? ` • ${sup.whatsapp}` : ""}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {suppliers.length > 0 && products.length > 0 && (
                <form
                  onSubmit={handleAssociateProduct}
                  className="rounded-2xl border border-border bg-white p-5 space-y-4"
                >
                  <h3 className="text-sm font-extrabold text-ink">
                    Associar Produto a Fornecedor
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Fornecedor
                      </label>
                      <select
                        value={assocSupId}
                        onChange={(e) => setAssocSupId(e.target.value)}
                        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      >
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Produto
                      </label>
                      <select
                        value={assocProdId}
                        onChange={(e) => setAssocProdId(e.target.value)}
                        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} — {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Preço de Custo (MZN)
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        step="0.01"
                        value={assocCost}
                        onChange={(e) => setAssocCost(e.target.value)}
                        placeholder="1500"
                        className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        SKU do Fornecedor (opcional)
                      </label>
                      <input
                        value={assocSku}
                        onChange={(e) => setAssocSku(e.target.value)}
                        placeholder="SUP-001"
                        className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={associating}
                    className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white hover:bg-brand transition cursor-pointer disabled:opacity-60"
                  >
                    {associating ? "A associar..." : "Associar Produto"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
