import type { ApiContext } from "@skp/api-contract";
import type { Logger } from "pino";

export type RpcContext = ApiContext & {
  logger: Logger;
};
