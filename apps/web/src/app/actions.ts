"use server";
import { PayInput } from "@paycheckout/contracts";
import { redirect } from "next/navigation";
import { ApiRequestError, createSession, paySession } from "@/lib/api";
import { DEMO_CART, DEMO_CURRENCY } from "@/lib/catalog";
import { declineMessage } from "@/lib/decline";
import type { PayState } from "@/lib/pay-state";

export async function startCheckout() {
  const session = await createSession({ currency: DEMO_CURRENCY, items: DEMO_CART });
  redirect(`/checkout/${session.id}`);
}

function fieldErrorsFrom(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string[]> = {};
  for (const i of issues) (out[String(i.path[0] ?? "_")] ??= []).push(i.message);
  return out;
}

export async function pay(sessionId: string, _prev: PayState, form: FormData): Promise<PayState> {
  const method = String(form.get("method") ?? "");
  const raw =
    method === "card"
      ? {
          method,
          holder: form.get("holder"),
          number: form.get("number"),
          expiry: form.get("expiry"),
          cvc: form.get("cvc"),
        }
      : method === "mercado_pago"
        ? { method, email: form.get("email") }
        : { method };

  // Same contract the API enforces: instant feedback without a round trip.
  const parsed = PayInput.safeParse(raw);
  if (!parsed.success) {
    return { status: "invalid", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }

  try {
    await paySession(sessionId, parsed.data);
  } catch (err) {
    if (err instanceof ApiRequestError) {
      if (err.status === 402) {
        const reason = (err.body as { attempt?: { declineReason?: string } }).attempt?.declineReason;
        return { status: "declined", message: declineMessage(reason) };
      }
      if (err.status === 400 && err.body.issues) {
        return { status: "invalid", fieldErrors: err.body.issues };
      }
      if (err.status !== 409) {
        return { status: "error", message: err.message };
      }
      // 409 = already paid (e.g. double submit): fall through to the receipt.
    } else {
      return { status: "error", message: "We couldn't reach the payment service. Try again." };
    }
  }
  // Re-render the (dynamic) checkout page, which now shows the receipt.
  redirect(`/checkout/${sessionId}`);
}
