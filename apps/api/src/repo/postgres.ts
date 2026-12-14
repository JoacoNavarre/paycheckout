import type { CheckoutSession, PaymentAttempt } from "@paycheckout/contracts";
import { and, asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { checkoutSessions, paymentAttempts } from "../db/schema";
import { SessionNotOpenError, type SessionRepo } from "./types";

export function createPostgresRepo(url: string): SessionRepo & { close(): Promise<void> } {
  // `prepare: false` keeps it compatible with poolers like Neon/Supabase pgbouncer.
  const client = postgres(url, { prepare: false, max: 5 });
  const db = drizzle(client);

  async function get(id: string): Promise<CheckoutSession | null> {
    const [row] = await db.select().from(checkoutSessions).where(eq(checkoutSessions.id, id));
    if (!row) return null;
    const attempts = await db
      .select()
      .from(paymentAttempts)
      .where(eq(paymentAttempts.sessionId, id))
      .orderBy(asc(paymentAttempts.createdAt));
    return {
      id: row.id,
      status: row.status,
      currency: row.currency,
      items: row.items,
      subtotal: row.subtotal,
      createdAt: row.createdAt.toISOString(),
      attempts: attempts.map((a) => ({
        id: a.id,
        method: a.method,
        status: a.status,
        reference: a.reference,
        fee: a.fee,
        createdAt: a.createdAt.toISOString(),
        ...(a.declineReason ? { declineReason: a.declineReason } : {}),
      })),
    };
  }

  return {
    get,

    async create(s) {
      await db.insert(checkoutSessions).values({
        id: s.id,
        status: s.status,
        currency: s.currency,
        items: s.items,
        subtotal: s.subtotal,
        createdAt: new Date(s.createdAt),
      });
    },

    async addAttempt(sessionId, attempt: PaymentAttempt) {
      await db.transaction(async (tx) => {
        // Row lock: concurrent pay requests for the same session serialize here.
        const [row] = await tx
          .select({ status: checkoutSessions.status })
          .from(checkoutSessions)
          .where(eq(checkoutSessions.id, sessionId))
          .for("update");
        if (!row || row.status !== "open") throw new SessionNotOpenError(sessionId);

        await tx.insert(paymentAttempts).values({
          ...attempt,
          sessionId,
          declineReason: attempt.declineReason ?? null,
          createdAt: new Date(attempt.createdAt),
        });
        if (attempt.status === "approved") {
          await tx
            .update(checkoutSessions)
            .set({ status: "paid" })
            .where(and(eq(checkoutSessions.id, sessionId), eq(checkoutSessions.status, "open")));
        }
      });
      const updated = await get(sessionId);
      if (!updated) throw new SessionNotOpenError(sessionId);
      return updated;
    },

    async close() {
      await client.end();
    },
  };
}
