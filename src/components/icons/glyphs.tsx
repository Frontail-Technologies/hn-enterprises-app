/**
 * Shapes of the app's own icons, drawn on a 24x24 grid with rounded caps and
 * joins. Each glyph is a fragment of SVG children; the caller (index.tsx)
 * puts it inside a group that sets the stroke colour and width, so stroke
 * shapes need no colour here. `accent` marks the few filled bits (dots, tips).
 */
import type { ReactElement } from "react";
import { Circle, Path, Rect } from "react-native-svg";

import type { ExpenseIconKey, WorkIconKey } from "./index";

type Glyph = (color: string) => ReactElement;

const dot = (cx: number, cy: number, r: number, color: string) => <Circle cx={cx} cy={cy} r={r} fill={color} stroke="none" />;

export const WORK_GLYPHS: Record<WorkIconKey, Glyph> = {
  // Clipboard with a pencil.
  survey: (color) => (
    <>
      <Rect x={4.5} y={4} width={12} height={16} rx={2} />
      <Path d="M8.5 4V2.8h4V4" />
      <Path d="M7.5 9.5h6M7.5 12.5h3.5" />
      <Path d="M14.5 20.5l.8-3 4.6-4.6 2.2 2.2-4.6 4.6-3 .8z" fill={color} fillOpacity={0.18} />
    </>
  ),
  // GI pipe elbow with end flanges.
  gi: () => (
    <>
      <Path d="M3 8h8a6 6 0 0 1 6 6v7" />
      <Path d="M3 14h5a3 3 0 0 1 3 3v4" />
      <Path d="M3 6.5v9M9.5 21h9" />
    </>
  ),
  // Pipe through a valve with a handle.
  gc: (color) => (
    <>
      <Path d="M2 14h7M15 14h7M2 19h7M15 19h7" />
      <Rect x={9} y={11.5} width={6} height={10} rx={1.5} fill={color} fillOpacity={0.15} />
      <Path d="M12 11.5V7M8.5 7h7" />
    </>
  ),
  // Pipe lying in a trench.
  laying: (color) => (
    <>
      <Path d="M2 9h4v10h12V9h4" />
      <Circle cx={12} cy={14.5} r={3} />
      {dot(12, 14.5, 1, color)}
      <Path d="M3.5 6l1-1.5M8 6l1-1.5M16 6l1-1.5M20.5 6l1-1.5" strokeOpacity={0.6} />
    </>
  ),
  // Valve wheel above a chamber cover.
  valve: (color) => (
    <>
      <Circle cx={12} cy={8} r={4.5} />
      <Path d="M12 3.5v9M7.5 8h9" />
      <Rect x={3} y={14.5} width={18} height={6.5} rx={1.5} fill={color} fillOpacity={0.15} />
      <Path d="M7 17.75h10" />
    </>
  ),
  // Pressure gauge.
  pre: (color) => (
    <>
      <Circle cx={12} cy={12.5} r={8} />
      <Path d="M6.8 12.5h1.4M15.8 12.5h1.4M12 7.2v1.4M8.4 8.9l1 1M15.6 8.9l-1 1" />
      <Path d="M12 12.5l3.6-3.6" />
      {dot(12, 12.5, 1.4, color)}
      <Path d="M9 20.5h6" />
    </>
  ),
  // Gas burner flame.
  conversion: (color) => (
    <>
      <Path
        d="M12 2.8c.9 2.8 4.9 4.8 4.9 9.6a4.9 4.9 0 0 1-9.8 0c0-2.1 1.1-3.6 2.2-4.6.2 1.7.9 2.8 2 3.2-.7-2.7.1-5.6.7-8.2z"
        fill={color}
        fillOpacity={0.16}
      />
      <Path d="M5.5 20.5h13" />
    </>
  ),
  // Measurement sheet and a tape.
  jmr: (color) => (
    <>
      <Rect x={3.5} y={3} width={11} height={15.5} rx={2} />
      <Path d="M6.5 7.5h5M6.5 10.5h5M6.5 13.5h3" />
      <Circle cx={17} cy={16.5} r={4} fill={color} fillOpacity={0.15} />
      {dot(17, 16.5, 1.2, color)}
      <Path d="M17 20.5h4.5" />
    </>
  ),
  // Pipe end with air coming out.
  testing: (color) => (
    <>
      <Path d="M2 15h11M2 20h11M13 13.5v8" />
      <Path d="M18 3.8c1.6 2.2 2.4 3.6 2.4 4.8a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.6 2.4-4.8z" fill={color} fillOpacity={0.2} />
      {dot(20.5, 13.5, 1, color)}
      {dot(16.5, 12.5, 0.8, color)}
      {dot(18.5, 16.5, 0.7, color)}
    </>
  ),
  // Route marker post with an arrow.
  route: (color) => (
    <>
      <Rect x={6.5} y={3} width={11} height={7} rx={1.5} fill={color} fillOpacity={0.15} />
      <Path d="M9.5 6.5h5M13 5l1.5 1.5L13 8" />
      <Path d="M12 10v11M8 21h8" />
    </>
  ),
  // Gauge with a tick.
  commissioning: (color) => (
    <>
      <Circle cx={12} cy={12} r={8.5} fill={color} fillOpacity={0.12} />
      <Path d="M12 3.5V5M3.5 12H5M19 12h1.5" />
      <Path d="M8.3 12.4l2.6 2.6 5-5.4" />
    </>
  ),
  // Two pipes joined by a coupling.
  connection: (color) => (
    <>
      <Path d="M2.5 12h6.5M15 12h6.5" />
      <Rect x={9} y={8.5} width={6} height={7} rx={1.5} fill={color} fillOpacity={0.15} />
      <Path d="M10.5 6v2.5M13.5 6v2.5M10.5 15.5V18M13.5 15.5V18" />
    </>
  ),
  // Site cone with a rupee coin.
  siteExpenses: (color) => (
    <>
      <Path d="M5 20.5L8.4 9h3.2l3.4 11.5" />
      <Path d="M6.6 15h6.8" />
      <Path d="M3 20.5h14" />
      <Circle cx={17.5} cy={7} r={4} fill={color} fillOpacity={0.15} />
      <Path d="M16 5.4h3M16 7h3M16.8 5.4c1.4 0 1.4 3.2 0 3.2l2 2" />
    </>
  ),
  // Report sheet with a small bar chart.
  dpr: (color) => (
    <>
      <Rect x={4.5} y={3} width={15} height={18} rx={2} />
      <Path d="M8 7.5h8M8 10.5h5" />
      <Path d="M9 18v-3M12 18v-5M15 18v-2" stroke={color} />
    </>
  ),
  // Calendar with a tick.
  planning: (color) => (
    <>
      <Rect x={3} y={5} width={18} height={15.5} rx={2} />
      <Path d="M3 10h18M8 3v4M16 3v4" />
      <Path d="M8.5 15l2.2 2.2 4.6-4.6" stroke={color} />
    </>
  ),
  // Chat bubble with "!".
  complaint: (color) => (
    <>
      <Path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 17h-9.5L6 20.5V17H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5z" fill={color} fillOpacity={0.12} />
      <Path d="M12 8v4.2" />
      {dot(12, 14.6, 1, color)}
    </>
  ),
  // Warning triangle.
  attention: (color) => (
    <>
      <Path d="M12 3.5L21.5 20h-19z" fill={color} fillOpacity={0.12} />
      <Path d="M12 9.5v4.8" />
      {dot(12, 17, 1, color)}
    </>
  ),
  // Document with an approval badge.
  pbg: (color) => (
    <>
      <Rect x={3.5} y={3} width={12} height={16} rx={2} />
      <Path d="M6.5 7.5h6M6.5 10.5h4" />
      <Circle cx={17} cy={16} r={4.2} fill={color} fillOpacity={0.15} />
      <Path d="M15.3 16l1.2 1.2 2.3-2.4" />
    </>
  ),
  // A house.
  customer: (color) => (
    <>
      <Path d="M3.5 11L12 4l8.5 7" />
      <Path d="M6 9.5V20h12V9.5" />
      <Path d="M10 20v-5h4v5" fill={color} fillOpacity={0.15} />
    </>
  ),
};

/** Pipe wrench. */
const wrench: Glyph = (color) => (
  <Path
    d="M15 3.2a4.6 4.6 0 0 0-4.1 6.5L3.7 16.9a1.9 1.9 0 0 0 2.7 2.7l7.2-7.2a4.6 4.6 0 0 0 6.5-4.1l-2.8 2.8-2.7-.6-.6-2.7 2.8-2.8c-.6-.2-1.2-.3-1.8-.3z"
    fill={color}
    fillOpacity={0.15}
  />
);

/** Safety helmet. */
const helmet: Glyph = (color) => (
  <>
    <Path d="M4.5 16a7.5 7.5 0 0 1 15 0" fill={color} fillOpacity={0.15} />
    <Path d="M2.5 16.5h19" />
    <Path d="M10.2 8.8v5M13.8 8.8v5" />
    <Path d="M4 19.5h16" strokeOpacity={0.5} />
  </>
);

export const WORKER_GLYPHS = { plumber: wrench, labour: helmet };

export const EXPENSE_GLYPHS: Record<ExpenseIconKey, Glyph> = {
  worker_payment: helmet,
  // Person with a badge.
  supervisor_payment: (color) => (
    <>
      <Circle cx={10} cy={7.5} r={3.5} />
      <Path d="M3.5 20a6.5 6.5 0 0 1 13 0" />
      <Circle cx={18} cy={15} r={3.2} fill={color} fillOpacity={0.18} />
      <Path d="M16.7 15l.9.9 1.7-1.8" />
    </>
  ),
  plumber_payment: wrench,
  // House with a key.
  rent: (color) => (
    <>
      <Path d="M3 11l7.5-6.5L18 11" />
      <Path d="M5 9.5V20h7" />
      <Circle cx={16.5} cy={15.5} r={2.6} fill={color} fillOpacity={0.18} />
      <Path d="M18.4 17.4l3.1 3.1M20.3 19.3l1.2-1.2" />
    </>
  ),
  // Bundle of three pipes.
  material_expense: (color) => (
    <>
      <Circle cx={8} cy={9.5} r={3.4} />
      <Circle cx={16} cy={9.5} r={3.4} />
      <Circle cx={12} cy={16.5} r={3.4} />
      {dot(8, 9.5, 1, color)}
      {dot(16, 9.5, 1, color)}
      {dot(12, 16.5, 1, color)}
    </>
  ),
  other_expense: (color) => (
    <>
      {dot(6, 12, 1.8, color)}
      {dot(12, 12, 1.8, color)}
      {dot(18, 12, 1.8, color)}
    </>
  ),
};
