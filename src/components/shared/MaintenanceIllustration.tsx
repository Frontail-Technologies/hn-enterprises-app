import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path, Rect } from "react-native-svg";

import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Outline of a toothed gear centred in a size x size box. */
function gearPath(size: number, teeth: number, toothDepth: number) {
  const c = size / 2;
  const outer = c - 1;
  const root = outer - toothDepth;
  const step = (Math.PI * 2) / teeth;
  const points: string[] = [];
  for (let i = 0; i < teeth; i += 1) {
    const a = i * step;
    // root -> rise -> top -> fall, a quarter step each
    const pts = [
      [root, a],
      [outer, a + step * 0.18],
      [outer, a + step * 0.5],
      [root, a + step * 0.68],
    ];
    for (const [r, angle] of pts) {
      points.push(`${(c + r * Math.cos(angle)).toFixed(2)} ${(c + r * Math.sin(angle)).toFixed(2)}`);
    }
  }
  return `M${points.join("L")}Z`;
}

function Gear({ size, teeth, color, hole }: { size: number; teeth: number; color: string; hole: string }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Path d={gearPath(size, teeth, size * 0.1)} fill={color} />
      <Circle cx={c} cy={c} r={size * 0.2} fill={hole} />
      <Circle cx={c} cy={c} r={size * 0.08} fill={color} />
    </Svg>
  );
}

/**
 * Maintenance animation: a blue gear and an orange gear turning against each
 * other, and a spanner rocking above them. Still when "reduce motion" is on.
 */
export function MaintenanceIllustration({ ink, accent, paper }: { ink: string; accent: string; paper: string }) {
  const reduceMotion = useReducedMotion();
  const spin = useSharedValue(0);
  const rock = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    spin.value = withRepeat(withTiming(360, { duration: 6000, easing: Easing.linear }), -1, false);
    rock.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
        withTiming(-1, { duration: 700, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    return () => {
      cancelAnimation(spin);
      cancelAnimation(rock);
    };
  }, [reduceMotion, spin, rock]);

  const bigGear = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  // 12 teeth vs 8: the small one turns 1.5x as fast, the other way.
  const smallGear = useAnimatedStyle(() => ({ transform: [{ rotate: `${-spin.value * 1.5 + 22}deg` }] }));
  const spanner = useAnimatedStyle(() => ({
    transform: [{ translateY: rock.value * -4 }, { rotate: `${-30 + rock.value * 14}deg` }],
  }));

  return (
    <View style={styles.stage}>
      <View style={[styles.disc, { backgroundColor: accent, opacity: 0.1 }]} />
      <Animated.View style={[styles.big, bigGear]}>
        <Gear size={112} teeth={12} color={ink} hole={paper} />
      </Animated.View>
      <Animated.View style={[styles.small, smallGear]}>
        <Gear size={74} teeth={8} color={accent} hole={paper} />
      </Animated.View>
      <Animated.View style={[styles.spanner, spanner]}>
        <Svg width={70} height={70} viewBox="0 0 48 48">
          <Rect x={21} y={14} width={6} height={30} rx={3} fill={ink} />
          <Path d="M24 2a10 10 0 0 0-9.6 12.8l5.2-3 4.4 2.5 4.4-2.5 5.2 3A10 10 0 0 0 24 2z" fill={ink} />
          <Circle cx={24} cy={40} r={2} fill={paper} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: 220,
    height: 190,
  },
  disc: {
    position: "absolute",
    left: 20,
    top: 15,
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  big: {
    position: "absolute",
    left: 30,
    top: 62,
  },
  small: {
    position: "absolute",
    left: 128,
    top: 38,
  },
  spanner: {
    position: "absolute",
    left: 128,
    top: 108,
  },
});
