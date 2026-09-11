import { apiRequest } from "./apiClient";
import { resolveMediaUrl } from "./uploads.service";
import type { Notification, NotificationCategory } from "../types/notifications";

type BackendNotificationCategory = "work" | "attendance" | "survey" | "system";

type BackendNotification = {
  id: string;
  title: string;
  message: string;
  category: BackendNotificationCategory;
  route: { pathname: string; params?: Record<string, string> } | null;
  read: boolean;
  createdAt: string;
  imageUrl: string | null;
  sourceType?: string | null;
  sourceId?: string | null;
};

const CATEGORY_TO_FRONTEND: Record<BackendNotificationCategory, NotificationCategory> = {
  work: "Work",
  attendance: "Attendance",
  survey: "Survey",
  system: "System",
};

function mapNotification(raw: BackendNotification): Notification {
  return {
    id: raw.id,
    title: raw.title,
    message: raw.message,
    category: CATEGORY_TO_FRONTEND[raw.category] ?? "System",
    createdAt: raw.createdAt,
    read: raw.read,
    // The backend stores whatever URL was submitted at upload time, which
    // may be a relative "/uploads/..." path - resolve it against the API
    // origin here (once, shared) rather than duplicating this in every
    // notification UI that renders imageUrl.
    imageUrl: resolveMediaUrl(raw.imageUrl ?? undefined),
    route: raw.route ?? undefined,
    sourceType: raw.sourceType ?? undefined,
    sourceId: raw.sourceId ?? undefined,
  };
}

export const notificationsApi = {
  async list(): Promise<Notification[]> {
    const rows = await apiRequest<BackendNotification[]>("/notifications");
    return rows.map(mapNotification);
  },

  async markRead(id: string): Promise<void> {
    await apiRequest(`/notifications/${id}/read`, { method: "PATCH" });
  },

  async markAllRead(): Promise<void> {
    await apiRequest("/notifications/mark-all-read", { method: "POST" });
  },

  async remove(id: string): Promise<void> {
    await apiRequest(`/notifications/${id}`, { method: "DELETE" });
  },

  async registerPushToken(token: string): Promise<void> {
    await apiRequest("/push-tokens", {
      method: "POST",
      body: JSON.stringify({ token }),
    });
  },

  async unregisterPushToken(token: string): Promise<void> {
    await apiRequest("/push-tokens", {
      method: "DELETE",
      body: JSON.stringify({ token }),
    });
  },
};
