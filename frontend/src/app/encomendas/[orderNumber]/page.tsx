"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageCircle,
  Package,
  Truck,
} from "lucide-react";
import { TrackOrderResponse, trackOrder } from "@/lib/api";
import { formatMzn, getPaymentInstructions } from "@/lib/format";
import { OrderStatus } from "@/types/store";

const TIMELINE_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PENDENTE", label: "Encomenda recebida" },
  { status: "AGUARDANDO_PAGAMENTO", label: "Aguardando pagamento" },
  { status: "AGUARDANDO_CONFIRMACAO", label: "Aguardando confirmação" },
  { status: "CONFIRMADA", label: "Confirmada" },
  { status: "EM_PROCESSAMENTO", label: "Em processamento" },
  { status: "AGUARDANDO_FORNECEDOR", label: "Com o fornecedor" },
  { status: "PREPARADA", label: "Preparada para expedição" },
  { status: "EM_TRANSITO", label: "Em trânsito" },
  { status: "ENTREGUE", label: "Entregue" },
];

function TrackOrderContent() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params?.orderNumber || "";
  const [order, setOrder] = useState<TrackOrderResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderNumber) return;
    trackOrder(orderNumber)
      .then(setOrder)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Encomenda não encontrada.")
      )
      .finally(() => setLoading(false));
  }, [orderNumber]);

  const currentIdx = order
    ? TIMELINE_STEPS.findIndex((s) => s.status === order.status)
    : -1;

  return (
    <div className="min-h-screen bg-brand-soft/40 text-ink flex flex-col">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-4xl px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/images/noamigo-logo.png"
              alt="noAmigo"
              className="h-9 w-9 rounded-xl border border-brand-border object-contain p-0.5"
            />
            <span className="text-lg font-extrabold">
              <span className="text-ink">no</span>
              <span className="text-brand">Amigo</span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar à loja
          </Link>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10">
        <div className="rounded-3xl border border-border bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="rounded-2xl bg-brand-soft p-3 text-brand">
              <Package className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Acompanhamento de Encomenda
              </p>
              <h1 className="text-2xl font-extrabold text-ink">{orderNumber}</h1>
            </div>
          </div>

          {loading && (
            <p className="text-sm text-muted-foreground py-8">
              A consultar o estado da encomenda...
            </p>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {order && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-brand-soft p-4 text-sm">
                <div>
                  <span className="text-xs text-muted-foreground">Estado actual</span>
                  <p className="font-extrabold text-brand">{order.status}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Destino</span>
                  <p className="font-bold text-ink">{order.deliveryCity}</p>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Total</span>
                  <p className="font-bold text-ink">{formatMzn(order.totalMzn)}</p>
                </div>
              </div>

              {order.status === "AGUARDANDO_PAGAMENTO" && order.paymentMethod && (() => {
                const instr = getPaymentInstructions(
                  order.paymentMethod,
                  order.orderNumber
                );
                return (
                  <div className="rounded-2xl border border-brand-border bg-white p-4 text-xs space-y-1">
                    <p className="font-bold text-ink">{instr.title}</p>
                    {instr.account && (
                      <p className="font-extrabold text-brand">{instr.account}</p>
                    )}
                    <p className="text-muted-foreground">{instr.details}</p>
                  </div>
                );
              })()}

              <div>
                <h2 className="text-sm font-bold text-ink mb-4">
                  Progresso da Encomenda
                </h2>
                <div className="space-y-3">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const done = currentIdx >= idx;
                    return (
                      <div key={step.status} className="flex items-center gap-3">
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 text-brand shrink-0" />
                        ) : (
                          <Clock className="h-5 w-5 text-muted-foreground/40 shrink-0" />
                        )}
                        <span
                          className={`text-sm ${
                            done ? "font-bold text-ink" : "text-muted-foreground"
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2 border-t border-border">
                <a
                  href={`https://wa.me/258840000000?text=${encodeURIComponent(
                    `Olá noAmigo! Gostaria de saber sobre a encomenda ${order.orderNumber}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-hover transition"
                >
                  <MessageCircle className="h-4 w-4" />
                  Falar no WhatsApp
                </a>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-bold text-ink hover:border-brand hover:text-brand transition"
                >
                  <Truck className="h-4 w-4" />
                  Continuar a comprar
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-brand-soft/40 text-sm text-muted-foreground">
          A carregar encomenda...
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
