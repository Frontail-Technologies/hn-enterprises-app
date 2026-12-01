import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

/**
 * Field-work stage icons, same style as the Explore tiles: solid ink shapes,
 * details cut out in the card colour, one brand-accent part, a ground shadow.
 * Drawn on a 48x48 grid.
 */
export type FieldIconName =
  | "plan"
  | "dpr"
  | "excavator"
  | "survey"
  | "gi"
  | "valve"
  | "fittings"
  | "lmc"
  | "civil"
  | "mdpe"
  | "meter"
  | "billing"
  | "documents";

type Props = { name: FieldIconName; ink: string; accent: string; paper: string; size?: number };

export function FieldIcon({ name, ink, accent, paper, size = 60 }: Props) {
  const cut = { stroke: paper, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  const pipe = (width: number, color: string) => ({
    stroke: color,
    strokeWidth: width,
    strokeLinecap: "butt" as const,
    strokeLinejoin: "round" as const,
    fill: "none",
  });

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Ellipse cx={24} cy={44.5} rx={15} ry={1.8} fill={ink} fillOpacity={0.14} />

      {name === "plan" ? (
        // Day plan: calendar page with task rows, accent pencil.
        <>
          <Rect x={5} y={8} width={32} height={35} rx={4} fill={ink} />
          <Path d="M5 12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v5H5z" fill={accent} />
          <Rect x={11} y={4} width={4} height={8} rx={2} fill={ink} />
          <Rect x={27} y={4} width={4} height={8} rx={2} fill={ink} />
          <Path d="M11 25h3M18 25h12M11 31h3M18 31h12M11 37h3M18 37h7" {...cut} />
          <Path d="M32 44l1.3-5 10-10 3.7 3.7-10 10z" fill={accent} stroke={paper} strokeWidth={2} strokeLinejoin="round" />
        </>
      ) : null}

      {name === "dpr" ? (
        // Daily progress report: report with progress bars, accent tick seal.
        <>
          <Path d="M8 4h20l9 9v29a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill={ink} />
          <Path d="M28 4v6a3 3 0 0 0 3 3h6" fill="none" stroke={paper} strokeWidth={2} strokeLinejoin="round" />
          <Rect x={10} y={19} width={18} height={4} rx={2} fill={paper} />
          <Rect x={10} y={19} width={12} height={4} rx={2} fill={accent} />
          <Rect x={10} y={27} width={18} height={4} rx={2} fill={paper} />
          <Rect x={10} y={27} width={7} height={4} rx={2} fill={accent} />
          <Circle cx={35} cy={36} r={8.5} fill={accent} stroke={paper} strokeWidth={2.4} />
          <Path d="M31.4 36.2l2.6 2.6 4.6-4.8" {...cut} strokeWidth={2.6} />
        </>
      ) : null}

      {name === "excavator" ? (
        // Digger: tracks, cab, accent arm and bucket.
        <>
          <Rect x={4} y={34} width={26} height={8} rx={4} fill={ink} />
          <Circle cx={8.5} cy={38} r={1.8} fill={paper} />
          <Circle cx={17} cy={38} r={1.8} fill={paper} />
          <Circle cx={25.5} cy={38} r={1.8} fill={paper} />
          <Path d="M7 33V22a3 3 0 0 1 3-3h9l4 6v8z" fill={ink} />
          <Path d="M11 22.5h6.5l2.6 4H11z" fill={paper} />
          <Path d="M21 25L31 11l11 9" {...pipe(4.4, accent)} strokeLinecap="round" />
          <Path d="M38.5 18.5l5 2.5-2 9.5-8-4z" fill={ink} />
        </>
      ) : null}

      {name === "survey" ? (
        // Clipboard with ticks and a pencil.
        <>
          <Rect x={7} y={7} width={28} height={36} rx={4} fill={ink} />
          <Rect x={14} y={3.5} width={14} height={7} rx={2.4} fill={accent} />
          <Path d="M12.5 19l2 2 3.5-3.5M21.5 19.5H29M12.5 28l2 2 3.5-3.5M21.5 28.5H29" {...cut} />
          <Path d="M30 41l1.4-5.4 9.8-9.8 4 4-9.8 9.8z" fill={accent} stroke={paper} strokeWidth={2} strokeLinejoin="round" />
        </>
      ) : null}

      {name === "gi" ? (
        // GI pipe elbow with flanges, accent measuring tape.
        <>
          <Path d="M4 17h13a9 9 0 0 1 9 9v16" {...pipe(8, ink)} />
          <Rect x={2.5} y={11} width={4} height={12} rx={1.2} fill={ink} />
          <Rect x={20} y={38.5} width={12} height={4} rx={1.2} fill={ink} />
          <Circle cx={36} cy={13} r={8.5} fill={accent} />
          <Circle cx={36} cy={13} r={3} fill={paper} />
          <Path d="M36 21.5h8.5v4H36" fill={accent} />
        </>
      ) : null}

      {name === "valve" ? (
        // Isolation valve on a pipe, accent handwheel.
        <>
          <Rect x={3} y={28} width={42} height={8} rx={1.5} fill={ink} />
          <Path d="M15 24h18l-2.5 16h-13z" fill={ink} />
          <Rect x={22} y={14} width={4} height={10} fill={ink} />
          <Rect x={9} y={9} width={30} height={6} rx={3} fill={accent} />
          <Path d="M19.5 32h9" {...cut} />
        </>
      ) : null}

      {name === "fittings" ? (
        // Pipe tee with an accent spanner.
        <>
          <Path d="M4 30h40M24 30V12" {...pipe(8, ink)} />
          <Rect x={18} y={24} width={12} height={12} rx={2} fill={ink} />
          <Path d="M16 30h16" {...cut} />
          <Path d="M30 20l8.5-8.5" stroke={accent} strokeWidth={4.6} strokeLinecap="round" />
          <Path d="M35.2 4.6a7 7 0 0 0 8.2 8.2l-3.3-3.3.5-3.4 3.4-.5z" fill={accent} />
          <Circle cx={40} cy={8} r={5.6} fill={accent} />
          <Path d="M42.6 3.2l-3.5 3.5 2.2 2.2 3.5-3.5" fill={paper} />
        </>
      ) : null}

      {name === "lmc" ? (
        // Pipeline in a trench, accent pipe.
        <>
          <Path d="M3 18h12l3 6h12l3-6h12v24H3z" fill={ink} />
          <Path d="M18 24l1 4h10l1-4" {...cut} />
          <Rect x={3} y={28} width={42} height={6} rx={3} fill={accent} />
          <Path d="M10 37h3M20 39h3M33 37h3" {...cut} />
          <Path d="M24 4v8M20 8l4 4 4-4" stroke={accent} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      ) : null}

      {name === "civil" ? (
        // Brick wall with an accent shovel.
        <>
          <Rect x={4} y={20} width={30} height={22} rx={2} fill={ink} />
          <Path d="M4 27.5h30M4 34.8h30M14 20v7.5M25 20v7.5M9 27.5v7.3M19.5 27.5v7.3M29 27.5v7.3M14 34.8V42M25 34.8V42" {...cut} strokeWidth={1.8} />
          <Path d="M40 4v24" stroke={accent} strokeWidth={3.6} strokeLinecap="round" />
          <Path d="M35 26h10v8a5 5 0 0 1-10 0z" fill={accent} />
          <Rect x={36.5} y={2.5} width={7} height={4} rx={2} fill={ink} />
        </>
      ) : null}

      {name === "mdpe" ? (
        // Coil of MDPE pipe with a coupler.
        <>
          <Circle cx={22} cy={25} r={15} stroke={accent} strokeWidth={6} fill="none" />
          <Circle cx={22} cy={25} r={7.5} stroke={accent} strokeWidth={4} fill="none" />
          <Path d="M37 25h8" {...pipe(6, accent)} />
          <Rect x={33} y={19.5} width={7} height={11} rx={1.6} fill={ink} />
          <Path d="M36.5 22v6" {...cut} strokeWidth={1.8} />
        </>
      ) : null}

      {name === "meter" ? (
        // Gas meter with a counter window and accent pipes.
        <>
          <Path d="M14 4v8M34 4v8" {...pipe(5, accent)} />
          <Rect x={8} y={11} width={32} height={31} rx={4} fill={ink} />
          <Rect x={12.5} y={17} width={23} height={7} rx={1.4} fill={paper} />
          <Path d="M17 18.8v3.4M21 18.8v3.4M25 18.8v3.4" stroke={ink} strokeWidth={1.6} strokeLinecap="round" />
          <Rect x={28} y={18.5} width={6} height={4} rx={0.8} fill={accent} />
          <Rect x={14} y={29} width={20} height={8} rx={2} {...cut} strokeWidth={1.8} />
        </>
      ) : null}

      {name === "billing" ? (
        // Bill with a torn edge and an accent rupee seal.
        <>
          <Path d="M8 4h26v38l-3.3-2.5-3.2 2.5-3.3-2.5-3.2 2.5-3.3-2.5-3.2 2.5-3.2-2.5L8 42z" fill={ink} />
          <Path d="M13 12h16M13 18h16M13 24h9" {...cut} />
          <Circle cx={35} cy={33} r={9} fill={accent} stroke={paper} strokeWidth={2.4} />
          <Path d="M31.8 29h6.6M31.8 32h6.6M34.6 29c2.4 0 3.4 1 3.4 2.6s-1.3 2.7-3.6 2.7l3.4 3" stroke={paper} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      ) : null}

      {name === "documents" ? (
        // Folder with an accent photo.
        <>
          <Path d="M4 12a3 3 0 0 1 3-3h10l4 4h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill={ink} />
          <Rect x={13} y={18} width={22} height={17} rx={2} fill={paper} />
          <Path d="M15.5 32.5l5.5-6.5 4 4.5 2.5-3 5 5z" fill={accent} />
          <Circle cx={29} cy={22.5} r={2} fill={accent} />
        </>
      ) : null}
    </Svg>
  );
}
