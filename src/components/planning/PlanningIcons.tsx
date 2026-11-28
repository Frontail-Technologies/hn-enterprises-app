import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

/** Where a day's plan or DPR stands. */
export type FilingStatus = "not_filed" | "draft" | "submitted" | "approved" | "sent_back";

export const STATUS_LABEL: Record<FilingStatus, string> = {
  not_filed: "Not filed",
  draft: "Draft",
  submitted: "Submitted",
  approved: "Approved",
  sent_back: "Sent back",
};

/** Colour per filing status (cards, history rows, icons). */
export const STATUS_COLOR: Record<FilingStatus, string> = {
  not_filed: "#94a3b8",
  draft: "#d97706",
  submitted: "#f97316",
  approved: "#16a34a",
  sent_back: "#dc2626",
};

/**
 * Small badge icon for a plan / DPR status: a soft tinted circle with a crisp
 * glyph (dashed ring, pencil, paper plane, tick, return arrow).
 */
export function StatusIcon({ status, size = 28 }: { status: FilingStatus; size?: number }) {
  const color = STATUS_COLOR[status];
  const id = `st-${status}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.22} />
          <Stop offset="1" stopColor={color} stopOpacity={0.1} />
        </LinearGradient>
      </Defs>
      <Circle cx={14} cy={14} r={13} fill={`url(#${id})`} />
      <Circle cx={14} cy={14} r={12.5} fill="none" stroke={color} strokeOpacity={0.35} />
      {status === "not_filed" ? (
        <Circle cx={14} cy={14} r={5.5} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray="2.6 2.2" />
      ) : null}
      {status === "submitted" ? (
        // Paper plane: sent for approval.
        <Path d="M8 13.6l11-4.6-3.6 11-2.6-4.2L8 13.6zM12.8 15.8L19 9" fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      {status === "approved" ? (
        <Path d="M8.6 14.4l3.4 3.4 7.2-7.6" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
      {status === "sent_back" ? (
        // Return arrow: sent back with a reason.
        <Path d="M11.4 9.4L8 12.8l3.4 3.4M8.4 12.8h7.4a4 4 0 0 1 0 8H13" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
      {status === "draft" ? (
        // Pencil: saved but not submitted.
        <Path d="M9 19l1-3.6 7-7 2.6 2.6-7 7L9 19zM15.6 9.8l2.6 2.6" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </Svg>
  );
}
