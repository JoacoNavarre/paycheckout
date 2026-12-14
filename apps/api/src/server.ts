import { buildApp } from "./app";
import { createPostgresRepo } from "./repo/postgres";

const port = Number(process.env.PORT ?? 4000);
const databaseUrl = process.env.DATABASE_URL;
const corsOrigin = process.env.CORS_ORIGIN?.split(",").map((o) => o.trim());

const repo = databaseUrl ? createPostgresRepo(databaseUrl) : undefined;

const app = await buildApp({
  ...(repo ? { repo } : {}),
  ...(corsOrigin ? { corsOrigin } : {}),
  logger: {
    level: process.env.LOG_LEVEL ?? "info",
    redact: ["req.headers.authorization", "req.body.number", "req.body.cvc"],
  },
});

app.log.info(repo ? "Using Postgres session store" : "Using in-memory session store");

const shutdown = async () => {
  await app.close();
  await repo?.close();
  process.exit(0);
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

await app.listen({ port, host: "0.0.0.0" });
