import type { AskDataParts } from "@football-assistant/schemas";
import type { UIMessage } from "ai";

/**
 * Assistant transcript message: plain text parts plus our custom data parts
 * (`data-workflow-step`, `data-buildup`), kept in sync with the Hono stream via
 * the shared {@link AskDataParts} map.
 */
export type AskChatMessage = UIMessage<never, AskDataParts>;
