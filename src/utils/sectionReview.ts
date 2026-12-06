/**
 * Approval of a customer section (server: modules/customers/section-review.ts).
 * draft / sent_back: the supervisor can change it and submit it.
 * submitted: waiting for an admin - read only.  approved: done - read only.
 */
export type ReviewState = "draft" | "submitted" | "approved" | "sent_back";

export type ReviewSectionKey =
  | "survey"
  | "giMeasurements"
  | "valvesRegulators"
  | "fittingsAccessories"
  | "lmcPipelineWork"
  | "mdpeFittings"
  | "commissioningConversion"
  | "billingCompletion";

export const REVIEW_SECTION_KEYS: ReviewSectionKey[] = [
  "survey",
  "giMeasurements",
  "valvesRegulators",
  "fittingsAccessories",
  "lmcPipelineWork",
  "mdpeFittings",
  "commissioningConversion",
  "billingCompletion",
];

export type SectionReview = {
  state: ReviewState;
  /** The admin's reason when sent back (or note when approved). */
  comment: string;
  submittedAt: string | null;
  submittedByName: string | null;
  reviewedAt: string | null;
  reviewedByName: string | null;
};

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : null);

export function reviewStateOf(value: unknown): ReviewState {
  const status = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "_");
  if (status === "submitted" || status === "in_review") return "submitted";
  if (status === "approved") return "approved";
  if (status === "sent_back" || status === "rejected") return "sent_back";
  return "draft";
}

export function sectionReviewOf(section: unknown): SectionReview {
  const raw = (section ?? {}) as Record<string, unknown>;
  return {
    state: reviewStateOf(raw.approvalStatus),
    comment: text(raw.approvalComments) ?? "",
    submittedAt: text(raw.submittedAt),
    submittedByName: text(raw.submittedByName),
    reviewedAt: text(raw.reviewedAt),
    reviewedByName: text(raw.reviewedByName),
  };
}

/** Read only for the supervisor: waiting for approval, or approved. */
export const isReviewLocked = (review: SectionReview | undefined) =>
  review?.state === "submitted" || review?.state === "approved";
