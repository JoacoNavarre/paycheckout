import type { CartItem, Currency } from "@paycheckout/contracts";

/** Demo cart. In a real store this comes from the cart service. */
export const DEMO_CURRENCY: Currency = "ARS";

export const DEMO_CART: CartItem[] = [
  { sku: "tee-black-m", name: "Organic cotton T-shirt (M)", unitPrice: 2_500_000, quantity: 2 },
  { sku: "cap-navy", name: "Navy baseball cap", unitPrice: 1_200_000, quantity: 1 },
];
