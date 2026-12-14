import type { CheckoutSession, PaymentAttempt } from "@paycheckout/contracts";
import { SessionNotOpenError, type SessionRepo } from "./types";

export class MemorySessionRepo implements SessionRepo {
  private sessions = new Map<string, CheckoutSession>();

  async create(session: CheckoutSession) {
    this.sessions.set(session.id, structuredClone(session));
  }

  async get(id: string) {
    const s = this.sessions.get(id);
    return s ? structuredClone(s) : null;
  }

  async addAttempt(sessionId: string, attempt: PaymentAttempt) {
    const s = this.sessions.get(sessionId);
    if (!s || s.status !== "open") throw new SessionNotOpenError(sessionId);
    s.attempts.push(attempt);
    if (attempt.status === "approved") s.status = "paid";
    return structuredClone(s);
  }
}
