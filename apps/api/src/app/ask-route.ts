import type { AskDataParts } from "@football-assistant/schemas";
import { createUIMessageStream, createUIMessageStreamResponse, type UIMessage } from "ai";
import { MOCK_ANSWER, MOCK_BUILDUP, MOCK_WORKFLOW_STEPS } from "@/services/match-assistant-mock";

/** Assistant message shape: text + our custom data parts, fully typed. */
type ChatMessage = UIMessage<never, AskDataParts>;

const ASK_STREAM_TIMINGS = {
  initialThinkingMs: 5287,
  workflowStepMs: {
    analyze: 1598,
    locate: 2033,
    retrieve: 2657,
    build: 1927,
  },
  finalThinkingMs: 3097,
  buildupDelayAfterBuildMs: 450,
  workflowSettleMs: 570,
  answerDelayAfterFinalThinkingMs: 355,
  answerWordMs: 45,
} as const;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Streams a mocked AI-SDK UI-message in strict phases:
 *   1. initial reasoning — blocks until done
 *   2. tool steps, one at a time
 *   3. final reasoning — finishes before any text
 *   4. the answer, streamed word by word
 * Swappable for a streamText() pipeline without touching the client contract.
 */
export const streamAsk = () => {
  const stream = createUIMessageStream<ChatMessage>({
    execute: async ({ writer }) => {
      // 1) Initial reasoning — nothing else starts until this completes.
      writer.write({
        type: "data-workflow-step",
        id: "lead",
        data: { id: "lead", label: "Thinking", status: "loading", icon: "brain" },
      });
      await sleep(ASK_STREAM_TIMINGS.initialThinkingMs);
      writer.write({
        type: "data-workflow-step",
        id: "lead",
        data: { id: "lead", label: "Thought for 5 seconds", status: "done", icon: "brain" },
      });

      // 2) Tool steps, strictly sequential — each finishes (loader → check)
      //    and settles briefly before the next one streams in.
      for (const step of MOCK_WORKFLOW_STEPS) {
        writer.write({
          type: "data-workflow-step",
          id: step.id,
          data: { id: step.id, label: step.label, status: "loading", icon: step.icon },
        });
        await sleep(ASK_STREAM_TIMINGS.workflowStepMs[step.id]);
        writer.write({
          type: "data-workflow-step",
          id: step.id,
          data: { id: step.id, label: step.label, status: "done", icon: step.icon },
        });

        if (step.id === "build") {
          // Let the "build" check land before the visualization eases in.
          await sleep(ASK_STREAM_TIMINGS.buildupDelayAfterBuildMs);
          writer.write({ type: "data-buildup", id: "buildup", data: MOCK_BUILDUP });
        }

        // Let the check settle before the next step animates in.
        await sleep(ASK_STREAM_TIMINGS.workflowSettleMs);
      }

      // 3) Final reasoning — completes before the answer streams.
      writer.write({
        type: "data-workflow-step",
        id: "compose",
        data: { id: "compose", label: "Thinking", status: "loading", icon: "brain" },
      });
      await sleep(ASK_STREAM_TIMINGS.finalThinkingMs);
      writer.write({
        type: "data-workflow-step",
        id: "compose",
        data: { id: "compose", label: "Thought for 3 seconds", status: "done", icon: "brain" },
      });
      await sleep(ASK_STREAM_TIMINGS.answerDelayAfterFinalThinkingMs);

      // 4) Answer, streamed word by word.
      const textId = "answer";
      writer.write({ type: "text-start", id: textId });
      const words = MOCK_ANSWER.split(" ");
      for (let index = 0; index < words.length; index += 1) {
        writer.write({
          type: "text-delta",
          id: textId,
          delta: index === 0 ? words[index] : ` ${words[index]}`,
        });
        await sleep(ASK_STREAM_TIMINGS.answerWordMs);
      }
      writer.write({ type: "text-end", id: textId });
    },
  });

  return createUIMessageStreamResponse({ stream });
};
