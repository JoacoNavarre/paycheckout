import type { IncomingMessage, ServerResponse } from "node:http";
import { buildApp } from "./app";
import { createPostgresRepo } from "./repo/postgres";

// Vercel serverless entry. Instances are short-lived and not shared, so the
// in-memory store would lose sessions between requests: Postgres is required.
const databaseUrl = process.env.DATABASE_URL;
const corsOrigin = process.env.CORS_ORIGIN?.split(",").map((o) => o.trim());

const ready = (async () => {
  if (!databaseUrl) throw new Error("DATABASE_URL must be set on Vercel");
  const app = await buildApp({
    repo: createPostgresRepo(databaseUrl),
    ...(corsOrigin ? { corsOrigin } : {}),
    logger: {
      level: process.env.LOG_LEVEL ?? "info",
      redact: ["req.headers.authorization", "req.body.number", "req.body.cvc"],
    },
  });
  await app.ready();
  return app;
})();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await ready;
  app.server.emit("request", req, res);
}
