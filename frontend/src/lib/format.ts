import { DeliveryType, PaymentMethod } from "@/types/store";

export function formatMzn(value: number): string {
  return (
    new Intl.NumberFormat("pt-MZ", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value) + " MT"
  );
}

export function calculateDeliveryFee(
  city: string,
  deliveryType: DeliveryType,
  subtotalMzn: number
): number {
  if (deliveryType === "PONTO_RECOLHA") {
    return 0;
  }
  if (subtotalMzn >= 5000) {
    return 0;
  }
  if (city === "Matola") {
    return deliveryType === "PARCEIRO" ? 250 : 200;
  }
  return deliveryType === "PARCEIRO" ? 200 : 150;
}

export function getPaymentInstructions(
  method: PaymentMethod,
  orderNumber: string
): { title: string; account?: string; details: string } {
  switch (method) {
    case "MPESA":
      return {
        title: "Pagamento via M-Pesa",
        account: "84 000 0000 (noAmigo Moçambique)",
        details: `Envia o valor total para o número acima indicando a referência ${orderNumber}.`,
      };
    case "EMOLA":
      return {
        title: "Pagamento via e-Mola",
        account: "86 000 0000 (noAmigo Moçambique)",
        details: `Envia o valor total para o número acima indicando a referência ${orderNumber}.`,
      };
    case "MKESH":
      return {
        title: "Pagamento via mKesh",
        account: "82 000 0000 (noAmigo Moçambique)",
        details: `Envia o valor total para o número acima indicando a referência ${orderNumber}.`,
      };
    case "CARTAO":
      return {
        title: "Pagamento com Cartão",
        details: `A nossa equipa enviará o link seguro de pagamento para a encomenda ${orderNumber} via WhatsApp.`,
      };
    case "PAGAMENTO_ENTREGA":
      return {
        title: "Pagamento na Entrega",
        details: "Prepara o valor em numerário ou solicita POS no acto da entrega.",
      };
  }
}
