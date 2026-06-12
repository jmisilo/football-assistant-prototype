import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { logger } from "@/infrastructure/logger";
import { router } from "./router";

export const rpcHandler = new RPCHandler(router, {
  interceptors: [
    onError((error) => {
      logger.error(error);
    }),
  ],
});
