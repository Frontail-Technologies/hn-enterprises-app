/**
 * The app's own icon set (custom SVGs, one style everywhere). Every screen
 * that shows a work task, expense category, worker or empty state uses these,
 * so the same work always has the same icon and colour.
 *
 * Shapes live in ./glyphs.tsx (24x24 grid); this file is the stable API.
 */
import type { ReactElement, ReactNode } from "react";
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

import { EXPENSE_GLYPHS, WORK_GLYPHS, WORKER_GLYPHS } from "./glyphs";

/** Work tasks (plan / DPR task ids) + a few work-ish extras used by stats. */
export type WorkIconKey =
  | "survey"
  | "gi"
  | "gc"
  | "laying"
  | "valve"
  | "pre"
  | "conversion"
  | "jmr"
  | "testing"
  | "route"
  | "commissioning"
  | "connection"
  | "siteExpenses"
  | "dpr"
  | "planning"
  | "complaint"
  | "attention"
  | "pbg"
  | "customer";

/** One colour per work icon (same on every screen). */
export const WORK_COLOR: Record<WorkIconKey, string> = {
  survey: "#8b5cf6",
  gi: "#2563eb",
  gc: "#0891b2",
  laying: "#a16207",
  valve: "#475569",
  pre: "#d97706",
  conversion: "#16a34a",
  jmr: "#7c3aed",
  testing: "#0284c7",
  route: "#ea580c",
  commissioning: "#15803d",
  connection: "#0d9488",
  siteExpenses: "#ca8a04",
  dpr: "#f97316",
  planning: "#f97316",
  complaint: "#dc2626",
  attention: "#e11d48",
  pbg: "#4f46e5",
  customer: "#f97316",
};

/** Readable task names (plan / DPR / stats). */
export const TASK_LABEL: Record<string, string> = {
  survey: "Survey",
  gi: "GI",
  gc: "GC",
  laying: "Laying",
  valve: "Valve Chamber",
  pre: "Pre Commissioning",
  conversion: "Conversion",
  jmr: "JMR",
  testing: "Flushing / Testing",
  route: "Route / Pole Marker",
  commissioning: "Commissioning",
};

export type ExpenseIconKey =
  | "worker_payment"
  | "supervisor_payment"
  | "plumber_payment"
  | "rent"
  | "material_expense"
  | "other_expense";

/** One colour per expense category. */
export const EXPENSE_COLOR: Record<ExpenseIconKey, string> = {
  worker_payment: "#ea580c",
  supervisor_payment: "#2563eb",
  plumber_payment: "#16a34a",
  rent: "#d97706",
  material_expense: "#0891b2",
  other_expense: "#64748b",
};

export type EmptyIllustrationKind = "plan" | "dpr" | "noProject" | "offline" | "customers" | "expenses" | "notifications" | "generic";

type IconProps = { size?: number; color?: string };

/**
 * A glyph on a soft tinted rounded square (light gradient of the colour), or
 * the bare glyph when `bare` is set (for places that draw their own badge).
 */
function BadgeIcon({
  id,
  glyph,
  size,
  color,
  bare,
}: {
  id: string;
  glyph: (color: string) => ReactElement;
  size: number;
  color: string;
  bare?: boolean;
}) {
  if (bare) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <G stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
          {glyph(color)}
        </G>
      </Svg>
    );
  }
  const gradientId = `hn-icon-${id}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0.2} />
          <Stop offset="1" stopColor={color} stopOpacity={0.08} />
        </LinearGradient>
      </Defs>
      <Rect x={0.5} y={0.5} width={31} height={31} rx={9} fill={`url(#${gradientId})`} stroke={color} strokeOpacity={0.18} />
      <G transform="translate(4 4)" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {glyph(color)}
      </G>
    </Svg>
  );
}

/** A work task / stage icon in its own colour (badge by default). */
export function WorkIcon({ name, size = 24, color, bare }: IconProps & { name: WorkIconKey; bare?: boolean }) {
  const glyph = WORK_GLYPHS[name] ?? WORK_GLYPHS.survey;
  return <BadgeIcon id={`w-${name}`} glyph={glyph} size={size} color={color ?? WORK_COLOR[name] ?? "#f97316"} bare={bare} />;
}

/** An expense category icon in its own colour. */
export function ExpenseIcon({ category, size = 24, color, bare }: IconProps & { category: ExpenseIconKey | string; bare?: boolean }) {
  const key = (category in EXPENSE_GLYPHS ? category : "other_expense") as ExpenseIconKey;
  return <BadgeIcon id={`e-${key}`} glyph={EXPENSE_GLYPHS[key]} size={size} color={color ?? EXPENSE_COLOR[key]} bare={bare} />;
}

/** Plumber (pipe wrench) or labour (helmet); bare glyph, sized for chips. */
export function WorkerIcon({ category, size = 16, color }: IconProps & { category?: "plumber" | "labour" }) {
  const kind = category === "labour" ? "labour" : "plumber";
  return (
    <BadgeIcon
      id={`k-${kind}`}
      glyph={WORKER_GLYPHS[kind]}
      size={size}
      color={color ?? (kind === "labour" ? EXPENSE_COLOR.worker_payment : EXPENSE_COLOR.plumber_payment)}
      bare
    />
  );
}

// ---------- Empty-state illustrations (96px, soft orange / blue) ----------

const ORANGE = "#f97316";
const ORANGE_SOFT = "#fdba74";
const BLUE = "#3b82f6";
const BLUE_SOFT = "#bfdbfe";
const PAPER = "#ffffff";

function Scene({ id, tint, children, size }: { id: string; tint: "orange" | "blue"; children: ReactNode; size: number }) {
  const from = tint === "orange" ? "#fff7ed" : "#eff6ff";
  const to = tint === "orange" ? "#ffedd5" : "#dbeafe";
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" fill="none">
      <Defs>
        <LinearGradient id={`hn-empty-${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Circle cx={48} cy={48} r={45} fill={`url(#hn-empty-${id})`} />
      <G strokeLinecap="round" strokeLinejoin="round">
        {children}
      </G>
    </Svg>
  );
}

export function EmptyIllustration({ kind, size = 96 }: { kind: EmptyIllustrationKind; size?: number }) {
  switch (kind) {
    case "plan":
      // Empty clipboard leaning on a calendar.
      return (
        <Scene id="plan" tint="orange" size={size}>
          <Rect x={50} y={30} width={28} height={26} rx={5} fill={PAPER} stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M50 39h28" stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M57 26v8M71 26v8" stroke={BLUE} strokeWidth={2.5} />
          <Rect x={22} y={24} width={32} height={46} rx={6} fill={PAPER} stroke={ORANGE_SOFT} strokeWidth={2.5} />
          <Rect x={31} y={19} width={14} height={9} rx={3.5} fill={ORANGE} />
          <Path d="M30 40h16M30 49h12M30 58h8" stroke="#fed7aa" strokeWidth={3} strokeDasharray="1 5" />
        </Scene>
      );
    case "dpr":
      // Report sheet with a pipe and a helmet.
      return (
        <Scene id="dpr" tint="orange" size={size}>
          <Rect x={26} y={20} width={36} height={48} rx={6} fill={PAPER} stroke={ORANGE_SOFT} strokeWidth={2.5} />
          <Path d="M34 32h20M34 40h14" stroke="#fed7aa" strokeWidth={3} />
          <Path d="M36 58v-6M44 58v-10M52 58v-4" stroke={ORANGE} strokeWidth={3.5} />
          <Path d="M16 74h30" stroke={BLUE} strokeWidth={5} />
          <Path d="M16 70v8" stroke={BLUE} strokeWidth={2.5} />
          <Path d="M58 70a11 11 0 0 1 22 0" fill={ORANGE} />
          <Path d="M54 71h30" stroke={ORANGE} strokeWidth={3} />
          <Path d="M69 59v6" stroke={PAPER} strokeWidth={2} />
        </Scene>
      );
    case "noProject":
      // Folded map with a question mark.
      return (
        <Scene id="noProject" tint="blue" size={size}>
          <Path d="M20 30l18-6 20 6 18-6v42l-18 6-20-6-18 6z" fill={PAPER} stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M38 24v42M58 30v42" stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Circle cx={48} cy={47} r={13} fill={ORANGE} />
          <Path d="M44 43.5a4 4 0 1 1 5.6 3.7c-1 .5-1.6 1.3-1.6 2.3v.8" stroke={PAPER} strokeWidth={2.8} />
          <Circle cx={48} cy={54.5} r={1.6} fill={PAPER} />
        </Scene>
      );
    case "offline":
      // Signal bars with a break, over a pipe.
      return (
        <Scene id="offline" tint="blue" size={size}>
          <Path d="M28 58v-6M38 58V44M48 58V36M58 58V30" stroke={BLUE_SOFT} strokeWidth={6} />
          <Path d="M28 58v-6M38 58V44" stroke={BLUE} strokeWidth={6} />
          <Path d="M24 28l48 34" stroke={ORANGE} strokeWidth={4} />
          <Path d="M18 70h60" stroke={BLUE} strokeWidth={6} />
          <Path d="M18 66v8M78 66v8" stroke={BLUE} strokeWidth={2.5} />
        </Scene>
      );
    case "customers":
      // Two houses.
      return (
        <Scene id="customers" tint="orange" size={size}>
          <Path d="M48 66V44l14-11 14 11v22z" fill={PAPER} stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M58 66v-9h8v9" stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M20 68V42l17-13 17 13v26z" fill={PAPER} stroke={ORANGE_SOFT} strokeWidth={2.5} />
          <Path d="M17 44l20-15 20 15" stroke={ORANGE} strokeWidth={3.5} />
          <Path d="M32 68V56h10v12" fill="#ffedd5" stroke={ORANGE_SOFT} strokeWidth={2.5} />
          <Path d="M14 70h68" stroke={BLUE_SOFT} strokeWidth={2.5} />
        </Scene>
      );
    case "expenses":
      // Wallet with a receipt.
      return (
        <Scene id="expenses" tint="orange" size={size}>
          <Path d="M34 22h26v28l-4-3-4 3-4-3-4 3-4-3-6 3z" fill={PAPER} stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M40 30h14M40 37h9" stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Rect x={20} y={42} width={56} height={32} rx={7} fill={ORANGE} />
          <Rect x={56} y={52} width={20} height={12} rx={4} fill="#fdba74" />
          <Circle cx={63} cy={58} r={2.4} fill={PAPER} />
        </Scene>
      );
    case "notifications":
      // Bell.
      return (
        <Scene id="notifications" tint="blue" size={size}>
          <Path d="M48 22a16 16 0 0 1 16 16v12l5 8H27l5-8V38a16 16 0 0 1 16-16z" fill={PAPER} stroke={BLUE_SOFT} strokeWidth={2.5} />
          <Path d="M42 64a6 6 0 0 0 12 0" stroke={BLUE} strokeWidth={3} />
          <Circle cx={63} cy={28} r={7} fill={ORANGE} />
          <Path d="M48 18v4" stroke={BLUE} strokeWidth={3} />
        </Scene>
      );
    default:
      // Empty tray.
      return (
        <Scene id="generic" tint="orange" size={size}>
          <Path d="M22 50l8-18h36l8 18v16a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4z" fill={PAPER} stroke={ORANGE_SOFT} strokeWidth={2.5} />
          <Path d="M22 50h16l3 6h14l3-6h16" stroke={ORANGE} strokeWidth={3} />
          <Path d="M40 40h16" stroke="#fed7aa" strokeWidth={3} />
        </Scene>
      );
  }
}
