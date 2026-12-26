"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Smartphone,
  Shirt,
  Sparkles,
  Home,
  Briefcase,
  Dumbbell,
  Truck,
  ShieldCheck,
  MessageCircle,
  ArrowRight,
  SlidersHorizontal,
} from "lucide-react";
import { CATEGORIES as FALLBACK_CATEGORIES, PRODUCTS as FALLBACK_PRODUCTS } from "@/data/catalog";
import {
  AuthResponse,
  fetchCategories,
  fetchFavorites,
  fetchProducts,
  toggleFavorite,
} from "@/lib/api";
import { CartItem, Category, CategorySlug, Product } from "@/types/store";
import { WHATSAPP_NUMBER } from "@/lib/format";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { ProductModal } from "@/components/ProductModal";
import { CartDrawer } from "@/components/CartDrawer";
import { AuthModal } from "@/components/AuthModal";

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Smartphone: <Smartphone className="h-5 w-5" />,
  Shirt: <Shirt className="h-5 w-5" />,
  Sparkles: <Sparkles className="h-5 w-5" />,
  Home: <Home className="h-5 w-5" />,
  Briefcase: <Briefcase className="h-5 w-5" />,
  Dumbbell: <Dumbbell className="h-5 w-5" />,
};

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | "all">("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [selectedCity, setSelectedCity] = useState("Maputo");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [userRoles, setUserRoles] = useState<string[]>([]);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem("noamigo_token");
    const savedName = localStorage.getItem("noamigo_user");
    const savedRoles = localStorage.getItem("noamigo_roles");
    if (savedToken && savedName) {
      setAuthToken(savedToken);
      setUserName(savedName);
      if (savedRoles) {
        try {
          setUserRoles(JSON.parse(savedRoles));
        } catch {
          setUserRoles([]);
        }
      }
      fetchFavorites(savedToken)
        .then(setFavoriteIds)
        .catch(() => {});
    }

    fetchCategories()
      .then((cats) => {
        if (cats.length > 0) setCategories(cats);
      })
      .catch(() => {});

    fetchProducts()
      .then((prods) => {
        if (prods.length > 0) setProducts(prods);
      })
      .catch(() => {});
  }, []);

  const handleAuthSuccess = (auth: AuthResponse) => {
    setUserName(auth.fullName);
    setUserRoles(auth.roles || []);
    setAuthToken(auth.token);
    localStorage.setItem("noamigo_token", auth.token);
    localStorage.setItem("noamigo_user", auth.fullName);
    localStorage.setItem("noamigo_roles", JSON.stringify(auth.roles || []));
    fetchFavorites(auth.token)
      .then(setFavoriteIds)
      .catch(() => {});
  };

  const handleLogout = () => {
    setUserName(null);
    setUserRoles([]);
    setAuthToken(null);
    setFavoriteIds([]);
    localStorage.removeItem("noamigo_token");
    localStorage.removeItem("noamigo_user");
    localStorage.removeItem("noamigo_roles");
  };

  const handleToggleFavorite = async (productId: string) => {
    if (!authToken) {
      setIsAuthOpen(true);
      return;
    }
    try {
      const res = await toggleFavorite(productId, authToken);
      setFavoriteIds((prev) =>
        res.favorited
          ? [...new Set([...prev, productId])]
          : prev.filter((id) => id !== productId)
      );
    } catch {
      // Ignore transient errors
    }
  };

  const handleReviewSubmitted = (
    productId: string,
    ratingAverage: number,
    reviewCount: number
  ) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, ratingAverage, reviewCount } : p
      )
    );
    setActiveProduct((prev) =>
      prev && prev.id === productId
        ? { ...prev, ratingAverage, reviewCount }
        : prev
    );
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = products.filter((p) => {
      const matchesCat =
        selectedCategory === "all" || p.categorySlug === selectedCategory;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === "price_asc") {
      return [...filtered].sort((a, b) => a.priceMzn - b.priceMzn);
    }
    if (sortBy === "price_desc") {
      return [...filtered].sort((a, b) => b.priceMzn - a.priceMzn);
    }
    return [...filtered].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, searchQuery, selectedCategory, sortBy]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return products.filter(
      (p) =>
        p.categorySlug === activeProduct.categorySlug && p.id !== activeProduct.id
    ).slice(0, 3);
  }, [products, activeProduct]);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-ink">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        userName={userName}
        userRoles={userRoles}
        onLogout={handleLogout}
        selectedCity={selectedCity}
        onCityChange={setSelectedCity}
      />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-brand-border/60 bg-gradient-to-br from-brand-soft via-white to-brand-tint/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-3.5 py-1.5 text-xs font-bold text-ink shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
                  Lançamento em Maputo & Matola • Versão 1.0
                </div>

                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink leading-[1.08]">
                  Tudo o que procuras,{" "}
                  <span className="text-brand">num só lugar.</span>
                </h1>

                <p className="max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
                  Compre tecnologia, moda, beleza, casa, escritório e desporto com
                  fornecedores verificados, entrega rápida em Maputo e Matola e
                  pagamento por M-Pesa, e-Mola ou na entrega.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#catalogo"
                    className="inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-brand/25 hover:bg-brand-hover transition"
                  >
                    Explorar Catálogo
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <button
                    onClick={() => {
                      setSelectedCategory("tecnologia");
                      document
                        .getElementById("catalogo")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-6 py-3.5 text-sm font-bold text-ink hover:border-brand hover:text-brand transition cursor-pointer"
                  >
                    Ver Populares
                  </button>
                </div>
              </div>

              {/* Brand Feature Card */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl border border-brand-border bg-white p-6 sm:p-8 shadow-xl shadow-brand/10">
                  <div className="flex items-center gap-4 border-b border-border pb-5">
                    <img
                      src="/images/noamigo-logo.png"
                      alt="Logótipo noAmigo"
                      className="h-16 w-16 rounded-2xl border border-brand-border bg-brand-soft p-1 object-contain"
                    />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-brand">
                        Compra Segura
                      </p>
                      <h2 className="text-xl font-extrabold text-ink">
                        Experiência noAmigo
                      </h2>
                    </div>
                  </div>

                  <div className="mt-5 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                        <Truck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-ink">
                          Entregas em Maputo & Matola
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Entrega própria, parceiros ou pontos de recolha sem custos.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                        <ShieldCheck className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-ink">
                          Pagamentos locais flexíveis
                        </p>
                        <p className="text-xs text-muted-foreground">
                          M-Pesa, e-Mola, mKesh ou pagamento seguro no acto da entrega.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                        <MessageCircle className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-ink">
                          Atendimento directo no WhatsApp
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Confirmação imediata de stock e acompanhamento da encomenda.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-ink">
                Categorias Comerciais
              </h2>
              <p className="text-sm text-muted-foreground">
                Seleccione uma categoria para filtrar os produtos disponíveis.
              </p>
            </div>
            {selectedCategory !== "all" && (
              <button
                onClick={() => setSelectedCategory("all")}
                className="text-xs font-bold text-brand hover:underline cursor-pointer"
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  onClick={() =>
                    setSelectedCategory(active ? "all" : cat.slug)
                  }
                  className={`flex flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition cursor-pointer ${
                    active
                      ? "border-brand bg-brand text-white shadow-md shadow-brand/20"
                      : "border-border bg-white text-ink hover:border-brand-border hover:bg-brand-soft/60"
                  }`}
                >
                  <div
                    className={`rounded-xl p-2 ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-brand-soft text-brand"
                    }`}
                  >
                    {CATEGORY_ICONS[cat.iconName]}
                  </div>
                  <div>
                    <p className="text-xs font-bold leading-snug">{cat.name}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Catalog */}
        <section
          id="catalogo"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-ink">
                {selectedCategory === "all"
                  ? "Catálogo de Produtos"
                  : categories.find((c) => c.slug === selectedCategory)?.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                {filteredProducts.length} produtos encontrados
              </p>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              <select
                aria-label="Ordenar produtos"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "featured" | "price_asc" | "price_desc")
                }
                className="rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:outline-none"
              >
                <option value="featured">Populares primeiro</option>
                <option value="price_asc">Menor preço</option>
                <option value="price_desc">Maior preço</option>
              </select>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border py-16 text-center">
              <p className="text-base font-bold text-ink">
                Nenhum produto encontrado
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tente limpar os filtros ou pesquisar por outro termo.
              </p>
              <button
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                }}
                className="mt-4 rounded-full bg-brand px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Repor filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelect={setActiveProduct}
                  onAddToCart={handleAddToCart}
                  isFavorited={favoriteIds.includes(product.id)}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-ink text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/images/noamigo-logo.png"
                alt="noAmigo"
                className="h-9 w-9 rounded-xl bg-white p-0.5 object-contain"
              />
              <span className="text-xl font-extrabold">
                <span className="text-white">no</span>
                <span className="text-brand">Amigo</span>
              </span>
            </div>
            <p className="mt-3 text-sm text-white/70">
              Tudo o que procuras, num só lugar. Plataforma de comércio electrónico
              para Maputo e Matola.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-brand uppercase tracking-wider">
              Categorias
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-white/75">
              {categories.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => {
                      setSelectedCategory(c.slug);
                      document
                        .getElementById("catalogo")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="hover:text-brand transition cursor-pointer"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-brand uppercase tracking-wider">
              Atendimento
            </h3>
            <p className="mt-3 text-sm text-white/75">
              Maputo e Matola, Moçambique
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-hover transition"
            >
              <MessageCircle className="h-4 w-4" />
              Falar no WhatsApp
            </a>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs text-white/50">
          © 2026 noAmigo Moçambique. Todos os direitos reservados.
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductModal
        product={activeProduct}
        relatedProducts={relatedProducts}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        onSelectRelated={setActiveProduct}
        authToken={authToken}
        isFavorited={
          activeProduct ? favoriteIds.includes(activeProduct.id) : false
        }
        onToggleFavorite={handleToggleFavorite}
        onReviewSubmitted={handleReviewSubmitted}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        selectedCity={selectedCity}
        authToken={authToken}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
