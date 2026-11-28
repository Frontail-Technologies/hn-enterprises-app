import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import type { CustomerDayStatus } from "@/utils/planningStatus";

/** Colour per day status (rows, chips, icons). */
export const STATUS_COLOR: Record<CustomerDayStatus, string> = {
  not_planned: "#94a3b8",
  submitted: "#f97316",
  approved: "#16a34a",
  sent_back: "#dc2626",
  not_reported: "#94a3b8",
  reported: "#2563eb",
};

/**
 * Small badge icon for a customer's plan / DPR status: a soft tinted circle
 * with a crisp glyph (dashed ring, paper plane, tick, return arrow, report).
 */
export function StatusIcon({ status, size = 28 }: { status: CustomerDayStatus; size?: number }) {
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
      {status === "not_planned" || status === "not_reported" ? (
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
      {status === "reported" ? (
        // Report sheet with a tick.
        <>
          <Rect x={9} y={7.5} width={10} height={13} rx={1.8} fill="none" stroke={color} strokeWidth={1.7} />
          <Path d="M11.6 14.2l1.8 1.8 3.2-3.4" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : null}
    </Svg>
  );
}

/** Empty list illustration: a clipboard with a pipe and a pin, in the app's orange. */
export function PlanningEmptyIllustration({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Defs>
        <LinearGradient id="pe-bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffedd5" />
          <Stop offset="1" stopColor="#fed7aa" />
        </LinearGradient>
        <LinearGradient id="pe-board" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" />
          <Stop offset="1" stopColor="#fff7ed" />
        </LinearGradient>
      </Defs>
      <Circle cx={48} cy={48} r={44} fill="url(#pe-bg)" />
      <Rect x={28} y={22} width={40} height={52} rx={6} fill="url(#pe-board)" stroke="#fdba74" strokeWidth={2} />
      <Rect x={38} y={17} width={20} height={10} rx={4} fill="#f97316" />
      <Path d="M36 40h24M36 49h18M36 58h12" stroke="#fdba74" strokeWidth={3} strokeLinecap="round" />
      <Path d="M62 60c0 6-6 12-6 12s-6-6-6-12a6 6 0 0 1 12 0z" fill="#f97316" />
      <Circle cx={56} cy={60} r={2.4} fill="#ffffff" />
    </Svg>
  );
}
