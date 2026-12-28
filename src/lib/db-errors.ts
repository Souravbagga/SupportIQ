/**
 * Turns database errors (from PostgREST/RPC calls) into messages people can
 * act on. Our SQL functions raise readable messages with errcode P0001; other
 * codes get a fixed message so internals never reach the browser.
 */

export type DbErrorLike = {
  code?: string | undefined;
  message?: string | undefined;
  hint?: string | null | undefined;
};

export const GENERIC_DB_ERROR = "Something went wrong. Try again in a moment.";

export function dbErrorMessage(error: DbErrorLike, fallback = GENERIC_DB_ERROR): string {
  switch (error.code) {
    case "P0001": // raised on purpose by our functions, with a readable message
      return error.message || fallback;
    case "42501":
      return "You don't have permission to do that.";
    case "23505":
      return "That's already taken.";
    case "23514":
    case "22023":
      return "Some of the details aren't valid. Check them and try again.";
    default:
      return fallback;
  }
}

export function logDbError(context: string, error: DbErrorLike) {
  console.error(`[db] ${context} failed: ${error.code} ${error.message}`);
}
