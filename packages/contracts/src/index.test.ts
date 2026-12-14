import { describe, expect, it } from "vitest";
import { PayInput, feeFor, subtotalOf } from "./index";

describe("contracts", () => {
  it("computes subtotal in cents", () => {
    expect(
      subtotalOf([
        { sku: "a", name: "A", unitPrice: 1050, quantity: 2 },
        { sku: "b", name: "B", unitPrice: 99, quantity: 1 },
      ]),
    ).toBe(2199);
  });

  it("rounds fees from basis points", () => {
    expect(feeFor(10_000, 299)).toBe(299);
    expect(feeFor(333, 150)).toBe(5);
  });

  it("normalizes card number spaces", () => {
    const parsed = PayInput.parse({
      method: "card",
      holder: "Ada Lovelace",
      number: "4242 4242 4242 4242",
      expiry: "12/30",
      cvc: "123",
    });
    expect(parsed.method === "card" && parsed.number).toBe("4242424242424242");
  });

  it("rejects an unknown method", () => {
    expect(PayInput.safeParse({ method: "cash" }).success).toBe(false);
  });
});
