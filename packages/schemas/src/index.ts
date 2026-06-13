import { z } from "zod";

const DEFAULT_TEAM_ID = 771; // France
const DEFAULT_PLAYER_ID = 3009; // Mbappé

// --- Inputs ---------------------------------------------------------------

export const TeamInputSchema = z.object({
  teamId: z.number().int().positive().default(DEFAULT_TEAM_ID),
});

export const PassNetworkInputSchema = TeamInputSchema.extend({
  minEdgeCount: z.number().int().positive().default(3),
});

export const PlayerInputSchema = z.object({
  playerId: z.number().int().positive().default(DEFAULT_PLAYER_ID),
});

// --- Shared shapes --------------------------------------------------------

export const TeamRefSchema = z.object({
  id: z.number(),
  name: z.string(),
  score: z.number(),
});

export const PlayerInfoSchema = z.object({
  id: z.number(),
  name: z.string(),
  shortName: z.string(),
  jerseyNumber: z.number(),
  teamId: z.number(),
  teamName: z.string(),
  position: z.string().optional(),
  squadRole: z.enum(["starter", "bench"]),
  substitutionOnMinute: z.number().optional(),
  substitutionOffMinute: z.number().optional(),
});

// --- getMatch -------------------------------------------------------------

export const MatchTeamSchema = z.object({
  id: z.number(),
  name: z.string(),
  coach: z.string().optional(),
  formation: z.string().optional(),
  players: z.array(PlayerInfoSchema),
});

export const PenaltyShootoutSchema = z.object({
  home: z.number(),
  away: z.number(),
  winnerTeamId: z.number(),
});

export const MatchSchema = z.object({
  id: z.number(),
  date: z.string(),
  kickOff: z.string(),
  competition: z.string(),
  season: z.string(),
  stadium: z.string().optional(),
  homeTeam: TeamRefSchema,
  awayTeam: TeamRefSchema,
  teams: z.array(MatchTeamSchema),
  penaltyShootout: PenaltyShootoutSchema.optional(),
  defaults: z.object({
    teamId: z.number(),
    playerId: z.number(),
  }),
});

// --- getMatchStats --------------------------------------------------------

export const MatchStatsTeamSchema = z.object({
  teamId: z.number(),
  name: z.string(),
  score: z.number(),
});

export const MatchStatRowSchema = z.object({
  key: z.string(),
  label: z.string(),
  home: z.number(),
  away: z.number(),
  format: z.enum(["int", "decimal", "percent"]),
});

export const MatchGoalSchema = z.object({
  minute: z.number(),
  scorer: z.string(),
  teamId: z.number(),
});

export const MatchStatsSchema = z.object({
  home: MatchStatsTeamSchema,
  away: MatchStatsTeamSchema,
  possession: z.object({ home: z.number(), away: z.number() }),
  stats: z.array(MatchStatRowSchema),
  goals: z.array(MatchGoalSchema),
});

// --- getPassNetwork -------------------------------------------------------

export const PassNetworkNodeSchema = z.object({
  playerId: z.number(),
  name: z.string(),
  shortName: z.string(),
  jerseyNumber: z.number(),
  x: z.number(),
  y: z.number(),
  passCount: z.number(),
});

export const PassNetworkEdgeSchema = z.object({
  from: z.number(),
  to: z.number(),
  count: z.number(),
});

export const PassNetworkSchema = z.object({
  teamId: z.number(),
  minEdgeCount: z.number(),
  nodes: z.array(PassNetworkNodeSchema),
  edges: z.array(PassNetworkEdgeSchema),
  summary: z.object({
    completedPasses: z.number(),
    visibleEdges: z.number(),
    mostInvolvedPlayer: PassNetworkNodeSchema.nullable(),
  }),
});

// --- getShotMap -----------------------------------------------------------

export const ShotSchema = z.object({
  id: z.string(),
  playerId: z.number(),
  playerName: z.string(),
  playerShortName: z.string(),
  x: z.number(),
  y: z.number(),
  xg: z.number(),
  outcome: z.string(),
  minute: z.number(),
  bodyPart: z.string(),
});

export const ShotMapSchema = z.object({
  teamId: z.number(),
  shots: z.array(ShotSchema),
  summary: z.object({
    shots: z.number(),
    goals: z.number(),
    totalXg: z.number(),
    topXgShot: ShotSchema.nullable(),
  }),
});

// --- getPlayerActions -----------------------------------------------------

export const PlayerActionSchema = z.object({
  id: z.string(),
  type: z.string(),
  x: z.number(),
  y: z.number(),
  endX: z.number().optional(),
  endY: z.number().optional(),
  outcome: z.string().optional(),
  minute: z.number(),
  period: z.number(),
});

export const PlayerActionsSchema = z.object({
  player: PlayerInfoSchema,
  actions: z.array(PlayerActionSchema),
  summary: z.object({
    actions: z.number(),
    countsByType: z.record(z.string(), z.number()),
    completedPasses: z.number(),
    shots: z.number(),
  }),
});

// --- ask workflow (AI SDK data parts) -------------------------------------

export const AskInputSchema = z.object({
  question: z.string().min(1),
});

/**
 * A single reasoning/tool step shown in the assistant transcript.
 * `icon: "brain"` stays a brain throughout (thinking); `icon: "task"` flips
 * from a spinner to a check when `status` becomes "done".
 */
export const AskWorkflowStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: z.enum(["loading", "done"]),
  icon: z.enum(["brain", "task"]),
});

/** One on-ball action in a goal buildup chain (StatsBomb 120×80 space). */
export const AskBuildupActionSchema = z.object({
  order: z.number(),
  type: z.enum(["Pass", "Carry", "Shot"]),
  player: z.string(),
  jersey: z.number(),
  startX: z.number(),
  startY: z.number(),
  endX: z.number(),
  endY: z.number(),
  isGoal: z.boolean(),
});

export const AskBuildupSchema = z.object({
  scorer: z.string(),
  minute: z.number(),
  playPattern: z.string().optional(),
  actions: z.array(AskBuildupActionSchema),
});

// --- Inferred output types ------------------------------------------------

export type AskWorkflowStep = z.infer<typeof AskWorkflowStepSchema>;
export type AskBuildupAction = z.infer<typeof AskBuildupActionSchema>;
export type AskBuildup = z.infer<typeof AskBuildupSchema>;

/**
 * Map of custom AI SDK data-part names → their payload shape. Both the Hono
 * stream (writer) and the client (`useChat`) wrap this in `UIMessage<…>` so the
 * data parts stay type-safe end to end. Part types become `data-<key>`.
 */
export type AskDataParts = {
  "workflow-step": AskWorkflowStep;
  buildup: AskBuildup;
};

export type MatchData = z.infer<typeof MatchSchema>;
export type MatchStatsData = z.infer<typeof MatchStatsSchema>;
export type PassNetworkData = z.infer<typeof PassNetworkSchema>;
export type ShotMapData = z.infer<typeof ShotMapSchema>;
export type PlayerActionsData = z.infer<typeof PlayerActionsSchema>;
export type PlayerInfo = z.infer<typeof PlayerInfoSchema>;
