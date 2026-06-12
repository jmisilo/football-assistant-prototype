import { OrganizationInvitationTokenService } from "@/services/organization-invitation-token-service";
import { ORPCError } from "@orpc/server";
import { RouterService } from "../procedures";

export class OrganizationInvitationTokensRouter extends RouterService {
  static readonly routes = {
    create: this.organizationContractWithPermission({
      invitation: ["create"],
    }).organizationInvitationTokens.create.handler(async ({ input, context }) => {
        if (input.organizationId !== context.organization.id) {
          throw new ORPCError("FORBIDDEN", {
            message: "Możesz tworzyć zaproszenia tylko dla aktywnej organizacji.",
          });
        }

        return await OrganizationInvitationTokenService.create({
          input,
          session: {
            user: context.user,
            session: context.session,
          },
        });
    }),
    getStatus: this.organizationContractWithPermission({
      invitation: ["create"],
    }).organizationInvitationTokens.getStatus.handler(async ({ input, context }) => {
        return await OrganizationInvitationTokenService.getStatus({
          id: input.id,
          session: {
            user: context.user,
            session: context.session,
          },
        });
    }),
    join: this.protectedContract.organizationInvitationTokens.join.handler(
      async ({ input, context }) => {
        return await OrganizationInvitationTokenService.join({
          input,
          headers: context.headers,
          session: {
            user: context.user,
            session: context.session,
          },
        });
      },
    ),
  };
}
