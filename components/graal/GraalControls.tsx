import { type ReactNode, useState } from "react";
import {
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { tokens } from "../../src/theme/tokens";

interface OakButtonProps extends Omit<PressableProps, "style" | "children"> {
  label: string;
  leftIcon?: ReactNode;
  variant?: "primary" | "secondary" | "destructive";
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * 16-bit Stepped Pixel Button (0px radius, 3px flat highlight/shade bevel bands,
 * hard pixel drop shadow that slams down 3px on press).
 */
export function OakButton({
  label,
  leftIcon,
  variant = "primary",
  selected = false,
  disabled = false,
  style,
  ...rest
}: OakButtonProps) {
  const reducedMotion = useReducedMotion();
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
            ? styles.buttonSecondary
            : styles.buttonPrimary,
        !pressed && !selected && !disabled && tokens.elevation.raised1,
        selected && styles.buttonSelected,
        pressed &&
          !disabled && [
            styles.buttonPressed,
            !reducedMotion && styles.buttonPressedShift,
            variant === "destructive"
              ? styles.buttonPressedDestructive
              : variant === "secondary"
                ? styles.buttonPressedSecondary
                : styles.buttonPressedPrimary,
          ],
        disabled && styles.buttonDisabled,
        isFocused && styles.buttonFocused,
        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
        style,
      ]}
      {...rest}
    >
      {({ pressed }) => (
        <>
          {!pressed && !selected && !disabled ? (
            <>
              <View
                style={[
                  styles.bevelTop,
                  variant === "destructive"
                    ? styles.bevelTopRed
                    : variant === "secondary"
                      ? styles.bevelTopDark
                      : styles.bevelTopOak,
                ]}
              />
              <View
                style={[
                  styles.bevelBottom,
                  variant === "destructive"
                    ? styles.bevelBottomRed
                    : variant === "secondary"
                      ? styles.bevelBottomDark
                      : styles.bevelBottomOak,
                ]}
              />
            </>
          ) : null}
          {leftIcon ? <View style={styles.iconWrap}>{leftIcon}</View> : null}
          <Text
            style={[
              styles.labelBase,
              tokens.typography.crispPixelText,
              variant === "primary" && !selected && styles.labelOnLight,
              (variant === "secondary" || variant === "destructive") &&
                !selected &&
                styles.labelOnDark,
              selected && styles.labelSelected,
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

interface HudActionButtonProps extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode;
  size?: number;
  tone?: "green" | "red" | "dark" | "blue";
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * 16-bit Graal Mobile HUD Action Square:
 * 0px radius stepped pixel square with 2px pixel-ink outer outline,
 * flat top/bottom bevel, and crisp inner pixel rim.
 */
export function HudActionButton({
  children,
  size = 48,
  tone = "green",
  selected = false,
  disabled = false,
  style,
  ...rest
}: HudActionButtonProps) {
  const reducedMotion = useReducedMotion();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Pressable
      disabled={disabled}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      style={({ pressed }) => [
        styles.hudBtnOuter,
        tone === "red"
          ? styles.hudToneRed
          : tone === "dark"
            ? styles.hudToneDark
            : tone === "blue"
              ? styles.hudToneBlue
              : styles.hudToneGreen,
        {
          width: size,
          height: size,
        },
        !pressed && !selected && !disabled && tokens.elevation.raised1,
        selected && styles.hudBtnSelected,
        pressed && !disabled && styles.hudBtnPressed,
        pressed && !disabled && !reducedMotion && styles.buttonPressedShift,
        disabled && styles.buttonDisabled,
        isFocused && styles.buttonFocused,
        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
        style,
      ]}
      {...rest}
    >
      <View
        style={[
          styles.hudBtnInner,
          tone === "dark" && styles.hudBtnInnerGold,
          selected && styles.hudBtnInnerSelected,
        ]}
      >
        {children}
      </View>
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
    borderRadius: tokens.radii.pixel,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    overflow: "hidden",
  },
  bevelTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  bevelBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  bevelTopOak: { backgroundColor: tokens.colors.surfaces.oakLight },
  bevelBottomOak: { backgroundColor: tokens.colors.surfaces.oakDark },
  bevelTopDark: { backgroundColor: tokens.colors.hardware.trimOak },
  bevelBottomDark: { backgroundColor: tokens.colors.surfaces.hudDeep },
  bevelTopRed: { backgroundColor: tokens.colors.semantic.heartRedLight },
  bevelBottomRed: { backgroundColor: tokens.colors.rarity.redShade },

  buttonPrimary: {
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  buttonSecondary: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  buttonDestructive: {
    backgroundColor: tokens.colors.semantic.heartRed,
  },
  buttonSelected: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
    ...tokens.elevation.inset2,
  },
  buttonPressed: {
    ...tokens.elevation.inset1,
  },
  buttonPressedShift: {
    transform: [{ translateY: 3 }],
  },
  buttonPressedPrimary: {
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  buttonPressedSecondary: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  buttonPressedDestructive: {
    backgroundColor: tokens.colors.rarity.redShade,
  },
  buttonDisabled: {
    opacity: tokens.disabledOpacity,
    borderColor: tokens.colors.hardware.trimOak,
  },
  buttonFocused: {
    boxShadow: `0px 0px 0px 2px ${tokens.colors.semantic.gralatGold}`,
  },
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  labelBase: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    flexShrink: 1,
  },
  labelOnLight: {
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  labelOnDark: {
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  labelSelected: {
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  hudBtnOuter: {
    borderRadius: tokens.radii.pixel,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 2,
    overflow: "hidden",
  },
  hudToneGreen: {
    backgroundColor: tokens.colors.surfaces.hudGlassGreen,
  },
  hudToneRed: {
    backgroundColor: tokens.colors.semantic.heartRed,
    borderTopColor: tokens.colors.hardware.pixelInk,
  },
  hudToneDark: {
    backgroundColor: tokens.colors.surfaces.hudBase,
  },
  hudToneBlue: {
    backgroundColor: tokens.colors.semantic.pondBlue,
  },
  hudBtnSelected: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
    ...tokens.elevation.inset2,
  },
  hudBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    ...tokens.elevation.inset2,
  },
  hudBtnInner: {
    flex: 1,
    borderRadius: tokens.radii.pixel,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.hudRim,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  hudBtnInnerGold: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  hudBtnInnerSelected: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
});
