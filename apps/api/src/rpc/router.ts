import { visualizationsRouter } from "./routers/visualizations";

export const router = {
  visualizations: visualizationsRouter,
};

export type AppRouter = typeof router;
