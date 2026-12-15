import { type ReactNode } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

interface TactilePressableProps extends Omit<PressableProps, "style" | "children"> {
  style?: StyleProp<ViewStyle>;
  pressedScale?: number;
  children: ReactNode;
}

export function TactilePressable({
  style,
  pressedScale = 0.975,
  disabled,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: TactilePressableProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const reduceMotion = useReducedMotion();

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <AnimatedPressable
      disabled={disabled}
      style={[style, animatedStyle]}
      onPressIn={(event) => {
        if (!disabled) {
          if (!reduceMotion) {
            scale.value = withTiming(pressedScale, { duration: 120, easing: EASE_OUT });
          }
          opacity.value = withTiming(0.92, { duration: 120, easing: EASE_OUT });
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduceMotion) {
          scale.value = withTiming(1, { duration: 160, easing: EASE_OUT });
        }
        opacity.value = withTiming(1, { duration: 160, easing: EASE_OUT });
        onPressOut?.(event);
      }}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
