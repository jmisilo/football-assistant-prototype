import { auth } from "@skp/auth";
import { OrganizationDbService, OrganizationInvitationTokenDbService } from "@skp/db";
import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "@/app/errors";

type AuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export class OrganizationInvitationTokenService {
  static #expiresInMs = 5 * 60 * 1000;
  static #deepLinkPrefix = "skp-app://join-organization";

  static async create({
    input,
    session,
  }: {
    input: {
      organizationId: string;
      role: "member" | "diagnostician";
    };
    session: AuthSession;
  }) {
    const currentMember = await OrganizationDbService.getMember({
      organizationId: input.organizationId,
      userId: session.user.id,
    });

    if (!currentMember || !this.#canManageOrganization(currentMember.role)) {
      throw new ApiError("Nie masz uprawnień do zapraszania członków zespołu.", 403, "FORBIDDEN");
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = this.#hashToken(token);
    const expiresAt = new Date(Date.now() + this.#expiresInMs);

    await OrganizationInvitationTokenDbService.revokePendingByOrganizationIdAndCreatorId({
      organizationId: input.organizationId,
      createdByUserId: session.user.id,
    });

    const invitationToken = await OrganizationInvitationTokenDbService.create({
      tokenHash,
      organizationId: input.organizationId,
      role: input.role,
      expiresAt,
      createdByUserId: session.user.id,
    });

    return {
      id: invitationToken.id,
      token,
      qrValue: `${this.#deepLinkPrefix}?token=${encodeURIComponent(token)}`,
      role: invitationToken.role as "member" | "diagnostician",
      status: invitationToken.status as "pending" | "accepted" | "expired" | "revoked",
      expiresAt: invitationToken.expiresAt.toISOString(),
    };
  }

  static async getStatus({ id, session }: { id: string; session: AuthSession }) {
    const invitationToken = await OrganizationInvitationTokenDbService.getById(id);

    if (!invitationToken) {
      throw new ApiError("Nie znaleziono zaproszenia.", 404, "NOT_FOUND");
    }

    const currentMember = await OrganizationDbService.getMember({
      organizationId: invitationToken.organizationId,
      userId: session.user.id,
    });

    if (!currentMember || !this.#canManageOrganization(currentMember.role)) {
      throw new ApiError("Nie masz uprawnień do podglądu zaproszenia.", 403, "FORBIDDEN");
    }

    const status = await this.#resolveStatus(invitationToken);

    return {
      id: invitationToken.id,
      status,
      role: invitationToken.role as "member" | "diagnostician",
      expiresAt: invitationToken.expiresAt.toISOString(),
      usedAt: invitationToken.usedAt?.toISOString() ?? null,
      usedByUserId: invitationToken.usedByUserId,
    };
  }

  static async join({
    input,
    session,
    headers,
  }: {
    input: { token: string };
    session: AuthSession;
    headers: Headers;
  }) {
    const invitationToken = await OrganizationInvitationTokenDbService.getByTokenHash(
      this.#hashToken(input.token),
    );

    if (!invitationToken) {
      throw new ApiError("Nieprawidłowy kod zaproszenia.", 404, "NOT_FOUND");
    }

    const status = await this.#resolveStatus(invitationToken);

    if (status !== "pending") {
      throw new ApiError(this.#getStatusErrorMessage(status), 400, "BAD_REQUEST");
    }

    const organization = await OrganizationDbService.getById(invitationToken.organizationId);

    if (!organization) {
      throw new ApiError("Nie znaleziono stacji.", 404, "NOT_FOUND");
    }

    const existingMember = await OrganizationDbService.getMember({
      organizationId: invitationToken.organizationId,
      userId: session.user.id,
    });

    if (existingMember) {
      return { organization, result: "already-member" as const };
    }

    const claimedInvitationToken =
      await OrganizationInvitationTokenDbService.claimPendingInvitationToken({
        id: invitationToken.id,
        uses: invitationToken.uses,
        usedByUserId: session.user.id,
      });

    if (!claimedInvitationToken) {
      throw new ApiError("Kod zaproszenia został już wykorzystany.", 400, "BAD_REQUEST");
    }

    try {
      await auth.api.addMember({
        headers,
        body: {
          organizationId: invitationToken.organizationId,
          userId: session.user.id,
          role: invitationToken.role as "member" | "diagnostician",
        },
      });
    } catch (error) {
      await OrganizationInvitationTokenDbService.rollbackClaim({
        id: invitationToken.id,
        uses: invitationToken.uses,
      });

      throw error;
    }

    return { organization, result: "joined" as const };
  }

  static #hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }

  static #parseMemberRoles(role: string) {
    return role
      .split(",")
      .map((roleName) => roleName.trim())
      .filter(Boolean);
  }

  static #canManageOrganization(role: string) {
    const roles = this.#parseMemberRoles(role);

    return roles.includes("owner") || roles.includes("admin");
  }

  static async #resolveStatus(invitationToken: { id: string; status: string; expiresAt: Date }) {
    if (invitationToken.status !== "pending") {
      return invitationToken.status as "accepted" | "expired" | "revoked";
    }

    if (invitationToken.expiresAt > new Date()) {
      return invitationToken.status as "pending";
    }

    await OrganizationInvitationTokenDbService.markExpiredIfPending(invitationToken.id);

    return "expired" as const;
  }

  static #getStatusErrorMessage(status: string) {
    if (status === "accepted") {
      return "Kod zaproszenia został już wykorzystany.";
    }

    if (status === "expired") {
      return "Kod zaproszenia wygasł.";
    }

    if (status === "revoked") {
      return "Kod zaproszenia został anulowany.";
    }

    return "Nie można użyć kodu zaproszenia.";
  }
}
