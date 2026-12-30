import { type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { tokens } from "../src/theme/tokens";
import { OakButton } from "./graal/GraalControls";

interface BottomSheetProps {
  isPresented: boolean;
  onDismiss: () => void;
  title?: string;
  children: ReactNode;
}

export default function BottomSheetComponent({
  isPresented,
  onDismiss,
  title,
  children,
}: BottomSheetProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Modal
      visible={isPresented}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onDismiss}
          accessibilityLabel="Close sheet"
        />
        <View style={styles.sheet}>
          <View style={styles.topTrim} accessibilityElementsHidden />

          {title ? (
            <View style={styles.header}>
              <Text style={[styles.title, tokens.typography.crispPixelText]}>
                {title}
              </Text>
            </View>
          ) : null}

          <View style={styles.content}>{children}</View>

          <View style={styles.footer}>
            <OakButton
              label="Cancel"
              variant="secondary"
              onPress={onDismiss}
              style={styles.cancelButton}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: tokens.colors.surfaces.modalScrim,
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    position: "relative",
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xl,
    borderRadius: tokens.radii.pixel,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    gap: tokens.spacing.md,
    overflow: "hidden",
    ...tokens.elevation.raised2,
  },
  topTrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  header: {
    alignItems: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  title: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    textAlign: "center",
    ...tokens.typography.textShadows.onDark,
  },
  content: {
    gap: tokens.spacing.sm,
  },
  footer: {
    marginTop: tokens.spacing.xs,
  },
  cancelButton: {
    width: "100%",
  },
});
