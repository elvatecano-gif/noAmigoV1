"use client";

import React, { useEffect, useState } from "react";
import { X, Star, Truck, ShieldCheck, ShoppingBag, Heart } from "lucide-react";
import { Product } from "@/types/store";
import { formatMzn } from "@/lib/format";
import {
  createProductReview,
  fetchProductReviews,
  ProductReview,
} from "@/lib/api";

interface ProductModalProps {
  product: Product | null;
  relatedProducts: Product[];
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onSelectRelated: (product: Product) => void;
  authToken?: string | null;
  isFavorited?: boolean;
  onToggleFavorite?: (productId: string) => void;
  onReviewSubmitted?: (
    productId: string,
    ratingAverage: number,
    reviewCount: number
  ) => void;
}

export function ProductModal({
  product,
  relatedProducts,
  onClose,
  onAddToCart,
  onSelectRelated,
  authToken = null,
  isFavorited = false,
  onToggleFavorite,
  onReviewSubmitted,
}: ProductModalProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setReviewError(null);
    fetchProductReviews(product.slug)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [product]);

  if (!product) return null;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !comment.trim()) return;
    setSubmitting(true);
    setReviewError(null);
    try {
      const res = await createProductReview(
        product.slug,
        { rating, comment: comment.trim() },
        authToken
      );
      setReviews((prev) => [res.review, ...prev]);
      setComment("");
      setRating(5);
      onReviewSubmitted?.(
        product.id,
        Number(res.ratingAverage),
        res.reviewCount
      );
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : "Erro ao enviar avaliação."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute right-4 top-4 z-10 rounded-full bg-white/90 p-2 text-ink shadow hover:bg-brand-soft hover:text-brand transition cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid md:grid-cols-2">
          <div className="bg-brand-soft aspect-square md:aspect-auto">
            <img
              src={product.imageUrl || "/images/noamigo-logo.png"}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = "/images/noamigo-logo.png";
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              {product.categoryName} • SKU {product.sku}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-ink">
              {product.name}
            </h2>

            <div className="mt-3 flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 font-semibold text-ink">
                <Star className="h-4 w-4 fill-brand text-brand" />
                {product.ratingAverage.toFixed(1)}
              </span>
              <span className="text-muted-foreground">
                {product.reviewCount} avaliações
              </span>
            </div>

            <div className="mt-5">
              {product.compareAtPriceMzn && (
                <p className="text-sm text-muted-foreground line-through">
                  {formatMzn(product.compareAtPriceMzn)}
                </p>
              )}
              <p className="text-3xl font-extrabold text-brand">
                {formatMzn(product.priceMzn)}
              </p>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            <div className="mt-6 space-y-2.5 rounded-2xl bg-brand-soft p-4 text-xs text-ink">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-brand shrink-0" />
                <span>
                  Entrega estimada em Maputo & Matola:{" "}
                  <strong>{product.estimatedDeliveryDays} dias úteis</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand shrink-0" />
                <span>
                  Pagamento via M-Pesa, e-Mola, mKesh ou na entrega
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                onClick={() => {
                  onAddToCart(product);
                  onClose();
                }}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-bold text-white shadow-md hover:bg-brand-hover transition cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                Adicionar ao carrinho
              </button>
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(product.id)}
                  aria-label="Favorito"
                  className="rounded-2xl border border-border p-3.5 hover:border-brand transition cursor-pointer"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      isFavorited
                        ? "fill-red-500 text-red-500"
                        : "text-ink/70"
                    }`}
                  />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Reviews */}
        <div className="border-t border-border p-6 space-y-4">
          <h3 className="text-sm font-bold text-ink">
            Avaliações ({reviews.length})
          </h3>

          {authToken ? (
            <form
              onSubmit={handleSubmitReview}
              className="rounded-2xl border border-border bg-muted/30 p-4 space-y-3"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-ink">Nota:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="cursor-pointer"
                    aria-label={`${star} estrelas`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        star <= rating
                          ? "fill-brand text-brand"
                          : "text-muted-foreground"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Partilha a tua experiência com este produto..."
                className="w-full rounded-xl border border-border bg-white px-3 py-2 text-xs focus:border-brand focus:outline-none"
              />
              {reviewError && (
                <p className="text-xs text-red-600">{reviewError}</p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white hover:bg-brand transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? "A enviar..." : "Enviar Avaliação"}
              </button>
            </form>
          ) : (
            <p className="text-xs text-muted-foreground">
              Inicia sessão para deixar uma avaliação neste produto.
            </p>
          )}

          {reviews.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Ainda não existem comentários escritos para este produto.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-border p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink">{rev.authorName}</span>
                    <span className="flex items-center gap-1 font-semibold text-brand">
                      <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                      {rev.rating}/5
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {relatedProducts.length > 0 && (
          <div className="border-t border-border p-6 bg-muted/40">
            <h3 className="text-sm font-bold text-ink mb-3">
              Produtos relacionados
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {relatedProducts.map((rel) => (
                <button
                  key={rel.id}
                  onClick={() => onSelectRelated(rel)}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-white p-2 text-left hover:border-brand transition cursor-pointer"
                >
                  <img
                    src={rel.imageUrl}
                    alt={rel.name}
                    className="h-12 w-12 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink">
                      {rel.name}
                    </p>
                    <p className="text-xs font-semibold text-brand">
                      {formatMzn(rel.priceMzn)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
