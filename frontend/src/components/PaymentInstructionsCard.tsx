"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { getPaymentInstructions } from "@/lib/format";
import { PaymentMethod } from "@/types/store";

interface PaymentInstructionsCardProps {
  method: PaymentMethod;
  orderNumber: string;
  className?: string;
}

export function PaymentInstructionsCard({
  method,
  orderNumber,
  className = "",
}: PaymentInstructionsCardProps) {
  const [copiedField, setCopiedField] = useState<"account" | "ref" | null>(null);
  const instr = getPaymentInstructions(method, orderNumber);

  const copyValue = async (value: string, field: "account" | "ref") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div
      className={`rounded-2xl border border-brand-border bg-white p-4 text-left text-xs space-y-2 ${className}`}
    >
      <p className="font-bold text-ink">{instr.title}</p>
      {instr.account && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-soft px-3 py-2">
          <span className="font-extrabold text-brand">{instr.account}</span>
          {instr.accountNumber && (
            <button
              type="button"
              onClick={() => copyValue(instr.accountNumber!, "account")}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-ink border border-border hover:border-brand hover:text-brand transition cursor-pointer shrink-0"
            >
              {copiedField === "account" ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copiar número
                </>
              )}
            </button>
          )}
        </div>
      )}
      <p className="text-muted-foreground">{instr.details}</p>
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-muted-foreground">
          Ref.: <strong className="text-ink">{orderNumber}</strong>
        </span>
        <button
          type="button"
          onClick={() => copyValue(orderNumber, "ref")}
          className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[11px] font-bold text-ink hover:border-brand hover:text-brand transition cursor-pointer"
        >
          {copiedField === "ref" ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              Copiada
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copiar referência
            </>
          )}
        </button>
      </div>
    </div>
  );
}
