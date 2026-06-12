import type { Logger } from "pino";

export type RpcContext = {
  headers: Headers;
  requestId: string;
  logger: Logger;
};
