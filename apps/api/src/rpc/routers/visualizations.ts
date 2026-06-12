import { StatsBombVisualizationService } from "@/services/statsbomb-visualization-service";
import { pub } from "../procedures";

export const visualizationsRouter = {
  getMatch: pub.visualizations.getMatch.handler(() => {
    return StatsBombVisualizationService.getMatch();
  }),
  getMatchStats: pub.visualizations.getMatchStats.handler(() => {
    return StatsBombVisualizationService.getMatchStats();
  }),
  getPassNetwork: pub.visualizations.getPassNetwork.handler(({ input }) => {
    return StatsBombVisualizationService.getPassNetwork(input);
  }),
  getShotMap: pub.visualizations.getShotMap.handler(({ input }) => {
    return StatsBombVisualizationService.getShotMap(input);
  }),
  getPlayerActions: pub.visualizations.getPlayerActions.handler(({ input }) => {
    return StatsBombVisualizationService.getPlayerActions(input);
  }),
};
