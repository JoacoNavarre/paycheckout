const MESSAGES: Record<string, string> = {
  card_declined: "Your card was declined. Try another card or payment method.",
  insufficient_funds: "Insufficient funds. Try another card or payment method.",
  expired_card: "This card has expired.",
  invalid_number: "The card number is invalid. Check it and try again.",
  account_rejected: "Mercado Pago rejected the payment. Try another method.",
};

export function declineMessage(reason: string | undefined): string {
  return (reason && MESSAGES[reason]) ?? "The payment was declined. Try another method.";
}
