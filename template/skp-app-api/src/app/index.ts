import { serve } from "@hono/node-server";
import { auth } from "@skp/auth";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { API_PREFIX, AUTH_PREFIX, RPC_PREFIX } from "@/app/constants";
import { logger } from "@/infrastructure/logger";
import { rpcHandler } from "@/rpc/handler";

type AppVariables = {
  requestId: string;
};

const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());

export const app = new Hono<{ Variables: AppVariables }>();

app.use(
  "*",
  cors({
    // Native phone fetches send NO Origin header — allow those through.
    origin: (origin) => {
      if (!origin) return origin;
      return allowedOrigins.includes(origin) ? origin : null;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["POST", "GET", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  }),
);

app.use("*", async (c, next) => {
  const requestId = crypto.randomUUID();

  c.set("requestId", requestId);
  c.header("x-request-id", requestId);

  await next();
});

app.get(`${API_PREFIX}/health`, (c) => c.json({ ok: true, ts: Date.now() }));

app.on(["POST", "GET"], `${AUTH_PREFIX}/*`, (c) => {
  return auth.handler(c.req.raw);
});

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

const port = Number(process.env.PORT ?? 3000);

serve({ fetch: app.fetch, port, hostname: "0.0.0.0" }, (info) => {
  console.log(`API listening on :${info.port}`);
});
