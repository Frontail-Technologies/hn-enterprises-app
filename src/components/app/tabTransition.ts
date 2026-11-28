import { Dimensions, Easing, type Animated } from "react-native";

/**
 * Tab switch: the new screen glides in from the side of the tab you picked
 * (a quarter width) and fades up over the old one, which stays fully visible
 * underneath until it is covered. A full-width slide showed empty space while
 * the incoming screen (lists, pager) was still drawing; this never does.
 */
export function slideTabScene({ current }: { current: { progress: Animated.AnimatedInterpolation<number> } }) {
  const shift = Dimensions.get("window").width * 0.25;
  return {
    sceneStyle: {
      opacity: current.progress.interpolate({ inputRange: [-1, -0.4, 0, 0.4, 1], outputRange: [0, 1, 1, 1, 0] }),
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-shift, 0, shift] }) }],
    },
  };
}

export const slideTabSpec = {
  animation: "timing" as const,
  config: { duration: 260, easing: Easing.bezier(0.2, 0, 0, 1) },
};
