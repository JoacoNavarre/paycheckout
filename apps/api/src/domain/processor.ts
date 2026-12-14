import type { PayInput } from "@paycheckout/contracts";

export type ProcessorResult =
  | { status: "approved"; reference: string }
  | { status: "declined"; reference: string; declineReason: string };

/** Test card numbers with deterministic outcomes (Stripe-style). */
export const TEST_CARDS = {
  declined: "4000000000000002",
  insufficientFunds: "4000000000009995",
} as const;

export function luhnValid(num: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export function cardBrand(num: string): string {
  if (/^4/.test(num)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(num)) return "Mastercard";
  if (/^3[47]/.test(num)) return "Amex";
  return "Card";
}

function isExpired(expiry: string, now: Date): boolean {
  const [mm, yy] = expiry.split("/").map(Number) as [number, number];
  // A card is valid through the last day of its expiry month.
  const firstOfNextMonth = new Date(Date.UTC(2000 + yy, mm, 1));
  return now >= firstOfNextMonth;
}

function maskEmail(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user.slice(0, 2)}***@${domain}`;
}

/**
 * Mock payment processor. Swap for a real gateway adapter (Stripe,
 * Mercado Pago) behind this same function signature.
 */
export function processPayment(input: PayInput, now: Date = new Date()): ProcessorResult {
  switch (input.method) {
    case "card": {
      const reference = `${cardBrand(input.number)} •••• ${input.number.slice(-4)}`;
      if (!luhnValid(input.number)) {
        return { status: "declined", reference, declineReason: "invalid_number" };
      }
      if (isExpired(input.expiry, now)) {
        return { status: "declined", reference, declineReason: "expired_card" };
      }
      if (input.number === TEST_CARDS.declined) {
        return { status: "declined", reference, declineReason: "card_declined" };
      }
      if (input.number === TEST_CARDS.insufficientFunds) {
        return { status: "declined", reference, declineReason: "insufficient_funds" };
      }
      return { status: "approved", reference };
    }
    case "mercado_pago": {
      const reference = `Mercado Pago · ${maskEmail(input.email)}`;
      if (input.email.endsWith("@decline.test")) {
        return { status: "declined", reference, declineReason: "account_rejected" };
      }
      return { status: "approved", reference };
    }
    case "bank_transfer":
      return { status: "approved", reference: "Bank transfer · CVU" };
  }
}
