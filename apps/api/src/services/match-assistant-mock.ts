import type { AskBuildup, AskWorkflowStep } from "@football-assistant/schemas";

/**
 * Mocked answer for the showcase question ("What led to Mbappé's 2nd goal?").
 * The buildup chain is the real StatsBomb event sequence (match 3869685,
 * possession 165 — the 80' open-play volley) so the visualization is faithful;
 * only the routing + prose are stubbed until a real model is wired in.
 *
 * @todo replace this canned response with a streamText() + tool-calling pipeline
 *       that routes arbitrary questions to the StatsBomb services.
 */

/** Workflow steps in emit order. `runMs` is how long each spends "loading". */
export const MOCK_WORKFLOW_STEPS: (Pick<AskWorkflowStep, "id" | "label" | "icon"> & {
  runMs: number;
})[] = [
  { id: "analyze", label: "Analyzing the query", icon: "task", runMs: 1600 },
  { id: "locate", label: "Locating the target event", icon: "task", runMs: 1800 },
  { id: "retrieve", label: "Retrieving the action chain", icon: "task", runMs: 2200 },
  { id: "build", label: "Building the visualization", icon: "task", runMs: 1800 },
];

export const MOCK_BUILDUP: AskBuildup = {
  scorer: "Mbappé",
  minute: 81,
  playPattern: "From Throw In",
  actions: [
    { order: 1, type: "Carry", player: "Coman", jersey: 20, startX: 69, startY: 68, endX: 85, endY: 71, isGoal: false },
    { order: 2, type: "Pass", player: "Coman", jersey: 20, startX: 85, startY: 71, endX: 79, endY: 58, isGoal: false },
    { order: 3, type: "Carry", player: "Rabiot", jersey: 14, startX: 79, startY: 58, endX: 79, endY: 54, isGoal: false },
    { order: 4, type: "Pass", player: "Rabiot", jersey: 14, startX: 79, startY: 54, endX: 93, endY: 24, isGoal: false },
    { order: 5, type: "Pass", player: "Mbappé", jersey: 10, startX: 93, startY: 24, endX: 95, endY: 36, isGoal: false },
    { order: 6, type: "Pass", player: "Thuram", jersey: 26, startX: 95, startY: 36, endX: 105, endY: 30, isGoal: false },
    { order: 7, type: "Shot", player: "Mbappé", jersey: 10, startX: 105, startY: 30, endX: 105, endY: 30, isGoal: true },
  ],
};

export const MOCK_ANSWER =
  "Coman took the ball off Lionel Messi and drove forward, then laid it to Rabiot, " +
  "who sent a long ball to Mbappé. Mbappé played a one-two with Thuram on the edge of " +
  "the box and finished first-time to level the final at 2–2.";
