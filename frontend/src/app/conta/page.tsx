"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Package,
  Plus,
  User,
  ExternalLink,
} from "lucide-react";
import {
  createCustomerAddress,
  CustomerAddress,
  CustomerOrder,
  fetchCustomerAddresses,
  fetchCustomerOrders,
} from "@/lib/api";
import { formatMzn } from "@/lib/format";

export default function CustomerAccountPage() {
  const [token, setToken] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const [tab, setTab] = useState<"orders" | "addresses">("orders");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [label, setLabel] = useState("Casa");
  const [city, setCity] = useState("Maputo");
  const [neighborhood, setNeighborhood] = useState("");
  const [streetDetails, setStreetDetails] = useState("");
  const [referencePoint, setReferencePoint] = useState("");
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("noamigo_token");
    const savedName = localStorage.getItem("noamigo_user");
    setToken(savedToken);
    setUserName(savedName);
    setReady(true);

    if (savedToken) {
      setLoading(true);
      Promise.all([
        fetchCustomerOrders(savedToken),
        fetchCustomerAddresses(savedToken),
      ])
        .then(([ordData, addrData]) => {
          setOrders(ordData);
          setAddresses(addrData);
        })
        .catch((err) => {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os seus dados."
          );
        })
        .finally(() => setLoading(false));
    }
  }, []);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !neighborhood.trim() || !streetDetails.trim()) return;
    setSavingAddr(true);
    setError(null);
    try {
      const created = await createCustomerAddress(
        {
          label: label.trim() || "Casa",
          city,
          neighborhood: neighborhood.trim(),
          streetDetails: streetDetails.trim(),
          referencePoint: referencePoint.trim() || undefined,
          isDefault: addresses.length === 0,
        },
        token
      );
      setAddresses((prev) => [created, ...prev]);
      setNeighborhood("");
      setStreetDetails("");
      setReferencePoint("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao guardar endereço."
      );
    } finally {
      setSavingAddr(false);
    }
  };

  if (!ready) return null;

  if (!token) {
    return (
      <div className="min-h-screen bg-brand-soft flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-brand-border bg-white p-8 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <User className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-ink">Minha Conta</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Inicia sessão na loja para acompanhar as tuas encomendas e gerir os
            teus endereços de entrega em Maputo e Matola.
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

  return (
    <div className="min-h-screen bg-muted/30 text-ink">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-ink hover:border-brand hover:text-brand transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Loja
            </Link>
            <span className="font-extrabold text-base">
              Minha Conta <span className="text-brand">noAmigo</span>
            </span>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            {userName}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setTab("orders")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "orders"
                ? "bg-brand text-white"
                : "bg-white border border-border text-ink hover:border-brand"
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Minhas Encomendas ({orders.length})
          </button>
          <button
            onClick={() => setTab("addresses")}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "addresses"
                ? "bg-brand text-white"
                : "bg-white border border-border text-ink hover:border-brand"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Endereços ({addresses.length})
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-border bg-white p-10 text-center text-sm text-muted-foreground">
            A carregar...
          </div>
        ) : tab === "orders" ? (
          <div className="rounded-2xl border border-border bg-white overflow-hidden">
            {orders.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                Ainda não fizeste nenhuma encomenda com esta conta.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-bold text-ink">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.deliveryCity} • {order.deliveryNeighborhood} •{" "}
                        {order.deliveryAddress}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="rounded-full bg-brand-soft border border-brand-border px-3 py-1 text-xs font-bold text-brand">
                        {order.status}
                      </span>
                      <span className="font-extrabold text-sm">
                        {formatMzn(order.totalMzn)}
                      </span>
                      <Link
                        href={`/encomendas/${order.orderNumber}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                      >
                        Acompanhar
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            <form
              onSubmit={handleAddAddress}
              className="rounded-2xl border border-border bg-white p-5 space-y-3 h-fit"
            >
              <h2 className="text-sm font-extrabold text-ink flex items-center gap-2">
                <Plus className="h-4 w-4 text-brand" />
                Novo Endereço
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Etiqueta
                </label>
                <input
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Casa, Trabalho..."
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Cidade
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-border bg-white px-3 py-2 text-sm focus:border-brand focus:outline-none"
                >
                  <option value="Maputo">Maputo</option>
                  <option value="Matola">Matola</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Bairro
                </label>
                <input
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Polana Cimento"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Rua / Casa / Av.
                </label>
                <input
                  required
                  value={streetDetails}
                  onChange={(e) => setStreetDetails(e.target.value)}
                  placeholder="Ex: Av. Julius Nyerere 120"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Ponto de referência (opcional)
                </label>
                <input
                  value={referencePoint}
                  onChange={(e) => setReferencePoint(e.target.value)}
                  placeholder="Ex: Próximo à farmácia"
                  className="w-full rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingAddr}
                className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-hover transition cursor-pointer disabled:opacity-60"
              >
                {savingAddr ? "A guardar..." : "Guardar Endereço"}
              </button>
            </form>

            <div className="md:col-span-2 rounded-2xl border border-border bg-white overflow-hidden">
              {addresses.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  Ainda não tens endereços guardados.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="p-4">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-ink">{addr.label}</p>
                        {addr.isDefault && (
                          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">
                            Principal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {addr.city} • {addr.neighborhood} • {addr.streetDetails}
                        {addr.referencePoint
                          ? ` (${addr.referencePoint})`
                          : ""}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
