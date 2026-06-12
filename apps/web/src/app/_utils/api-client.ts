"use client";

import type { ApiClient } from "@football-assistant/api-contracts";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const link = new RPCLink({
  url: `${apiUrl}/v1/rpc`,
  fetch: (request, init) => fetch(request, { ...init, cache: "no-store" }),
});

export const rpc: ApiClient = createORPCClient(link);

export const orpc = createTanstackQueryUtils(rpc);
