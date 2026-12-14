import type { PaymentMethod } from "@paycheckout/contracts";

/**
 * Catalog of payment methods. In production this would come from a
 * feature-flag / config service so methods can be toggled per merchant.
 */
export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  {
    id: "card",
    label: "Credit or debit card",
    description: "Visa, Mastercard and Amex. Approved instantly.",
    feeBps: 299,
    enabled: true,
  },
  {
    id: "mercado_pago",
    label: "Mercado Pago",
    description: "Pay with your Mercado Pago account balance.",
    feeBps: 150,
    enabled: true,
  },
  {
    id: "bank_transfer",
    label: "Bank transfer (CVU/CBU)",
    description: "No fees. Instant transfer between Argentine accounts.",
    feeBps: 0,
    enabled: true,
  },
];

export function findMethod(id: string): PaymentMethod | undefined {
  return PAYMENT_METHODS.find((m) => m.id === id && m.enabled);
}
