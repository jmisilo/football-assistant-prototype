import { CarsRouter } from "./routers/cars";
import { OrganizationInvitationTokensRouter } from "./routers/organization-invitation-tokens";

export const router = {
  cars: CarsRouter.routes,
  organizationInvitationTokens: OrganizationInvitationTokensRouter.routes,
};

export type AppRouter = typeof router;
