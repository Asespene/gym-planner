import { type ReactNode, useState } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";

import { tokens } from "../../src/theme/celticTokens";

interface RaisedButtonProps extends Omit<PressableProps, "style" | "children"> {
  label: string;
  subtitle?: string;
  leftIcon?: ReactNode;
  variant?: "primary" | "destructive" | "secondary";
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tactile Celtic Heroes beveled plaque button:
 * - primary: raised parchment-bronze bevel (like "Gold" / "Potions + Scrolls")
 * - secondary: recessed dark metallic plaque (like "Items + Upgrades")
 * - selected: recessed dark well lit from within with gold rim & gold-focus text
 */
export function RaisedButton({
  label,
  subtitle,
  leftIcon,
  variant = "primary",
  selected = false,
  disabled = false,
  style,
  ...rest
}: RaisedButtonProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Pressable
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={({ pressed }) => [
        styles.buttonBase,
        variant === "destructive"
          ? styles.buttonDestructive
          : variant === "secondary"
            ? [styles.buttonSecondary, tokens.gradients.darkWell]
            : [styles.buttonPrimary, tokens.gradients.parchmentPlaque],
        !pressed && !selected && !disabled && tokens.elevation.raised1,
        selected && styles.buttonSelected,
        pressed && !disabled && [styles.buttonPressed, variant === "primary" && tokens.gradients.parchmentPlaquePressed],
        disabled && styles.buttonDisabled,
        isFocused && styles.buttonFocused,
        style,
      ]}
      {...rest}
    >
      {({ pressed }) => (
        <>
          {variant === "primary" && !pressed && !selected && !disabled ? (
            <View style={styles.primaryTopSpecular} />
          ) : null}
          {leftIcon ? <View style={styles.iconWrap}>{leftIcon}</View> : null}
          <View style={styles.copyWrap}>
            <Text
              style={[
                styles.labelBase,
                variant === "primary" && !selected && styles.labelOnParchment,
                (variant === "destructive" || variant === "secondary") &&
                  !selected &&
                  styles.labelOnDark,
                selected && styles.labelSelected,
                disabled &&
                  (variant === "primary"
                    ? styles.labelDisabledOnParchment
                    : styles.labelDisabledOnDark),
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
            {subtitle ? (
              <Text
                style={[
                  styles.subtitleBase,
                  variant === "primary" && !selected
                    ? styles.subtitleOnParchment
                    : styles.subtitleOnDark,
                ]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </>
      )}
    </Pressable>
  );
}

interface SquareBevelButtonProps extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode;
  size?: number;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Iconic Celtic Heroes top-rail beveled square icon button
 * (matches Back, Chat, Party, Help buttons in Inventory & Item Shop).
 */
export function SquareBevelButton({
  children,
  size = 48,
  selected = false,
  disabled = false,
  style,
  ...rest
}: SquareBevelButtonProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Pressable
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={({ pressed }) => [
        styles.squareOuter,
        tokens.gradients.stoneBar,
        {
          width: size,
          height: size,
          borderRadius: tokens.radii.md,
        },
        selected && styles.squareSelected,
        pressed && !disabled && styles.squarePressed,
        disabled && styles.ringDisabled,
        isFocused && styles.ringFocused,
        style,
      ]}
      {...rest}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.squareInner,
            pressed || selected ? tokens.elevation.inset2 : tokens.elevation.inset1,
          ]}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}

interface CircularRingButtonProps extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode;
  size?: number;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function CircularRingButton({
  children,
  size = 48,
  selected = false,
  disabled = false,
  style,
  ...rest
}: CircularRingButtonProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Pressable
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={({ pressed }) => [
        styles.ringOuter,
        {
          width: size,
          height: size,
          borderRadius: tokens.radii.round,
        },
        selected && styles.ringSelected,
        pressed && !disabled && styles.ringPressed,
        disabled && styles.ringDisabled,
        isFocused && styles.ringFocused,
        style,
      ]}
      {...rest}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.ringInner,
            { borderRadius: tokens.radii.round },
            pressed || selected ? tokens.elevation.inset2 : tokens.elevation.inset1,
          ]}
        >
          {children}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    position: "relative",
    minHeight: tokens.spacing.tapTargetMin,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radii.md,
    borderWidth: tokens.borders.frameStandardWidth,
    overflow: "hidden",
  },
  primaryTopSpecular: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: tokens.colors.metals.goldHighlight,
    opacity: 0.7,
  },
  buttonPrimary: {
    backgroundColor: tokens.colors.surfaces.parchmentLight,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
  },
  buttonSecondary: {
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderTopColor: tokens.colors.metals.bronzeMid,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bevelShadow,
  },
  buttonDestructive: {
    backgroundColor: tokens.colors.semantic.crimson,
    borderTopColor: tokens.colors.semantic.crimsonLight,
    borderLeftColor: tokens.colors.semantic.crimsonLight,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
  },
  buttonSelected: {
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderColor: tokens.colors.metals.gold,
    ...tokens.elevation.inset2,
  },
  buttonPressed: {
    transform: [{ translateY: 2 }],
    backgroundColor: tokens.colors.surfaces.parchmentDark,
    ...tokens.elevation.inset1,
  },
  buttonDisabled: {
    opacity: 0.55,
    borderColor: tokens.colors.metals.bronzeDark,
  },
  buttonFocused: {
    borderColor: tokens.colors.semantic.goldFocus,
    boxShadow: `0px 0px 0px 2px ${tokens.colors.semantic.goldFocus40}`,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  copyWrap: {
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 1,
  },
  labelBase: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
  },
  labelOnParchment: {
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  labelOnDark: {
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  labelSelected: {
    color: tokens.colors.semantic.goldFocus,
    ...tokens.typography.textShadows.onDark,
  },
  labelDisabledOnParchment: {
    color: tokens.colors.text.mutedOnParchment,
  },
  labelDisabledOnDark: {
    color: tokens.colors.text.mutedOnDark,
  },
  subtitleBase: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
  },
  subtitleOnParchment: {
    color: tokens.colors.text.mutedOnParchment,
  },
  subtitleOnDark: {
    color: tokens.colors.text.mutedOnDark,
  },
  squareOuter: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.gold,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    backgroundColor: tokens.colors.surfaces.wellRaised,
    padding: 2,
    ...tokens.elevation.raised1,
  },
  squareSelected: {
    borderColor: tokens.colors.semantic.goldFocus,
    backgroundColor: tokens.colors.surfaces.wellDeep,
  },
  squarePressed: {
    borderColor: tokens.colors.metals.bronzeMid,
    transform: [{ translateY: 1 }],
  },
  squareInner: {
    flex: 1,
    borderRadius: tokens.radii.sm,
    backgroundColor: tokens.colors.surfaces.wellBase,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  ringOuter: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bronzeDark,
    borderRightColor: tokens.colors.metals.bronzeDark,
    backgroundColor: tokens.colors.surfaces.wellBase,
    padding: 2,
    ...tokens.elevation.raised1,
  },
  ringSelected: {
    borderColor: tokens.colors.semantic.goldFocus,
  },
  ringPressed: {
    borderColor: tokens.colors.metals.bronzeMid,
    transform: [{ translateY: 1 }],
  },
  ringDisabled: {
    opacity: 0.5,
    borderColor: tokens.colors.metals.bronzeDark,
  },
  ringFocused: {
    boxShadow: `0px 0px 0px 2px ${tokens.colors.semantic.goldFocus40}`,
  },
  ringInner: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.wellBase,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
