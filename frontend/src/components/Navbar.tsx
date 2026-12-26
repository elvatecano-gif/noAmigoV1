"use client";

import React from "react";
import Link from "next/link";
import { Search, ShoppingBag, User, MapPin, Menu, ShieldCheck } from "lucide-react";

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  userName: string | null;
  userRoles?: string[];
  onLogout: () => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
}

export function Navbar({
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenAuth,
  userName,
  userRoles = [],
  onLogout,
  selectedCity,
  onCityChange,
}: NavbarProps) {
  const isStaff = userRoles.some((r) =>
    ["ROLE_ADMIN", "ROLE_GESTOR_ENCOMENDAS", "ROLE_GESTOR_ENTREGAS"].includes(r)
  );
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      {/* Top announcement bar */}
      <div className="bg-ink text-white text-xs py-1.5 px-4">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-brand" />
            <span>
              Entregas rápidas em <strong>Maputo e Matola</strong> • Grátis acima de 5.000 MT
            </span>
          </p>
          <div className="hidden sm:flex items-center gap-4 text-white/80">
            <span>Cupão: <strong className="text-brand">NOAMIGO10</strong> (10% off)</span>
            <span>Suporte WhatsApp</span>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <a href="#top" className="flex items-center gap-2.5 shrink-0 group">
          <img
            src="/images/noamigo-logo.png"
            alt="noAmigo"
            className="h-10 w-10 rounded-xl object-contain bg-white border border-brand-border/60 p-0.5 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col leading-none">
            <span className="text-xl font-extrabold tracking-tight">
              <span className="text-ink">no</span>
              <span className="text-brand">Amigo</span>
            </span>
            <span className="text-[10px] text-muted-foreground font-medium hidden sm:block">
              Tudo o que procuras, num só lugar.
            </span>
          </div>
        </a>

        {/* Search bar */}
        <div className="flex-1 max-w-xl hidden md:block">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Pesquisar auscultadores, mochilas, skincare..."
              className="w-full rounded-full border border-border bg-muted/60 pl-10 pr-4 py-2 text-sm text-ink placeholder:text-muted-foreground focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20 transition"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* City selector */}
          <div className="hidden lg:flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1.5 text-xs font-medium text-ink">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            <select
              aria-label="Selecionar cidade"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="bg-transparent focus:outline-none cursor-pointer font-semibold"
            >
              <option value="Maputo">Maputo</option>
              <option value="Matola">Matola</option>
            </select>
          </div>

          {/* Auth */}
          {userName ? (
            <div className="flex items-center gap-2">
              {isStaff ? (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white hover:bg-brand transition"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                  <span>Painel Admin</span>
                </Link>
              ) : (
                <Link
                  href="/conta"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-ink bg-muted px-3 py-1.5 rounded-full hover:bg-brand-soft hover:text-brand transition"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>Olá, {userName.split(" ")[0]}</span>
                </Link>
              )}
              <button
                onClick={onLogout}
                className="text-xs font-medium text-muted-foreground hover:text-brand transition cursor-pointer"
              >
                Sair
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-sm font-medium text-ink hover:border-brand hover:text-brand transition cursor-pointer"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Entrar</span>
            </button>
          )}

          {/* Cart */}
          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-2 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-hover transition cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Carrinho</span>
            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <button
            className="md:hidden p-2 rounded-lg border border-border text-ink"
            aria-label="Pesquisar"
            onClick={() => {
              const el = document.getElementById("mobile-search");
              el?.focus();
            }}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile search */}
      <div className="md:hidden px-4 pb-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            id="mobile-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="O que procura hoje?"
            className="w-full rounded-full border border-border bg-muted/60 pl-10 pr-4 py-2 text-sm text-ink placeholder:text-muted-foreground focus:border-brand focus:bg-white focus:outline-none"
          />
        </div>
      </div>
    </header>
  );
}
