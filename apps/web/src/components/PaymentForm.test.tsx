import type { PaymentMethod } from "@paycheckout/contracts";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PaymentForm, type PayAction } from "./PaymentForm";

const methods: PaymentMethod[] = [
  { id: "card", label: "Credit or debit card", description: "Visa", feeBps: 299, enabled: true },
  { id: "mercado_pago", label: "Mercado Pago", description: "Wallet", feeBps: 150, enabled: true },
  { id: "bank_transfer", label: "Bank transfer", description: "CVU", feeBps: 0, enabled: true },
];

const setup = (action: PayAction = vi.fn(async () => ({ status: "idle" as const }))) =>
  render(<PaymentForm action={action} methods={methods} subtotal={1_000_000} currency="USD" />);

afterEach(cleanup);

describe("PaymentForm", () => {
  it("shows card fields and the card fee by default", () => {
    setup();
    expect(screen.getByRole("textbox", { name: /card number/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pay $10,299.00" })).toBeTruthy();
  });

  it("swaps fields and recomputes the total when the method changes", async () => {
    setup();
    await userEvent.click(screen.getByRole("radio", { name: /mercado pago/i }));
    expect(screen.queryByRole("textbox", { name: /card number/i })).toBeNull();
    expect(screen.getByRole("textbox", { name: /mercado pago email/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pay $10,150.00" })).toBeTruthy();

    await userEvent.click(screen.getByRole("radio", { name: /bank transfer/i }));
    expect(screen.getByRole("button", { name: "Pay $10,000.00" })).toBeTruthy();
  });

  it("formats the card number as the user types", async () => {
    setup();
    const input = screen.getByRole("textbox", { name: /card number/i });
    await userEvent.type(input, "4242424242424242");
    expect((input as HTMLInputElement).value).toBe("4242 4242 4242 4242");
  });

  it("shows the decline message returned by the server action", async () => {
    const action = vi.fn<PayAction>(async () => ({ status: "declined", message: "Your card was declined." }));
    setup(action);
    await userEvent.click(screen.getByRole("radio", { name: /bank transfer/i }));
    await userEvent.click(screen.getByRole("button", { name: /pay/i }));
    expect((await screen.findByRole("alert")).textContent).toContain("Your card was declined.");
    expect(action.mock.calls[0]?.[1].get("method")).toBe("bank_transfer");
  });
});
