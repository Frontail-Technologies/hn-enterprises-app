/**
 * The app's own icon set (custom SVGs, one style everywhere). Every screen
 * that shows a work task, expense category, worker or empty state uses these,
 * so the same work always has the same icon and colour.
 *
 * NOTE: shapes are being designed in ./glyphs.tsx; this file is the stable API.
 */
import Svg, { Circle, Path, Rect } from "react-native-svg";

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

export type EmptyIllustrationKind = "plan" | "dpr" | "noProject" | "offline" | "customers" | "expenses" | "notifications" | "generic";

type IconProps = { size?: number; color?: string };

/** Temporary shape until the designed glyph lands: a tinted rounded square with a dot. */
function Placeholder({ size = 24, color = "#f97316" }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={2} y={2} width={20} height={20} rx={6} fill={color} fillOpacity={0.15} />
      <Circle cx={12} cy={12} r={4} fill={color} />
    </Svg>
  );
}

export function WorkIcon({ name, size = 24, color }: IconProps & { name: WorkIconKey }) {
  return <Placeholder size={size} color={color ?? WORK_COLOR[name]} />;
}

export function ExpenseIcon({ category, size = 24, color }: IconProps & { category: ExpenseIconKey | string }) {
  void category;
  return <Placeholder size={size} color={color} />;
}

/** Plumber (pipe wrench) or labour (helmet). */
export function WorkerIcon({ category, size = 16, color }: IconProps & { category?: "plumber" | "labour" }) {
  void category;
  return <Placeholder size={size} color={color} />;
}

export function EmptyIllustration({ kind, size = 96 }: { kind: EmptyIllustrationKind; size?: number }) {
  void kind;
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Circle cx={48} cy={48} r={44} fill="#ffedd5" />
      <Path d="M30 56h36M34 44h28" stroke="#fdba74" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}
