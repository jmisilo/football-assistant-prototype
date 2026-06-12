import { apiContract } from "@football-assistant/api-contracts";
import { implement, ORPCError } from "@orpc/server";
import type { RpcContext } from "./context";

const base = implement(apiContract).$context<RpcContext>();

/** Public procedures: contract-implemented with unified error handling. */
export const pub = base.use(async ({ context, next }) => {
  try {
    return await next();
  } catch (error) {
    context.logger.error(error);

    if (error instanceof ORPCError) {
      throw error;
    }

    throw new ORPCError("INTERNAL_SERVER_ERROR", {
      message: "Unexpected API error.",
    });
  }
});
