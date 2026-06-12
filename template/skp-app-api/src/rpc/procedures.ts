import { auth } from "@skp/auth";
import { organizationRoles } from "@skp/auth/permissions";
import { apiContract } from "@skp/api-contract";
import { OrganizationDbService } from "@skp/db";
import { ORPCError, os } from "@orpc/server";
import { implement } from "@orpc/server";
import type { RpcContext } from "./context";
import { ApiError } from "@/app/errors";

const base = os.$context<RpcContext>();
const contract = implement(apiContract).$context<RpcContext>();
type OrganizationPermission = Parameters<typeof organizationRoles.owner.authorize>[0];

export abstract class RouterService {
  protected static readonly base = base;
  protected static readonly contract = contract;

  protected static get protectedContract() {
    return RouterService.contract
      .use(RouterService.errorMiddleware)
      .use(RouterService.authMiddleware);
  }

  protected static get organizationContract() {
    return RouterService.protectedContract.use(async ({ context, next }) => {
      const organizationContext = await RouterService.getActiveOrganizationContext({
        activeOrganizationId: context.session.activeOrganizationId,
        userId: context.user.id,
      });

      return next({
        context: organizationContext,
      });
    });
  }

  protected static organizationContractWithPermission(permissions: OrganizationPermission) {
    return RouterService.organizationContract.use(async ({ context, next }) => {
      RouterService.#requireOrganizationPermission({
        memberRole: context.member.role,
        permissions,
      });

      return next();
    });
  }

  private static readonly errorMiddleware = base.middleware(async ({ context, next }) => {
    try {
      return await next();
    } catch (error) {
      context.logger.error(error);

      throw RouterService.#toORPCError(error);
    }
  });

  private static readonly authMiddleware = base.middleware(async ({ context, next }) => {
    const sessionData = await auth.api.getSession({
      headers: context.headers,
      query: {
        disableCookieCache: true,
      },
    });

    if (!sessionData?.session || !sessionData.user) {
      throw new ORPCError("UNAUTHORIZED");
    }

    return next({
      context: {
        session: sessionData.session,
        user: sessionData.user,
      },
    });
  });

  private static async getActiveOrganizationContext({
    activeOrganizationId,
    userId,
  }: {
    activeOrganizationId: string | null | undefined;
    userId: string;
  }) {
    if (!activeOrganizationId) {
      throw new ORPCError("FORBIDDEN", {
        message: "Wymagana aktywna organizacja.",
      });
    }

    const [organization, member] = await Promise.all([
      OrganizationDbService.getById(activeOrganizationId),
      OrganizationDbService.getMember({
        organizationId: activeOrganizationId,
        userId,
      }),
    ]);

    if (!organization || !member) {
      throw new ORPCError("FORBIDDEN", {
        message: "Nie masz dostępu do aktywnej organizacji.",
      });
    }

    return {
      organization,
      member,
    };
  }

  static #requireOrganizationPermission({
    memberRole,
    permissions,
  }: {
    memberRole: string;
    permissions: OrganizationPermission;
  }) {
    const hasPermission = memberRole
      .split(",")
      .map((role) => role.trim())
      .filter(Boolean)
      .some((role) => {
        const organizationRole = organizationRoles[role as keyof typeof organizationRoles];

        return organizationRole?.authorize(permissions).success ?? false;
      });

    if (!hasPermission) {
      throw new ORPCError("FORBIDDEN", {
        message: "Nie masz uprawnień do wykonania tej akcji.",
      });
    }
  }

  static #toORPCError(error: unknown) {
    if (error instanceof ORPCError) {
      return error;
    }

    if (error instanceof ApiError) {
      if (error.code === "UNAUTHORIZED") {
        return new ORPCError("UNAUTHORIZED", { message: error.message });
      }

      if (error.code === "FORBIDDEN") {
        return new ORPCError("FORBIDDEN", { message: error.message });
      }

      if (error.code === "NOT_FOUND") {
        return new ORPCError("NOT_FOUND", { message: error.message });
      }

      if (error.code === "CONFLICT") {
        return new ORPCError("CONFLICT", { message: error.message });
      }

      if (error.code === "BAD_REQUEST") {
        return new ORPCError("BAD_REQUEST", { message: error.message });
      }

      return new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Wystąpił nieoczekiwany błąd.",
      });
    }

    if (error instanceof Error) {
      return new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Wystąpił nieoczekiwany błąd.",
      });
    }

    return new ORPCError("INTERNAL_SERVER_ERROR", {
      message: "Wystąpił nieoczekiwany błąd.",
    });
  }
}
