import "server-only";
import type {
  CheckoutSession,
  CreateSessionInput,
  PaymentAttempt,
  PaymentMethod,
} from "@paycheckout/contracts";
import { cacheLife, cacheTag } from "next/cache";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

export class ApiRequestError extends Error {
  constructor(
    public status: number,
    public body: { error?: string; message?: string; issues?: Record<string, string[]> },
  ) {
    super(body.message ?? `API request failed with ${status}`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiRequestError(res.status, body);
  return body as T;
}

/** Payment methods change rarely: cached across requests, refreshed every few minutes. */
export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("payment-methods");
  const { data } = await request<{ data: PaymentMethod[] }>("/payment-methods");
  return data;
}

/** Sessions are per-customer and change on every payment: never cached. */
export async function getSession(id: string): Promise<CheckoutSession | null> {
  try {
    const { data } = await request<{ data: CheckoutSession }>(
      `/checkout/sessions/${encodeURIComponent(id)}`,
    );
    return data;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) return null;
    throw err;
  }
}

export async function createSession(input: CreateSessionInput): Promise<CheckoutSession> {
  const { data } = await request<{ data: CheckoutSession }>("/checkout/sessions", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data;
}

export async function paySession(id: string, payload: unknown) {
  return request<{ data: CheckoutSession; attempt: PaymentAttempt }>(
    `/checkout/sessions/${encodeURIComponent(id)}/pay`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}
