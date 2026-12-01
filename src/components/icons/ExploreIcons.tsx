import Svg, { Circle, G, Path, Rect } from "react-native-svg";

/**
 * Explore tile icons, drawn on a 48x48 grid: a bold outline in the ink
 * colour, one solid accent shape that carries the meaning (the roof, the
 * pin, the clock hand...) and a soft accent tint behind for depth.
 */
export type ExploreIconName =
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
  const line = { stroke: ink, strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Circle cx={24} cy={24} r={23} fill={accent} fillOpacity={0.12} />
      <G transform="translate(4.6 4.6) scale(0.81)">
      {name === "customers" ? (
        // A home on the gas network: accent roof, door with a flame.
        <>
          <Path d="M9 22v18h30V22" fill={paper} {...line} />
          <Path d="M5 23.5L24 8l19 15.5z" fill={accent} {...line} />
          <Rect x={13} y={27} width={7} height={6} rx={1} fill="none" {...line} />
          <Path d="M27 40V30a3 3 0 0 1 6 0v10" fill="none" {...line} />
          <Path d="M30 33.2c-1.4 1.2-1.6 2.8-.3 3.8 1.3-1 1.1-2.6.3-3.8z" fill={accent} stroke="none" />
        </>
      ) : null}

      {name === "map" ? (
        // Folded map, dashed route, accent pin.
        <>
          <Path d="M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5z" fill={paper} {...line} />
          <Path d="M17 7v29M31 12v8" fill="none" {...line} />
          <Path d="M9 30c3-1 4-4 7-4" fill="none" {...line} strokeDasharray="1 4.2" />
          <Path d="M31 17.5c-4.9 0-8.5 3.6-8.5 8.2 0 6 8.5 13.3 8.5 13.3s8.5-7.3 8.5-13.3c0-4.6-3.6-8.2-8.5-8.2z" fill={accent} {...line} />
          <Circle cx={31} cy={25.8} r={3} fill={paper} stroke="none" />
        </>
      ) : null}

      {name === "work" ? (
        // Hard hat over a progress bar.
        <>
          <Path d="M8 28a16 16 0 0 1 32 0z" fill={accent} {...line} />
          <Path d="M20.5 12.5V22M27.5 12.5V22" fill="none" {...line} />
          <Rect x={4.5} y={28} width={39} height={5} rx={2.5} fill={paper} {...line} />
          <Rect x={10} y={37.5} width={28} height={5} rx={2.5} fill={paper} {...line} />
          <Rect x={10} y={37.5} width={17} height={5} rx={2.5} fill={accent} {...line} />
        </>
      ) : null}

      {name === "complaints" ? (
        // Speech bubble with an accent alert.
        <>
          <Path d="M8 10h26a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H20l-8 7v-7H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill={paper} {...line} />
          <Circle cx={36} cy={12} r={8.5} fill={accent} {...line} />
          <Path d="M36 8.2v4.6" fill="none" {...line} stroke={paper} />
          <Circle cx={36} cy={16.2} r={1.5} fill={paper} />
          <Path d="M11 20h13M11 25.5h8" fill="none" {...line} />
        </>
      ) : null}

      {name === "stats" ? (
        // Bar chart with a rising trend.
        <>
          <Rect x={11} y={27} width={6} height={10} rx={1.4} fill={paper} {...line} />
          <Rect x={21} y={20} width={6} height={17} rx={1.4} fill={accent} {...line} />
          <Rect x={31} y={14} width={6} height={23} rx={1.4} fill={paper} {...line} />
          <Path d="M9 37h30" fill="none" {...line} />
          <Path d="M10 20l8-6 6 3 9-7M29 10h4v4" fill="none" {...line} />
        </>
      ) : null}

      {name === "attendance" ? (
        // Clock with an accent wedge for the hours worked, and a check.
        <>
          <Circle cx={22} cy={25} r={17} fill={paper} {...line} />
          <Path d="M22 25V13a12 12 0 0 1 11.3 16z" fill={accent} />
          <Path d="M22 14v11l7 4" fill="none" {...line} />
          <Path d="M22 8v2.5M22 39.5V42M5 25h2.5M36.5 25H39" fill="none" {...line} />
          <Circle cx={37} cy={37} r={7.5} fill={accent} {...line} />
          <Path d="M33.8 37.2l2.2 2.2 4-4.2" fill="none" {...line} stroke={paper} />
        </>
      ) : null}

      {name === "activity" ? (
        // Notebook with a pen: the day's log.
        <>
          <Rect x={7} y={6} width={27} height={36} rx={3.5} fill={paper} {...line} />
          <Path d="M7 6h7v36H7z" fill={accent} {...line} />
          <Path d="M19 15h9M19 21h9M19 27h6" fill="none" {...line} />
          <Path d="M37 12h4v25l-2 4-2-4z" fill={paper} {...line} />
          <Path d="M37 17h4" fill="none" {...line} />
        </>
      ) : null}

      {name === "notifications" ? (
        // Bell ringing, accent clapper.
        <>
          <Path d="M13 33V22a11 11 0 0 1 22 0v11l3 4H10z" fill={paper} {...line} />
          <Path d="M24 8V6" fill="none" {...line} />
          <Path d="M19.5 40.5a5 5 0 0 0 9 0" fill={accent} {...line} />
          <Path d="M6 15c.6-3 2-5.6 4-7.6M42 15c-.6-3-2-5.6-4-7.6" fill="none" {...line} />
          <Circle cx={34} cy={13} r={5.5} fill={accent} {...line} />
        </>
      ) : null}
      </G>
    </Svg>
  );
}
