import { z } from "zod";

/** All money values are integer minor units (cents) to avoid float errors. */
export const Currency = z.enum(["ARS", "USD"]);
export type Currency = z.infer<typeof Currency>;

export const PaymentMethodId = z.enum(["card", "mercado_pago", "bank_transfer"]);
export type PaymentMethodId = z.infer<typeof PaymentMethodId>;

export const PaymentMethod = z.object({
  id: PaymentMethodId,
  label: z.string(),
  description: z.string(),
  /** Fee in basis points (100 = 1%). */
  feeBps: z.number().int().nonnegative(),
  enabled: z.boolean(),
});
export type PaymentMethod = z.infer<typeof PaymentMethod>;

export const CartItem = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  unitPrice: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
});
export type CartItem = z.infer<typeof CartItem>;

export const CreateSessionInput = z.object({
  currency: Currency,
  items: z.array(CartItem).min(1).max(50),
});
export type CreateSessionInput = z.infer<typeof CreateSessionInput>;

export const SessionStatus = z.enum(["open", "paid"]);
export type SessionStatus = z.infer<typeof SessionStatus>;

export const PaymentAttempt = z.object({
  id: z.string(),
  method: PaymentMethodId,
  status: z.enum(["approved", "declined"]),
  /** Safe, displayable reference (e.g. "Visa •••• 4242"). Never raw card data. */
  reference: z.string(),
  declineReason: z.string().optional(),
  fee: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type PaymentAttempt = z.infer<typeof PaymentAttempt>;

export const CheckoutSession = z.object({
  id: z.string(),
  status: SessionStatus,
  currency: Currency,
  items: z.array(CartItem),
  subtotal: z.number().int().nonnegative(),
  attempts: z.array(PaymentAttempt),
  createdAt: z.string(),
});
export type CheckoutSession = z.infer<typeof CheckoutSession>;

export const CardPayment = z.object({
  method: z.literal("card"),
  holder: z.string().trim().min(2).max(80),
  number: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{13,19}$/, "Card number must have 13-19 digits")),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY"),
  cvc: z.string().regex(/^\d{3,4}$/, "CVC must have 3-4 digits"),
});

export const MercadoPagoPayment = z.object({
  method: z.literal("mercado_pago"),
  email: z.email(),
});

export const BankTransferPayment = z.object({
  method: z.literal("bank_transfer"),
});

export const PayInput = z.discriminatedUnion("method", [
  CardPayment,
  MercadoPagoPayment,
  BankTransferPayment,
]);
export type PayInput = z.infer<typeof PayInput>;

export const ApiError = z.object({
  error: z.string(),
  message: z.string(),
  issues: z.record(z.string(), z.array(z.string())).optional(),
});
export type ApiError = z.infer<typeof ApiError>;

export function subtotalOf(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
}

export function feeFor(amount: number, feeBps: number): number {
  return Math.round((amount * feeBps) / 10_000);
}

export function formatMoney(cents: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "ARS" ? "es-AR" : "en-US", {
    style: "currency",
    currency,
  }).format(cents / 100);
}
