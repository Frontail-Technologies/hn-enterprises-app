export type NotificationCategory = 'Work' | 'Attendance' | 'Survey' | 'System';

export type Notification = {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  createdAt: string;
  read: boolean;
  imageUrl?: string;
  route?: {
    pathname: string;
    params?: Record<string, string>;
  };
  /** Same semantics as a push notification's data.type/data.entityId - lets
   * in-app taps resolve through the exact same route resolver as push taps. */
  sourceType?: string;
  sourceId?: string;
};

export type NotificationDateFilter = "All" | "Today" | "Last 7 Days";
export type NotificationTypeFilter = "All" | NotificationCategory;
