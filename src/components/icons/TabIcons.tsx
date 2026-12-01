import Svg, { Circle, Path, Rect } from "react-native-svg";

/**
 * Bottom tab icons: an outline when the tab is idle, a solid (filled) shape
 * when it is the active tab. Drawn on a 24x24 grid.
 */
export type TabIconName = "home" | "attendance" | "explore" | "customers" | "planning" | "expenses";

type Props = { name: TabIconName; active: boolean; color: string; size?: number; /** Tab bar background, used for details cut into a filled icon. */ cutColor?: string };

export function TabBarIcon({ name, active, color, size = 26, cutColor = "#ffffff" }: Props) {
  const stroke = { stroke: color, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  // Inner details on a filled shape are cut out in the tab bar's background (white-ish).
  const cut = { stroke: cutColor, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === "home" ? (
        active ? (
          <>
            <Path d="M3.5 10.6 12 3.8l8.5 6.8V19a1.6 1.6 0 0 1-1.6 1.6H5.1A1.6 1.6 0 0 1 3.5 19z" fill={color} {...stroke} />
            <Path d="M9.6 20.4v-5a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1v5" fill="none" {...cut} />
          </>
        ) : (
          <>
            <Path d="M3.5 10.6 12 3.8l8.5 6.8V19a1.6 1.6 0 0 1-1.6 1.6H5.1A1.6 1.6 0 0 1 3.5 19z" fill="none" {...stroke} />
            <Path d="M9.6 20.4v-5a1 1 0 0 1 1-1h2.8a1 1 0 0 1 1 1v5" fill="none" {...stroke} />
          </>
        )
      ) : null}

      {name === "attendance" ? (
        <>
          <Rect x={3.5} y={5} width={17} height={15.5} rx={2.6} fill={active ? color : "none"} {...stroke} />
          <Path d="M8 3v4M16 3v4" fill="none" {...stroke} />
          <Path d="M3.5 9.8h17" fill="none" {...(active ? cut : stroke)} />
          <Path d="M8.6 14.6l2.2 2.2 4.6-4.6" fill="none" {...(active ? cut : stroke)} />
        </>
      ) : null}

      {name === "explore" ? (
        <>
          <Rect x={3.5} y={3.5} width={7.4} height={7.4} rx={2} fill={active ? color : "none"} {...stroke} />
          <Rect x={13.1} y={3.5} width={7.4} height={7.4} rx={2} fill={active ? color : "none"} {...stroke} />
          <Rect x={3.5} y={13.1} width={7.4} height={7.4} rx={2} fill={active ? color : "none"} {...stroke} />
          <Circle cx={16.8} cy={16.8} r={3.9} fill={active ? color : "none"} {...stroke} />
        </>
      ) : null}

      {name === "customers" ? (
        <>
          <Circle cx={9.5} cy={8} r={3.6} fill={active ? color : "none"} {...stroke} />
          <Path d="M3 19.6c.6-3.3 3.2-5.4 6.5-5.4s5.9 2.1 6.5 5.4z" fill={active ? color : "none"} {...stroke} />
          <Path d="M15.6 4.6a3.4 3.4 0 0 1 0 6.6M17.6 14.4c1.8.7 3 2.6 3.4 5.2" fill="none" {...stroke} />
        </>
      ) : null}

      {name === "planning" ? (
        <>
          <Rect x={4.5} y={4.5} width={15} height={16.5} rx={2.4} fill={active ? color : "none"} {...stroke} />
          <Rect x={8.6} y={2.8} width={6.8} height={3.6} rx={1.2} fill={active ? color : cutColor} {...(active ? cut : stroke)} />
          <Path d="M8.4 11h7.2M8.4 14.6h7.2M8.4 18.2h4" fill="none" {...(active ? cut : stroke)} />
        </>
      ) : null}

      {name === "expenses" ? (
        <>
          <Rect x={3} y={5.5} width={18} height={14} rx={2.8} fill={active ? color : "none"} {...stroke} />
          <Path d="M3 9.4h18" fill="none" {...(active ? cut : stroke)} />
          <Path d="M9.4 12.4h5.2M9.4 14.6h5.2M10.6 12.4c1.6 0 2.4.8 2.4 2.2s-1 2.4-2.6 2.4l2.6 1.8" fill="none" {...(active ? cut : stroke)} />
        </>
      ) : null}
    </Svg>
  );
}
