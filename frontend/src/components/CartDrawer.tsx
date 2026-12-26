"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, Trash2, Plus, Minus, CheckCircle2, MessageCircle, PackageSearch } from "lucide-react";
import {
  CartItem,
  DeliveryType,
  OrderConfirmation,
  PaymentMethod,
} from "@/types/store";
import { calculateDeliveryFee, formatMzn, getPaymentInstructions } from "@/lib/format";
import { createOrder } from "@/lib/api";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  selectedCity: string;
  authToken?: string | null;
}

export function CartDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  selectedCity,
  authToken,
}: CartDrawerProps) {
  const [step, setStep] = useState<"cart" | "checkout" | "success">("cart");
  const [promoInput, setPromoInput] = useState("");
  const [discountRate, setDiscountRate] = useState(0);
  const [promoMessage, setPromoMessage] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [city, setCity] = useState(selectedCity);
  const [neighborhood, setNeighborhood] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("PROPRIA");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MPESA");
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.product.priceMzn * item.quantity,
    0
  );
  const discount = Math.round(subtotal * discountRate);
  const deliveryFee =
    items.length > 0 ? calculateDeliveryFee(city, deliveryType, subtotal) : 0;
  const total = Math.max(0, subtotal - discount + deliveryFee);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === "NOAMIGO10") {
      setDiscountRate(0.1);
      setPromoMessage("Cupão NOAMIGO10 aplicado (10% de desconto).");
    } else {
      setDiscountRate(0);
      setPromoMessage("Cupão inválido. Experimente NOAMIGO10.");
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await createOrder(
        {
          customerName,
          customerPhone,
          deliveryCity: city,
          deliveryNeighborhood: neighborhood,
          deliveryAddress: address,
          deliveryType,
          paymentMethod,
          promoCode: discountRate > 0 ? "NOAMIGO10" : null,
          items: items.map((i) => ({
            productSku: i.product.sku,
            quantity: i.quantity,
          })),
        },
        authToken
      );
      setConfirmation(result);
      onClearCart();
      setStep("success");
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir a encomenda. Verifique a ligação ao servidor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep("cart");
    setConfirmation(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-extrabold text-ink">
            {step === "cart" && "O seu Carrinho"}
            {step === "checkout" && "Finalizar Encomenda"}
            {step === "success" && "Encomenda Registada"}
          </h2>
          <button
            onClick={resetAndClose}
            aria-label="Fechar carrinho"
            className="rounded-full p-2 text-muted-foreground hover:bg-brand-soft hover:text-brand transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === "cart" && (
            <>
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="h-16 w-16 rounded-full bg-brand-soft flex items-center justify-center mb-4">
                    <span className="text-2xl font-extrabold text-brand">:)</span>
                  </div>
                  <p className="text-base font-bold text-ink">
                    O seu carrinho está vazio
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Explore o catálogo e adicione os seus produtos favoritos.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="flex gap-3 rounded-2xl border border-border p-3"
                    >
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-20 w-20 rounded-xl object-cover shrink-0 bg-brand-soft"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-bold text-ink">
                          {product.name}
                        </p>
                        <p className="text-xs font-semibold text-brand mt-0.5">
                          {formatMzn(product.priceMzn)}
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center gap-2 rounded-lg border border-border px-2 py-1">
                            <button
                              onClick={() => onUpdateQty(product.id, -1)}
                              className="text-ink hover:text-brand cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-xs font-bold w-5 text-center">
                              {quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQty(product.id, 1)}
                              className="text-ink hover:text-brand cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            onClick={() => onRemoveItem(product.id)}
                            className="text-muted-foreground hover:text-red-600 transition cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Promo */}
                  <div className="pt-2">
                    <label className="text-xs font-semibold text-ink">
                      Código promocional
                    </label>
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="NOAMIGO10"
                        className="flex-1 rounded-xl border border-border px-3 py-2 text-sm focus:border-brand focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white hover:bg-brand transition cursor-pointer"
                      >
                        Aplicar
                      </button>
                    </div>
                    {promoMessage && (
                      <p className="mt-1.5 text-xs text-brand font-medium">
                        {promoMessage}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {step === "checkout" && (
            <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="rounded-2xl bg-brand-soft p-3 text-xs text-ink">
                Compra rápida disponível <strong>sem criar conta</strong>.
              </div>
              {submitError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {submitError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Nome completo *
                </label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Ana Mondlane"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+258 84 000 0000"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Cidade *
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none bg-white"
                  >
                    <option value="Maputo">Maputo</option>
                    <option value="Matola">Matola</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">
                    Bairro *
                  </label>
                  <input
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ex: Polana / Sommerschield"
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Endereço / Ponto de referência *
                </label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Av. Julius Nyerere, nº 123"
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Modalidade de entrega
                </label>
                <select
                  value={deliveryType}
                  onChange={(e) => setDeliveryType(e.target.value as DeliveryType)}
                  className="w-full rounded-xl border border-border px-3 py-2.5 text-sm focus:border-brand focus:outline-none bg-white"
                >
                  <option value="PROPRIA">Entrega noAmigo (150–200 MT)</option>
                  <option value="PARCEIRO">Parceiro Expresso (200–250 MT)</option>
                  <option value="PONTO_RECOLHA">Ponto de Recolha (Grátis)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Método de pagamento
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "MPESA", label: "M-Pesa" },
                      { id: "EMOLA", label: "e-Mola" },
                      { id: "MKESH", label: "mKesh" },
                      { id: "PAGAMENTO_ENTREGA", label: "Na entrega" },
                    ] as { id: PaymentMethod; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                        paymentMethod === m.id
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-border text-ink hover:border-brand-border"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}

          {step === "success" && confirmation && (
            <div className="flex flex-col items-center text-center py-8">
              <CheckCircle2 className="h-16 w-16 text-brand mb-4" />
              <h3 className="text-xl font-extrabold text-ink">
                Obrigado pela sua compra!
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                A sua encomenda{" "}
                <strong className="text-ink">{confirmation.orderNumber}</strong>{" "}
                foi registada com sucesso.
              </p>

              <div className="mt-6 w-full rounded-2xl border border-brand-border bg-brand-soft p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estado:</span>
                  <span className="font-bold text-brand">{confirmation.status}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pagamento:</span>
                  <span className="font-bold text-ink">
                    {confirmation.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total:</span>
                  <span className="font-bold text-ink">
                    {formatMzn(confirmation.totalMzn)}
                  </span>
                </div>
              </div>

              {(() => {
                const instr = getPaymentInstructions(
                  confirmation.paymentMethod,
                  confirmation.orderNumber
                );
                return (
                  <div className="mt-3 w-full rounded-2xl border border-border bg-muted/30 p-4 text-left text-xs space-y-1">
                    <p className="font-bold text-ink">{instr.title}</p>
                    {instr.account && (
                      <p className="font-extrabold text-brand">{instr.account}</p>
                    )}
                    <p className="text-muted-foreground">{instr.details}</p>
                  </div>
                );
              })()}

              <Link
                href={`/encomendas/${confirmation.orderNumber}`}
                onClick={resetAndClose}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-3 text-sm font-bold text-white hover:bg-brand-hover transition"
              >
                <PackageSearch className="h-4 w-4" />
                Acompanhar Encomenda
              </Link>

              <a
                href={`https://wa.me/258840000000?text=${encodeURIComponent(
                  `Olá noAmigo! Acabei de fazer a encomenda ${confirmation.orderNumber} (${formatMzn(confirmation.totalMzn)}, ${confirmation.paymentMethod}) para ${city}${neighborhood ? ` - ${neighborhood}` : ""}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink py-3 text-sm font-bold text-white hover:bg-brand transition"
              >
                <MessageCircle className="h-4 w-4" />
                Enviar Comprovativo no WhatsApp
              </a>
            </div>
          )}
        </div>

        {/* Footer totals */}
        {items.length > 0 && step !== "success" && (
          <div className="border-t border-border bg-muted/40 p-6 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatMzn(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-brand font-medium">
                  <span>Desconto</span>
                  <span>-{formatMzn(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Entrega ({city})</span>
                <span>{deliveryFee === 0 ? "Grátis" : formatMzn(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-ink pt-1 border-t border-border">
                <span>Total</span>
                <span>{formatMzn(total)}</span>
              </div>
            </div>

            {step === "cart" ? (
              <button
                onClick={() => setStep("checkout")}
                className="w-full rounded-2xl bg-brand py-3.5 text-sm font-bold text-white shadow hover:bg-brand-hover transition cursor-pointer"
              >
                Avançar para Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep("cart")}
                  className="rounded-2xl border border-border px-4 py-3.5 text-sm font-semibold text-ink hover:bg-white cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 rounded-2xl bg-brand py-3.5 text-sm font-bold text-white shadow hover:bg-brand-hover disabled:opacity-60 transition cursor-pointer"
                >
                  {submitting ? "A registar..." : "Confirmar Encomenda"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
