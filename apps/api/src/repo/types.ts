import type { CheckoutSession, PaymentAttempt } from "@paycheckout/contracts";

export class SessionNotOpenError extends Error {
  constructor(id: string) {
    super(`Session ${id} is not open`);
  }
}

export interface SessionRepo {
  create(session: CheckoutSession): Promise<void>;
  get(id: string): Promise<CheckoutSession | null>;
  /**
   * Atomically records an attempt. If it was approved, the session moves to
   * "paid". Throws SessionNotOpenError if the session was already paid, so two
   * concurrent requests can never both charge the customer.
   */
  addAttempt(sessionId: string, attempt: PaymentAttempt): Promise<CheckoutSession>;
}
