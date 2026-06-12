import {
  MatchSchema,
  MatchStatsSchema,
  PassNetworkInputSchema,
  PassNetworkSchema,
  PlayerActionsSchema,
  PlayerInputSchema,
  ShotMapSchema,
  TeamInputSchema,
} from "@football-assistant/schemas";
import { oc } from "@orpc/contract";

export const apiContract = {
  visualizations: {
    getMatch: oc.output(MatchSchema),
    getMatchStats: oc.output(MatchStatsSchema),
    getPassNetwork: oc.input(PassNetworkInputSchema).output(PassNetworkSchema),
    getShotMap: oc.input(TeamInputSchema).output(ShotMapSchema),
    getPlayerActions: oc.input(PlayerInputSchema).output(PlayerActionsSchema),
  },
};

export type ApiContract = typeof apiContract;
