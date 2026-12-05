import { apiRequest } from "@/services/apiClient";

/** Records an admin can lock with a PIN (backend: modules/locks). */
export type LockableType = "customer" | "project" | "bill" | "expense";

export type LockStatus = {
  locked: boolean;
  lockedByName: string | null;
  /** How long a PIN opens it (minutes). */
  editMinutes: number | null;
  /** Until when it is open for this user (ISO), or null. */
  openUntil: string | null;
};

export const locksService = {
  status(type: LockableType, id: string) {
    return apiRequest<LockStatus>(`/locks/${type}/${id}`);
  },
  /** Opens a locked record with a one-time PIN from an admin: this user may edit it for the lock's time. */
  open(type: LockableType, id: string, pin: string) {
    return apiRequest<{ openUntil: string | null; alreadyUnlocked: boolean }>(`/locks/${type}/${id}/open`, {
      method: "POST",
      body: JSON.stringify({ pin }),
    });
  },
};
