import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";
import { CheckCircle2, Clock, CornerUpLeft } from "lucide-react-native";

import { spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { formatDate } from "@/utils/format";
import type { SectionReview } from "@/utils/sectionReview";

/**
 * Where a section stands with the admin: waiting for approval (read only), approved
 * (done, read only) or sent back (with the reason; fix it and submit again).
 * Nothing for a draft.
 */
export function SectionReviewBanner({ review }: { review?: SectionReview }) {
  const { colors } = useTheme();
  if (!review || review.state === "draft") return null;

  const by = (name: string | null, at: string | null) =>
    [name, at ? formatDate(at) : null].filter(Boolean).join(" · ");

  const look =
    review.state === "submitted"
      ? {
          background: colors.softBlue,
          tone: colors.blue,
          Icon: Clock,
          title: "Waiting for approval",
          detail: `Submitted${by(review.submittedByName, review.submittedAt) ? ` by ${by(review.submittedByName, review.submittedAt)}` : ""}. It can't be changed until an admin approves it or sends it back.`,
        }
      : review.state === "approved"
        ? {
            background: colors.softGreen,
            tone: colors.green,
            Icon: CheckCircle2,
            title: "Approved",
            detail: `Done${by(review.reviewedByName, review.reviewedAt) ? ` - approved by ${by(review.reviewedByName, review.reviewedAt)}` : ""}.${review.comment ? ` ${review.comment}` : ""}`,
          }
        : {
            background: colors.softRed,
            tone: colors.red,
            Icon: CornerUpLeft,
            title: "Sent back",
            detail: `${review.comment || "An admin sent it back."}${by(review.reviewedByName, review.reviewedAt) ? ` (${by(review.reviewedByName, review.reviewedAt)})` : ""} Fix it and submit again.`,
          };

  const { Icon } = look;
  return (
    <View style={[styles.banner, { backgroundColor: look.background }]}>
      <Icon size={18} color={look.tone} />
      <View style={styles.text}>
        <Text style={[typography.label, { color: look.tone }]}>{look.title}</Text>
        <Text style={[typography.caption, { color: colors.text }]}>{look.detail}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
});
