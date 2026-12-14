import { index, integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { CartItem } from "@paycheckout/contracts";

export const checkoutSessions = pgTable("checkout_sessions", {
  id: text("id").primaryKey(),
  status: text("status", { enum: ["open", "paid"] }).notNull().default("open"),
  currency: text("currency", { enum: ["ARS", "USD"] }).notNull(),
  items: jsonb("items").$type<CartItem[]>().notNull(),
  subtotal: integer("subtotal").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const paymentAttempts = pgTable(
  "payment_attempts",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => checkoutSessions.id, { onDelete: "cascade" }),
    method: text("method", { enum: ["card", "mercado_pago", "bank_transfer"] }).notNull(),
    status: text("status", { enum: ["approved", "declined"] }).notNull(),
    reference: text("reference").notNull(),
    declineReason: text("decline_reason"),
    fee: integer("fee").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payment_attempts_session_idx").on(t.sessionId)],
);
