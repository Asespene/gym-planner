import { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
} from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const PORTRAIT_RING_ROWS: readonly string[] = [
  "...............KKKKKK...............",
  "...........KKKKKKKKKKKKKK...........",
  ".........KKKLLLLLLLLLLLGKKK.........",
  "........KKLLLLLLLLLLLLGGGGKK........",
  "......KKKLLLLKKKKKKKKKKGGGGKKK......",
  ".....KKLLLLKKKDDDDDDDDKKKGGGGKK.....",
  "....KKLLLLKKDDDDDDDDDDDDKKGGGBKK....",
  "....KLLLKKDDDDDDDDDDDDDDDDKKBBBK....",
  "...KKLLKKDDDDDDDDDDDDDDDDDDKKBBKK...",
  "..KKLLLKDDDDDDDDDDDDDDDDDDDDKBBBKK..",
  "..KLLLKDDDDDDDDDDDDDDDDDDDDDDKBBBK..",
  ".KKLLKKDDDDDDDDDDDDDDDDDDDDDDKKBBKK.",
  ".KLLLKDDDDDDDDDDDDDDDDDDDDDDDDKBBSK.",
  ".KLLKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  ".KLGKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KGGGKDDDDDDDDDDDDDDDDDDDDDDDDKSSSK.",
  ".KKGGKKDDDDDDDDDDDDDDDDDDDDDDKKSSKK.",
  "..KGGGKDDDDDDDDDDDDDDDDDDDDDDKSSSK..",
  "..KKGGGKDDDDDDDDDDDDDDDDDDDDKSSSKK..",
  "...KKGGKKDDDDDDDDDDDDDDDDDDKKSSKK...",
  "....KGGBKKDDDDDDDDDDDDDDDDKKSSSK....",
  "....KKBBBBKKDDDDDDDDDDDDKKSSSSKK....",
  ".....KKBBBBKKKDDDDDDDDKKKSSSSKK.....",
  "......KKKBBBBKKKKKKKKKKSSSSKKK......",
  "........KKBBBSSSSGGSSSSSSSKK........",
  ".........KKKSSSSSGGSSSSSKKK.........",
  "...........KKKKKKKKKKKKKK...........",
  "...............KKKKKK...............",
];

const PORTRAIT_RING_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  L: tokens.colors.semantic.gralatGoldLight,
  G: tokens.colors.semantic.gralatGold,
  B: tokens.colors.surfaces.oakBase,
  S: tokens.colors.surfaces.oakDark,
  D: tokens.colors.surfaces.meadowDeep,
};

export default function ProfilePreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [unit, setUnit] = useState<"lb" | "kg">("lb");
  const [focusedId, setFocusedId] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.meadowScreen} edges={["top", "bottom"]}>
      {/* Subtle Meadow World Pixel Tufts */}
      <View style={[styles.meadowTuft, { top: 64, left: 18 }]} accessibilityElementsHidden />
      <View style={[styles.meadowTuft, { top: 140, right: 24 }]} accessibilityElementsHidden />
      <View style={[styles.meadowTuft, { bottom: 130, left: 28 }]} accessibilityElementsHidden />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="preview-ready"
      >
        {/* Top Screen Header */}
        <View style={styles.topHeaderRow}>
          <Text style={[styles.screenTitle, tokens.typography.crispPixelText]}>
            Profile
          </Text>
          <View style={styles.memberBadge}>
            <PixelGralat color="green" pixelSize={1} />
            <Text style={[styles.memberBadgeText, tokens.typography.crispPixelText]}>
              Guild Pass
            </Text>
          </View>
        </View>

        {/* Brass-Riveted Guild Member Identity Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopTrim} accessibilityElementsHidden />
          <View style={[styles.rivet, styles.rivetTL]} accessibilityElementsHidden />
          <View style={[styles.rivet, styles.rivetTR]} accessibilityElementsHidden />
          <View style={[styles.rivet, styles.rivetBL]} accessibilityElementsHidden />
          <View style={[styles.rivet, styles.rivetBR]} accessibilityElementsHidden />

          <View style={styles.avatarBlock}>
            <Pressable
              onPress={() => {}}
              onFocus={() => setFocusedId("avatar")}
              onBlur={() => setFocusedId(null)}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
              style={({ pressed }) => [
                styles.portraitButton,
                pressed && !reducedMotion && styles.pressedScale,
                focusedId === "avatar" && styles.focusedOutline,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              <PixelSprite
                rows={PORTRAIT_RING_ROWS}
                palette={PORTRAIT_RING_PALETTE}
                pixelSize={2}
              />
              <View style={styles.portraitInitialsWrap}>
                <Text style={[styles.portraitInitials, tokens.typography.crispPixelText]}>
                  AN
                </Text>
              </View>
              <View style={styles.editCornerBadge}>
                <PixelIcon
                  name="plus"
                  color={tokens.colors.text.onLight}
                  pixelSize={1}
                />
              </View>
            </Pressable>

            <Text style={[styles.memberName, tokens.typography.crispPixelText]}>
              Angelo
            </Text>
            <Text style={styles.memberHandle}>@xixak</Text>
          </View>

          {/* 3-Column Lifetime Account Stats Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statCell}>
              <View style={styles.statTopRow}>
                <PixelIcon
                  name="person"
                  color={tokens.colors.semantic.gralatGoldLight}
                  pixelSize={1}
                />
                <Text style={[styles.statNum, tokens.typography.crispPixelText]}>
                  1
                </Text>
              </View>
              <Text style={styles.statLabel}>Characters</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCell}>
              <View style={styles.statTopRow}>
                <PixelIcon name="fist" pixelSize={1} />
                <Text style={[styles.statNum, tokens.typography.crispPixelText]}>
                  6
                </Text>
              </View>
              <Text style={styles.statLabel}>Workouts</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCell}>
              <View style={styles.statTopRow}>
                <PixelIcon name="bomb" pixelSize={1} />
                <Text style={[styles.statNum, tokens.typography.crispPixelText]}>
                  110
                </Text>
              </View>
              <Text style={styles.statLabel}>Sets Done</Text>
            </View>
          </View>
        </View>

        {/* Account & Preferences Parchment Panel */}
        <View style={styles.sectionWrap}>
          <Text style={[styles.sectionHeading, tokens.typography.crispPixelText]}>
            Account & Preferences
          </Text>

          <View style={styles.parchmentCard}>
            <View style={styles.prefRow}>
              <View style={styles.prefIconWell}>
                <PixelIcon name="lantern" pixelSize={1} />
              </View>
              <View style={styles.prefCopy}>
                <Text style={styles.prefLabel}>Email</Text>
                <Text style={styles.prefValue} numberOfLines={1}>
                  test@gmail.com
                </Text>
              </View>
            </View>

            <View style={styles.prefDivider} />

            <View style={styles.prefRow}>
              <View style={styles.prefIconWell}>
                <PixelIcon name="fist" pixelSize={1} />
              </View>
              <View style={styles.prefCopy}>
                <Text style={styles.prefLabel}>Weight unit</Text>
                <Text style={styles.prefValue}>
                  {unit === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}
                </Text>
              </View>

              {/* Crisp Pixel Segmented Unit Toggle */}
              <View style={styles.unitToggleTrack}>
                {(["lb", "kg"] as const).map((opt) => {
                  const isActive = unit === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setUnit(opt)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={`Use ${opt}`}
                      style={({ pressed }) => [
                        styles.unitOptionBtn,
                        isActive && styles.unitOptionBtnActive,
                        pressed && !isActive && styles.unitOptionPressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitOptionText,
                          tokens.typography.crispPixelText,
                          isActive && styles.unitOptionTextActive,
                        ]}
                      >
                        {opt.toUpperCase()}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* Destructive Sign Out Wood Plaque */}
        <Pressable
          onPress={() => {}}
          onFocus={() => setFocusedId("signout")}
          onBlur={() => setFocusedId(null)}
          accessibilityRole="button"
          accessibilityLabel="Sign out of this device"
          style={({ pressed }) => [
            styles.signOutPlaque,
            pressed && styles.signOutPlaquePressed,
            pressed && !reducedMotion && styles.signOutPressedShift,
            focusedId === "signout" && styles.focusedOutline,
            Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
          ]}
        >
          <View style={styles.signOutIconWell}>
            <PixelIcon name="cross" pixelSize={2} />
          </View>
          <View style={styles.prefCopy}>
            <Text style={[styles.signOutTitle, tokens.typography.crispPixelText]}>
              Sign out
            </Text>
            <Text style={styles.signOutSub}>Sign out of this device</Text>
          </View>
          <PixelIcon
            name="chevron"
            color={tokens.colors.semantic.heartRedLight}
            pixelSize={2}
          />
        </Pressable>
      </ScrollView>

      {/* Bottom Graal Tab Bar Preview Anchor */}
      <View style={styles.tabBarPreview}>
        <View style={styles.tabSlot}>
          <PixelIcon
            name="shield"
            color={tokens.colors.text.mutedOnDark}
            pixelSize={2}
          />
          <Text style={[styles.tabLabelMuted, tokens.typography.crispPixelText]}>
            HOME
          </Text>
        </View>
        <View style={[styles.tabSlot, styles.tabSlotActive]}>
          <PixelIcon
            name="person"
            color={tokens.colors.semantic.gralatGold}
            pixelSize={2}
          />
          <Text style={[styles.tabLabelActive, tokens.typography.crispPixelText]}>
            PROFILE
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  meadowScreen: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  meadowTuft: {
    position: "absolute",
    width: 10,
    height: 4,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    opacity: 0.55,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: tokens.spacing.md,
    gap: tokens.spacing.md,
    paddingBottom: tokens.spacing.lg,
  },
  topHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  screenTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    lineHeight: tokens.typography.roles.display.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  memberBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  memberBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },

  /* Hero Guild Member Card */
  heroCard: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    gap: tokens.spacing.md,
    overflow: "hidden",
    ...tokens.elevation.raised1,
  },
  heroTopTrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  rivet: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  rivetTL: { top: 8, left: 6 },
  rivetTR: { top: 8, right: 6 },
  rivetBL: { bottom: 6, left: 6 },
  rivetBR: { bottom: 6, right: 6 },
  avatarBlock: {
    alignItems: "center",
    gap: 4,
  },
  portraitButton: {
    width: 76,
    height: 76,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  pressedScale: {
    transform: [{ scale: 0.96 }],
  },
  focusedOutline: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  portraitInitialsWrap: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  portraitInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    lineHeight: tokens.typography.roles.display.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  editCornerBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    backgroundColor: tokens.colors.semantic.gralatGold,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  memberName: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  memberHandle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  statsStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: tokens.spacing.sm,
    gap: 2,
  },
  statTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    width: 2,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  statNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  statLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },

  /* Account & Preferences Parchment Panel */
  sectionWrap: {
    gap: tokens.spacing.xs + 2,
  },
  sectionHeading: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  parchmentCard: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    ...tokens.elevation.raised1,
  },
  prefRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
    padding: tokens.spacing.md,
  },
  prefDivider: {
    height: 2,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    marginHorizontal: tokens.spacing.md,
  },
  prefIconWell: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  prefCopy: {
    flex: 1,
    gap: 1,
  },
  prefLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  prefValue: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  unitToggleTrack: {
    flexDirection: "row",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 2,
    gap: 2,
  },
  unitOptionBtn: {
    minWidth: 44,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  unitOptionBtnActive: {
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  unitOptionPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  unitOptionText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  unitOptionTextActive: {
    color: tokens.colors.text.onDark,
  },

  /* Sign Out Plaque */
  signOutPlaque: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
    backgroundColor: tokens.colors.rarity.redDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.heartRed,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
    ...tokens.elevation.raised1,
  },
  signOutPlaquePressed: {
    backgroundColor: tokens.colors.rarity.redShade,
  },
  signOutPressedShift: {
    transform: [{ translateY: 2 }],
  },
  signOutIconWell: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  signOutSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.semantic.heartRedLight,
  },

  /* Bottom Tab Bar Preview */
  tabBarPreview: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.xs + 2,
  },
  tabSlot: {
    flex: 1,
    minHeight: 52,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabSlotActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  tabLabelMuted: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  tabLabelActive: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
});
