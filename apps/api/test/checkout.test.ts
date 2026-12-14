import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { TEST_CARDS, luhnValid } from "../src/domain/processor";

const NOW = new Date("2026-06-15T12:00:00Z");
type App = Awaited<ReturnType<typeof buildApp>>;

const cart = {
  currency: "ARS",
  items: [
    { sku: "tee", name: "T-shirt", unitPrice: 2500000, quantity: 2 },
    { sku: "cap", name: "Cap", unitPrice: 1200000, quantity: 1 },
  ],
};

const card = (number: string, expiry = "12/30") => ({
  method: "card",
  holder: "Ada Lovelace",
  number,
  expiry,
  cvc: "123",
});

let app: App;

beforeEach(async () => {
  app = await buildApp({ now: () => NOW });
});
afterEach(async () => {
  await app.close();
});

async function createSession() {
  const res = await app.inject({ method: "POST", url: "/checkout/sessions", payload: cart });
  expect(res.statusCode).toBe(201);
  return res.json().data as { id: string; subtotal: number };
}

describe("GET /payment-methods", () => {
  it("lists enabled methods with a cache header", async () => {
    const res = await app.inject({ method: "GET", url: "/payment-methods" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toContain("max-age=60");
    expect(res.json().data.map((m: { id: string }) => m.id)).toEqual([
      "card",
      "mercado_pago",
      "bank_transfer",
    ]);
  });
});

describe("checkout sessions", () => {
  it("creates a session and computes the subtotal server-side", async () => {
    const s = await createSession();
    expect(s.id).toMatch(/^cs_/);
    expect(s.subtotal).toBe(6200000);
  });

  it("rejects an invalid cart with field-level issues", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/checkout/sessions",
      payload: { currency: "EUR", items: [] },
    });
    expect(res.statusCode).toBe(400);
    expect(Object.keys(res.json().issues)).toEqual(expect.arrayContaining(["currency", "items"]));
  });

  it("returns 404 for an unknown session", async () => {
    const res = await app.inject({ method: "GET", url: "/checkout/sessions/cs_nope" });
    expect(res.statusCode).toBe(404);
  });
});

describe("POST /checkout/sessions/:id/pay", () => {
  it("approves a valid card, charges the fee and masks the number", async () => {
    const s = await createSession();
    const res = await app.inject({
      method: "POST",
      url: `/checkout/sessions/${s.id}/pay`,
      payload: card("4242 4242 4242 4242"),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.data.status).toBe("paid");
    expect(body.attempt.reference).toBe("Visa •••• 4242");
    expect(body.attempt.fee).toBe(185380); // 2.99% of 62,000.00
    expect(JSON.stringify(body)).not.toContain("4242424242424242");
  });

  it.each([
    [TEST_CARDS.declined, "12/30", "card_declined"],
    [TEST_CARDS.insufficientFunds, "12/30", "insufficient_funds"],
    ["4242424242424242", "05/26", "expired_card"],
    ["4242424242424241", "12/30", "invalid_number"],
  ])("declines %s (%s) with %s and keeps the session open", async (number, expiry, reason) => {
    const s = await createSession();
    const res = await app.inject({
      method: "POST",
      url: `/checkout/sessions/${s.id}/pay`,
      payload: card(number, expiry),
    });
    expect(res.statusCode).toBe(402);
    expect(res.json().attempt.declineReason).toBe(reason);
    expect(res.json().data.status).toBe("open");
  });

  it("allows a retry after a decline and records both attempts", async () => {
    const s = await createSession();
    await app.inject({
      method: "POST",
      url: `/checkout/sessions/${s.id}/pay`,
      payload: card(TEST_CARDS.declined),
    });
    const res = await app.inject({
      method: "POST",
      url: `/checkout/sessions/${s.id}/pay`,
      payload: { method: "bank_transfer" },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().data.attempts).toHaveLength(2);
    expect(res.json().attempt.fee).toBe(0);
  });

  it("never charges twice: a paid session returns 409", async () => {
    const s = await createSession();
    const pay = () =>
      app.inject({
        method: "POST",
        url: `/checkout/sessions/${s.id}/pay`,
        payload: { method: "mercado_pago", email: "ada@example.com" },
      });
    const results = await Promise.all([pay(), pay()]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([200, 409]);
  });

  it("validates method-specific fields", async () => {
    const s = await createSession();
    const res = await app.inject({
      method: "POST",
      url: `/checkout/sessions/${s.id}/pay`,
      payload: { method: "mercado_pago", email: "not-an-email" },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().issues.email).toBeDefined();
  });
});

describe("luhnValid", () => {
  it("accepts known-good numbers and rejects typos", () => {
    expect(luhnValid("4242424242424242")).toBe(true);
    expect(luhnValid("5555555555554444")).toBe(true);
    expect(luhnValid("4242424242424241")).toBe(false);
  });
});
