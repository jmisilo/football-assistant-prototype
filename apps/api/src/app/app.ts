import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamAsk } from "@/app/ask-route";
import { API_PREFIX, RPC_PREFIX } from "@/app/constants";
import { logger } from "@/infrastructure/logger";
import { rpcHandler } from "@/rpc/handler";

type AppVariables = {
  requestId: string;
};

const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim());

export const app = new Hono<{ Variables: AppVariables }>();

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return origin;
      return allowedOrigins.includes(origin) ? origin : null;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS"],
    exposeHeaders: ["Content-Length", "x-request-id"],
    maxAge: 600,
    credentials: true,
  }),
);

app.use("*", async (c, next) => {
  const requestId = c.req.header("x-request-id") ?? crypto.randomUUID();
  const startedAt = performance.now();

  c.set("requestId", requestId);
  c.header("x-request-id", requestId);

  try {
    await next();
  } finally {
    const durationMs = Math.round(performance.now() - startedAt);
    const path = new URL(c.req.url).pathname;

    logger.info({
      requestId,
      method: c.req.method,
      path,
      status: c.res.status,
      durationMs,
    });
  }
});

app.get(`${API_PREFIX}/health`, (c) => c.json({ ok: true, ts: Date.now() }));

// Mocked AI match-assistant stream (AI SDK UI-message protocol).
app.post(`${API_PREFIX}/ask`, () => streamAsk());

app.use(`${RPC_PREFIX}/*`, async (c, next) => {
  const result = await rpcHandler.handle(c.req.raw, {
    prefix: RPC_PREFIX,
    context: {
      headers: c.req.raw.headers,
      requestId: c.get("requestId"),
      logger,
    },
  });

  if (result.matched) {
    return c.newResponse(result.response.body, result.response);
  }

  await next();
});

export type AppType = typeof app;
