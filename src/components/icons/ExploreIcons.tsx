import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/**
 * Explore tile icons: solid construction-style glyphs (filled ink shapes with
 * details cut out in the card colour), one brand-accent part each, and a soft
 * ground shadow. Drawn on a 48x48 grid.
 */
export type ExploreIconName =
  | "field"
  | "customers"
  | "map"
  | "work"
  | "complaints"
  | "stats"
  | "attendance"
  | "activity"
  | "notifications";

type Props = { name: ExploreIconName; ink: string; accent: string; paper: string; size?: number };

export function ExploreIcon({ name, ink, accent, paper, size = 60 }: Props) {
  const cut = { stroke: paper, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Ellipse cx={24} cy={44.5} rx={15} ry={1.8} fill={ink} fillOpacity={0.14} />

      {name === "field" ? (
        // Digger: tracks, cab, accent arm and bucket.
        <>
          <Rect x={4} y={34} width={26} height={8} rx={4} fill={ink} />
          <Circle cx={8.5} cy={38} r={1.8} fill={paper} />
          <Circle cx={17} cy={38} r={1.8} fill={paper} />
          <Circle cx={25.5} cy={38} r={1.8} fill={paper} />
          <Path d="M7 33V22a3 3 0 0 1 3-3h9l4 6v8z" fill={ink} />
          <Path d="M11 22.5h6.5l2.6 4H11z" fill={paper} />
          <Path d="M21 25L31 11l11 9" stroke={accent} strokeWidth={4.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M38.5 18.5l5 2.5-2 9.5-8-4z" fill={ink} />
        </>
      ) : null}

      {name === "customers" ? (
        // House with a gas flame on the door.
        <>
          <Path d="M24 5L3.5 21.5h5V42h31V21.5h5z" fill={ink} />
          <Path d="M24 5L3.5 21.5h41z" fill={accent} />
          <Rect x={13} y={26} width={8} height={7} rx={1} fill={paper} />
          <Path d="M26.5 42V31a4 4 0 0 1 8 0v11z" fill={paper} />
          <Path d="M30.5 33c-1.7 1.4-2 3.4-.4 4.6 1.6-1.2 1.3-3.2.4-4.6z" fill={accent} />
        </>
      ) : null}

      {name === "map" ? (
        // Folded map with a pin.
        <>
          <Path d="M4 11l12-5 16 5 12-5v30l-12 5-16-5-12 5z" fill={ink} />
          <Path d="M16 6v30M32 11v8" {...cut} />
          <Path d="M8 31c3-1 4.5-4 7.5-4" {...cut} strokeDasharray="0.1 4" />
          <Path d="M32 16c-5.2 0-9 3.8-9 8.7 0 6.4 9 14.3 9 14.3s9-7.9 9-14.3c0-4.9-3.8-8.7-9-8.7z" fill={accent} stroke={paper} strokeWidth={2.2} />
          <Circle cx={32} cy={24.6} r={3.2} fill={paper} />
        </>
      ) : null}

      {name === "work" ? (
        // Worker in a hard hat.
        <>
          <Path d="M8 44c.6-8 6.6-13 16-13s15.4 5 16 13z" fill={ink} />
          <Path d="M21 31l3 6 3-6" fill={paper} />
          <Circle cx={24} cy={22} r={7.5} fill={ink} />
          <Path d="M13.5 17.5a10.5 10.5 0 0 1 21 0z" fill={accent} />
          <Rect x={11} y={16.5} width={26} height={3.6} rx={1.8} fill={accent} />
          <Path d="M24 8v5" stroke={paper} strokeWidth={2} strokeLinecap="round" />
        </>
      ) : null}

      {name === "complaints" ? (
        // Traffic cone: something on site needs attention.
        <>
          <Path d="M20 6h8l11 33H9z" fill={accent} />
          <Path d="M17.2 14.5h13.6M14.5 23h19M11.8 31.5h24.4" stroke={paper} strokeWidth={4} />
          <Rect x={5} y={38} width={38} height={5} rx={1.6} fill={ink} />
          <Rect x={19} y={4} width={10} height={3.4} rx={1.4} fill={ink} />
        </>
      ) : null}

      {name === "stats" ? (
        // Bar chart on a base.
        <>
          <Rect x={7} y={26} width={8} height={14} rx={1.4} fill={ink} />
          <Rect x={18} y={17} width={8} height={23} rx={1.4} fill={accent} />
          <Rect x={29} y={9} width={8} height={31} rx={1.4} fill={ink} />
          <Rect x={4} y={40} width={40} height={3.4} rx={1.7} fill={ink} />
          <Path d="M9 20l9-7 7 3 12-9" stroke={ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      ) : null}

      {name === "attendance" ? (
        // Calendar page with a check.
        <>
          <Rect x={5} y={8} width={38} height={35} rx={4} fill={ink} />
          <Path d="M5 12a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v6H5z" fill={accent} />
          <Rect x={12} y={4} width={4} height={8} rx={2} fill={ink} />
          <Rect x={32} y={4} width={4} height={8} rx={2} fill={ink} />
          <Path d="M16.5 30.5l5 5 10-10.5" {...cut} strokeWidth={3.2} />
        </>
      ) : null}

      {name === "activity" ? (
        // Clipboard with the day's log.
        <>
          <Rect x={8} y={7} width={32} height={37} rx={4} fill={ink} />
          <Rect x={16} y={3.5} width={16} height={7.5} rx={2.4} fill={accent} />
          <Path d="M14.5 19.5h2M21 19.5h12.5M14.5 26.5h2M21 26.5h12.5M14.5 33.5h2M21 33.5h8" {...cut} />
        </>
      ) : null}

      {name === "notifications" ? (
        // Bell with a new-alert dot.
        <>
          <Path d="M12 33V22a12 12 0 0 1 24 0v11l4 5H8z" fill={ink} />
          <Path d="M19 40.5h10a5 5 0 0 1-10 0z" fill={ink} />
          <Rect x={22} y={5} width={4} height={6} rx={2} fill={ink} />
          <Circle cx={35} cy={12} r={7} fill={accent} stroke={paper} strokeWidth={2.4} />
        </>
      ) : null}
    </Svg>
  );
}
