import { Hono } from "hono";

type Variables = {
  requestId: string;
};

const app = new Hono<{ Variables: Variables }>();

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

    console.log(`[${requestId}] ${c.req.method} ${path} ${c.res.status} ${durationMs}ms`);
  }
});

app.get("/health", (c) => {
  return c.text("ok");
});

export default app;
