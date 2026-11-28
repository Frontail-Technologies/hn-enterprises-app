import { Dimensions, Easing, type Animated } from "react-native";

/**
 * Tab switch: the new screen slides in from the side of the tab you moved to
 * while the old one slides out (same feel as the other company apps).
 */
export function slideTabScene({ current }: { current: { progress: Animated.AnimatedInterpolation<number> } }) {
  const width = Dimensions.get("window").width;
  return {
    sceneStyle: {
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-width, 0, width] }) }],
    },
  };
}

export const slideTabSpec = {
  animation: "timing" as const,
  config: { duration: 280, easing: Easing.bezier(0.2, 0, 0, 1) },
};
