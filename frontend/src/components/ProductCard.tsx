"use client";

import React from "react";
import { Heart, Plus, Star, Truck } from "lucide-react";
import { Product } from "@/types/store";
import { formatMzn } from "@/lib/format";

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  isFavorited?: boolean;
  onToggleFavorite?: (productId: string) => void;
}

export function ProductCard({
  product,
  onSelect,
  onAddToCart,
  isFavorited = false,
  onToggleFavorite,
}: ProductCardProps) {
  const discount =
    product.compareAtPriceMzn && product.compareAtPriceMzn > product.priceMzn
      ? Math.round(
          ((product.compareAtPriceMzn - product.priceMzn) /
            product.compareAtPriceMzn) *
            100
        )
      : null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white transition hover:border-brand-border hover:shadow-lg hover:shadow-brand/5">
      <div
        onClick={() => onSelect(product)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-brand-soft cursor-pointer"
      >
        <img
          src={product.imageUrl || "/images/noamigo-logo.png"}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = "/images/noamigo-logo.png";
          }}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {discount && (
          <span className="absolute top-3 left-3 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white shadow-sm">
            -{discount}%
          </span>
        )}
        {product.featured && (
          <span className="absolute top-3 right-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold text-white">
            Popular
          </span>
        )}
        {onToggleFavorite && (
          <button
            type="button"
            aria-label={isFavorited ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(product.id);
            }}
            className="absolute bottom-3 right-3 rounded-full bg-white/95 p-2 shadow-sm hover:scale-105 transition cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${
                isFavorited
                  ? "fill-red-500 text-red-500"
                  : "text-ink/70 hover:text-brand"
              }`}
            />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-brand">
          {product.categoryName}
        </span>

        <h3
          onClick={() => onSelect(product)}
          className="mt-1 line-clamp-2 text-base font-bold text-ink group-hover:text-brand transition cursor-pointer"
        >
          {product.name}
        </h3>

        <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 font-medium text-ink">
            <Star className="h-3.5 w-3.5 fill-brand text-brand" />
            {product.ratingAverage.toFixed(1)}
            <span className="text-muted-foreground">({product.reviewCount})</span>
          </span>
          <span className="flex items-center gap-1">
            <Truck className="h-3.5 w-3.5 text-brand" />
            {product.estimatedDeliveryDays}d úteis
          </span>
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between gap-2">
          <div>
            {product.compareAtPriceMzn && (
              <p className="text-xs text-muted-foreground line-through">
                {formatMzn(product.compareAtPriceMzn)}
              </p>
            )}
            <p className="text-lg font-extrabold text-ink">
              {formatMzn(product.priceMzn)}
            </p>
          </div>

          <button
            onClick={() => onAddToCart(product)}
            className="flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-hover active:scale-95 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Adicionar
          </button>
        </div>
      </div>
    </article>
  );
}
