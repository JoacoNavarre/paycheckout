import { randomUUID } from "node:crypto";
import {
  CreateSessionInput,
  PayInput,
  feeFor,
  subtotalOf,
  type CheckoutSession,
  type PaymentAttempt,
} from "@paycheckout/contracts";
import type { FastifyPluginAsync, FastifyReply } from "fastify";
import type { z } from "zod";
import { findMethod } from "../domain/payment-methods";
import { processPayment } from "../domain/processor";
import { SessionNotOpenError, type SessionRepo } from "../repo/types";

function validationError(reply: FastifyReply, error: z.ZodError) {
  const issues: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (issues[key] ??= []).push(issue.message);
  }
  return reply.code(400).send({ error: "validation_error", message: "Invalid request", issues });
}

export interface CheckoutRoutesOptions {
  repo: SessionRepo;
  now?: () => Date;
}

export const checkoutRoutes: FastifyPluginAsync<CheckoutRoutesOptions> = async (app, opts) => {
  const { repo } = opts;
  const now = opts.now ?? (() => new Date());

  app.post("/checkout/sessions", async (req, reply) => {
    const parsed = CreateSessionInput.safeParse(req.body);
    if (!parsed.success) return validationError(reply, parsed.error);

    const session: CheckoutSession = {
      id: `cs_${randomUUID().replaceAll("-", "")}`,
      status: "open",
      currency: parsed.data.currency,
      items: parsed.data.items,
      subtotal: subtotalOf(parsed.data.items),
      attempts: [],
      createdAt: now().toISOString(),
    };
    await repo.create(session);
    return reply.code(201).send({ data: session });
  });

  app.get<{ Params: { id: string } }>("/checkout/sessions/:id", async (req, reply) => {
    const session = await repo.get(req.params.id);
    if (!session) {
      return reply.code(404).send({ error: "not_found", message: "Session not found" });
    }
    return { data: session };
  });

  app.post<{ Params: { id: string } }>("/checkout/sessions/:id/pay", async (req, reply) => {
    const parsed = PayInput.safeParse(req.body);
    if (!parsed.success) return validationError(reply, parsed.error);

    const session = await repo.get(req.params.id);
    if (!session) {
      return reply.code(404).send({ error: "not_found", message: "Session not found" });
    }
    const method = findMethod(parsed.data.method);
    if (!method) {
      return reply
        .code(422)
        .send({ error: "method_unavailable", message: "Payment method is not available" });
    }
    if (session.status !== "open") {
      return reply.code(409).send({ error: "already_paid", message: "Session is already paid" });
    }

    const result = processPayment(parsed.data, now());
    const attempt: PaymentAttempt = {
      id: `pa_${randomUUID().replaceAll("-", "")}`,
      method: method.id,
      status: result.status,
      reference: result.reference,
      fee: feeFor(session.subtotal, method.feeBps),
      createdAt: now().toISOString(),
      ...(result.status === "declined" ? { declineReason: result.declineReason } : {}),
    };

    try {
      const updated = await repo.addAttempt(session.id, attempt);
      // 402 Payment Required signals a business decline, not a server error.
      return reply.code(result.status === "approved" ? 200 : 402).send({ data: updated, attempt });
    } catch (err) {
      if (err instanceof SessionNotOpenError) {
        return reply.code(409).send({ error: "already_paid", message: "Session is already paid" });
      }
      throw err;
    }
  });
};
