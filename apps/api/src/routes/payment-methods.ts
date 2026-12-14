import type { FastifyPluginAsync } from "fastify";
import { PAYMENT_METHODS } from "../domain/payment-methods";

export const paymentMethodsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/payment-methods", async (_req, reply) => {
    // Catalog changes rarely: let CDNs / Next.js cache it briefly.
    reply.header("cache-control", "public, max-age=60, stale-while-revalidate=300");
    return { data: PAYMENT_METHODS.filter((m) => m.enabled) };
  });
};
