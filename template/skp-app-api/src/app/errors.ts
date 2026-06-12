export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 401 | 403 | 404 | 409 | 500,
    public readonly code:
      | "BAD_REQUEST"
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "CONFLICT"
      | "INTERNAL_SERVER_ERROR",
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const toApiError = (error: unknown) => {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof Error) {
    return new ApiError("Wystąpił nieoczekiwany błąd.", 500, "INTERNAL_SERVER_ERROR");
  }

  return new ApiError("Wystąpił nieoczekiwany błąd.", 500, "INTERNAL_SERVER_ERROR");
};
