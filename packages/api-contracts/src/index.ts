import type { ContractRouterClient } from "@orpc/contract";
import { apiContract, type ApiContract } from "./contract";

export { apiContract, type ApiContract };

/** Fully typed oRPC client derived from the contract. */
export type ApiClient = ContractRouterClient<ApiContract>;
