import cors from "@fastify/cors";
import Fastify, { type FastifyServerOptions } from "fastify";
import { MemorySessionRepo } from "./repo/memory";
import type { SessionRepo } from "./repo/types";
import { checkoutRoutes } from "./routes/checkout";
import { paymentMethodsRoutes } from "./routes/payment-methods";

export interface BuildAppOptions {
  repo?: SessionRepo;
  corsOrigin?: string[];
  now?: () => Date;
  logger?: FastifyServerOptions["logger"];
}

export async function buildApp(opts: BuildAppOptions = {}) {
  const app = Fastify({
    logger: opts.logger ?? false,
  });

  await app.register(cors, { origin: opts.corsOrigin ?? true });

  app.get("/health", async () => ({ status: "ok" }));
  await app.register(paymentMethodsRoutes);
  await app.register(checkoutRoutes, {
    repo: opts.repo ?? new MemorySessionRepo(),
    ...(opts.now ? { now: opts.now } : {}),
  });

  app.setErrorHandler((err: { statusCode?: number; message: string }, req, reply) => {
    req.log.error(err);
    const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    reply.code(status).send({
      error: status === 500 ? "internal_error" : "bad_request",
      message: status === 500 ? "Something went wrong" : err.message,
    });
  });

  return app;
}
