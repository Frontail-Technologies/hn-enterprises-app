import { ApiError } from "@/services/apiClient";

export type RecordErrorCopy = {
  title: string;
  description: string;
  /** Retrying can help (network / server), unlike "removed" or "no access". */
  canRetry: boolean;
};

/** What to tell the user when a single record (customer, work item...) fails to load. */
export function recordErrorCopy(error: unknown, noun = "record"): RecordErrorCopy {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return { title: "This was removed", description: `This ${noun} no longer exists or was deleted by the admin.`, canRetry: false };
    }
    if (error.status === 403) {
      return {
        title: "You don't have access",
        description: `This ${noun} belongs to a project you're not on any more.`,
        canRetry: false,
      };
    }
    if (error.status === 0) {
      return { title: "Couldn't connect", description: "Check your internet connection and try again.", canRetry: true };
    }
  }
  return { title: `Couldn't load this ${noun}`, description: "Something went wrong. Try again.", canRetry: true };
}
