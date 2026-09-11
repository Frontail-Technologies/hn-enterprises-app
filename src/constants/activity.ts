import type { ActivityDateFilter, ActivityTypeFilter } from "@/types/activity";

export const activityDateFilters: { label: string; value: ActivityDateFilter }[] = [
  { label: "All Dates", value: "All" },
  { label: "Today", value: "Today" },
  { label: "Last 7 Days", value: "Last 7 Days" },
];

export const activityTypeFilters: { label: string; value: ActivityTypeFilter }[] = [
  { label: "All Types", value: "All" },
  { label: "Customer", value: "Customer" },
  { label: "Work", value: "Work" },
  { label: "Survey", value: "Survey" },
  { label: "DPR", value: "DPR" },
  { label: "Expense", value: "Expense" },
  { label: "Complaint", value: "Complaint" },
];
