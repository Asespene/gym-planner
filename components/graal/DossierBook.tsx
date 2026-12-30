import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { type CharacterToolId } from "../../src/modules/tools/registry";
import { tokens } from "../../src/theme/tokens";
import { PixelIcon, type PixelIconName } from "./PixelArt";

export type DossierBookmarkId = CharacterToolId | "tools";

export interface DossierBookmarkItem {
  id: DossierBookmarkId;
  label: string;
  sub: string;
  icon: PixelIconName;
  ribbonBg: string;
  ribbonLeft: string;
  ribbonRight: string;
  textColor: string;
  subColor: string;
  iconColor: string;
  height: number;
  /** Number of paper layers overlapping the top of this ribbon (0 = under open page, 3 = back of book). */
  pageDepth?: 0 | 1 | 2 | 3;
  onPress?: () => void;
  disabled?: boolean;
}

const TOOL_BOOKMARK_PRESETS: Record<
  CharacterToolId,
  Omit<DossierBookmarkItem, "onPress" | "disabled" | "pageDepth">
> = {
  plan: {
    id: "plan",
    label: "Plan",
    sub: "Schedule",
    icon: "calendar",
    ribbonBg: tokens.colors.surfaces.meadowBase,
    ribbonLeft: tokens.colors.surfaces.meadowLight,
    ribbonRight: tokens.colors.surfaces.meadowDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.semantic.gralatGreenLight,
    iconColor: tokens.colors.semantic.gralatGreenLight,
    height: 78,
  },
  history: {
    id: "history",
    label: "Log",
    sub: "History",
    icon: "sword",
    ribbonBg: tokens.colors.rarity.blueShade,
    ribbonLeft: tokens.colors.semantic.pondBlue,
    ribbonRight: tokens.colors.rarity.blueDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.semantic.pondBlueLight,
    iconColor: tokens.colors.semantic.pondBlueLight,
    height: 88,
  },
  progress: {
    id: "progress",
    label: "PRs",
    sub: "Records",
    icon: "trophy",
    ribbonBg: tokens.colors.surfaces.oakBase,
    ribbonLeft: tokens.colors.surfaces.oakLight,
    ribbonRight: tokens.colors.surfaces.oakDark,
    textColor: tokens.colors.text.onLight,
    subColor: tokens.colors.text.onLight,
    iconColor: tokens.colors.semantic.gralatGold,
    height: 82,
  },
  achievements: {
    id: "achievements",
    label: "Badges",
    sub: "Skins",
    icon: "shield",
    ribbonBg: tokens.colors.rarity.goldShade,
    ribbonLeft: tokens.colors.semantic.gralatGold,
    ribbonRight: tokens.colors.rarity.goldDeep,
    textColor: tokens.colors.text.onLight,
    subColor: tokens.colors.text.onLight,
    iconColor: tokens.colors.text.onLight,
    height: 86,
  },
  nutrition: {
    id: "nutrition",
    label: "Food",
    sub: "Macros",
    icon: "lantern",
    ribbonBg: tokens.colors.rarity.purpleShade,
    ribbonLeft: tokens.colors.rarity.purple,
    ribbonRight: tokens.colors.rarity.purpleDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.rarity.purpleLight,
    iconColor: tokens.colors.rarity.purpleLight,
    height: 84,
  },
};

const SLOT_PAGE_DEPTHS: readonly (0 | 1 | 2)[] = [0, 2, 1];

export function buildDossierBookmarks({
  toolOrder,
  onSelectTool,
  onOpenMoreTools,
  subOverrides,
}: {
  toolOrder: CharacterToolId[];
  onSelectTool: (toolId: CharacterToolId) => void;
  onOpenMoreTools: () => void;
  subOverrides?: Partial<Record<CharacterToolId, string>>;
}): DossierBookmarkItem[] {
  const topThree = toolOrder.slice(0, 3);

  const dynamicItems: DossierBookmarkItem[] = topThree.map((toolId, idx) => {
    const preset = TOOL_BOOKMARK_PRESETS[toolId];
    return {
      ...preset,
      sub: subOverrides?.[toolId] ?? preset.sub,
      pageDepth: SLOT_PAGE_DEPTHS[idx] ?? 0,
      onPress: () => onSelectTool(toolId),
    };
  });

  return [
    ...dynamicItems,
    {
      id: "tools",
      label: "Tools",
      sub: "More",
      icon: "shield",
      ribbonBg: tokens.colors.rarity.redShade,
      ribbonLeft: tokens.colors.semantic.heartRed,
      ribbonRight: tokens.colors.rarity.redDeep,
      textColor: tokens.colors.text.onDark,
      subColor: tokens.colors.semantic.heartRedLight,
      iconColor: tokens.colors.semantic.heartRedLight,
      height: 84,
      pageDepth: 3,
      onPress: onOpenMoreTools,
    },
  ];
}

export const DEFAULT_DOSSIER_BOOKMARKS: DossierBookmarkItem[] = [
  {
    id: "plan",
    label: "Plan",
    sub: "PPL",
    icon: "calendar",
    ribbonBg: tokens.colors.surfaces.meadowBase,
    ribbonLeft: tokens.colors.surfaces.meadowLight,
    ribbonRight: tokens.colors.surfaces.meadowDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.semantic.gralatGreenLight,
    iconColor: tokens.colors.semantic.gralatGreenLight,
    height: 78,
    pageDepth: 0,
  },
  {
    id: "history",
    label: "Log",
    sub: "6 logs",
    icon: "sword",
    ribbonBg: tokens.colors.rarity.blueShade,
    ribbonLeft: tokens.colors.semantic.pondBlue,
    ribbonRight: tokens.colors.rarity.blueDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.semantic.pondBlueLight,
    iconColor: tokens.colors.semantic.pondBlueLight,
    height: 88,
    pageDepth: 2,
  },
  {
    id: "progress",
    label: "PRs",
    sub: "21",
    icon: "trophy",
    ribbonBg: tokens.colors.surfaces.oakBase,
    ribbonLeft: tokens.colors.surfaces.oakLight,
    ribbonRight: tokens.colors.surfaces.oakDark,
    textColor: tokens.colors.text.onLight,
    subColor: tokens.colors.text.onLight,
    iconColor: tokens.colors.semantic.gralatGold,
    height: 82,
    pageDepth: 1,
  },
  {
    id: "tools",
    label: "Tools",
    sub: "4",
    icon: "shield",
    ribbonBg: tokens.colors.rarity.redShade,
    ribbonLeft: tokens.colors.semantic.heartRed,
    ribbonRight: tokens.colors.rarity.redDeep,
    textColor: tokens.colors.text.onDark,
    subColor: tokens.colors.semantic.heartRedLight,
    iconColor: tokens.colors.semantic.heartRedLight,
    height: 84,
    pageDepth: 3,
  },
];

export interface DossierBookShellProps {
  title: string;
  subtitle?: string;
  rightStamp?: ReactNode;
  onBack: () => void;
  backAccessibilityLabel?: string;
  topLeftVariant?: "back" | "overview";
  activeBookmark?: DossierBookmarkId;
  bookmarks?: DossierBookmarkItem[];
  ruledLineCount?: number;
  children: ReactNode;
  testID?: string;
}

const SPINE_RINGS = [0, 1, 2, 3, 4, 5, 6] as const;

let lastBookmarkOrder: number | null = null;

export function DossierBookShell({
  title,
  subtitle,
  rightStamp,
  onBack,
  backAccessibilityLabel = "Go back",
  topLeftVariant = "back",
  activeBookmark,
  bookmarks = DEFAULT_DOSSIER_BOOKMARKS,
  ruledLineCount = 16,
  children,
  testID,
}: DossierBookShellProps) {
  const reducedMotion = useReducedMotion();
  const [focusedBookmark, setFocusedBookmark] = useState<string | null>(null);
  const [isBackFocused, setIsBackFocused] = useState(false);

  const flipRotateY = useSharedValue(0);
  const flipCreaseOpacity = useSharedValue(0);
  const flipEdgeRimOpacity = useSharedValue(0);

  useEffect(() => {
    const activeIndex = activeBookmark
      ? bookmarks.findIndex((bm) => bm.id === activeBookmark)
      : -1;
    const currentOrder = activeIndex >= 0 ? activeIndex : -1;
    const prevOrder = lastBookmarkOrder;
    lastBookmarkOrder = currentOrder;

    if (reducedMotion || prevOrder === null || prevOrder === currentOrder) {
      flipRotateY.value = 0;
      flipCreaseOpacity.value = 0;
      flipEdgeRimOpacity.value = 0;
      return;
    }

    const isForward = currentOrder > prevOrder;
    const easeOut = Easing.out(Easing.cubic);
    const duration = 240;

    flipRotateY.value = isForward ? -24 : 16;
    flipCreaseOpacity.value = isForward ? 0.38 : 0.26;
    flipEdgeRimOpacity.value = isForward ? 0.8 : 0.5;

    flipRotateY.value = withTiming(0, { duration, easing: easeOut });
    flipCreaseOpacity.value = withTiming(0, { duration, easing: easeOut });
    flipEdgeRimOpacity.value = withTiming(0, { duration, easing: easeOut });
  }, [activeBookmark, bookmarks, flipCreaseOpacity, flipEdgeRimOpacity, flipRotateY, reducedMotion]);

  const pageFlipAnimStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1100 }, { rotateY: `${flipRotateY.value}deg` }],
    transformOrigin: "left center",
  }));

  const flipCreaseStyle = useAnimatedStyle(() => ({
    opacity: flipCreaseOpacity.value,
  }));

  const flipRimStyle = useAnimatedStyle(() => ({
    opacity: flipEdgeRimOpacity.value,
  }));

  const handleBackPress = () => {
    lastBookmarkOrder = null;
    onBack();
  };

  return (
    <SafeAreaView style={styles.bookScreenCover} edges={["top", "bottom"]}>
      {/* Brass corner protectors on all 4 corners of the full-screen book */}
      <View style={[styles.bookBrassCorner, styles.cornerTL]} accessibilityElementsHidden />
      <View style={[styles.bookBrassCorner, styles.cornerTR]} accessibilityElementsHidden />
      <View style={[styles.bookBrassCorner, styles.cornerBL]} accessibilityElementsHidden />
      <View style={[styles.bookBrassCorner, styles.cornerBR]} accessibilityElementsHidden />

      <View style={styles.bookFullRow} testID={testID}>
        {/* Full-Height Left Stitched Leather Spine with Brass Binding Rings */}
        <View style={styles.fullSpine} accessibilityElementsHidden>
          <View style={styles.spineLeatherSheen} />
          <View style={styles.spineStitchLine} />
          {SPINE_RINGS.map((ring) => (
            <View key={ring} style={styles.bindingRingWrap}>
              <View style={styles.bindingHole} />
              <View style={styles.bindingRingMetal}>
                <View style={styles.bindingRingShine} />
              </View>
            </View>
          ))}
        </View>

        {/* Full-Height Open Ruled Parchment Page + Pinned Bottom Ribbon Bookmarks */}
        <View style={styles.bookPageColumn}>
          <View style={styles.pageStageUnderlay}>
            <Animated.View style={[styles.openParchmentPage, pageFlipAnimStyle]}>
            {/* Horizontal notebook ruled lines across full page height */}
            {Array.from({ length: ruledLineCount }).map((_, idx) => (
              <View
                key={idx}
                style={[styles.notebookRuledLine, { top: (idx + 1) * 42 }]}
                accessibilityElementsHidden
              />
            ))}
            {/* Red ink left margin rule & spine cast shadow */}
            <View style={styles.pageMarginLine} accessibilityElementsHidden />
            <View style={styles.spineShadowOnPage} accessibilityElementsHidden />

            {/* Subtle asymmetric aged paper bits, ink specks, edge tear & dog-eared corner */}
            <View style={[styles.paperWearPatch, styles.nonInteractive, { top: 56, right: 12, width: 38, height: 14 }]} accessibilityElementsHidden />
            <View style={[styles.paperWearPatch, styles.nonInteractive, { top: 210, left: 16, width: 28, height: 10 }]} accessibilityElementsHidden />
            <View style={[styles.paperWearPatch, styles.nonInteractive, { bottom: 38, left: 22, width: 46, height: 12 }]} accessibilityElementsHidden />
            <View style={[styles.paperInkSpeck, styles.nonInteractive, { top: 82, right: 26 }]} accessibilityElementsHidden />
            <View style={[styles.paperInkSpeck, styles.nonInteractive, { top: 158, right: 10 }]} accessibilityElementsHidden />
            <View style={[styles.paperInkSpeck, styles.nonInteractive, { bottom: 64, left: 18 }]} accessibilityElementsHidden />
            <View style={[styles.paperInkSpeckSmall, styles.nonInteractive, { top: 124, left: 20 }]} accessibilityElementsHidden />
            <View style={[styles.paperInkSpeckSmall, styles.nonInteractive, { bottom: 92, right: 20 }]} accessibilityElementsHidden />
            <View style={[styles.paperRightTearNotch, styles.nonInteractive]} accessibilityElementsHidden />
            <View style={[styles.paperBottomCornerFold, styles.nonInteractive]} accessibilityElementsHidden>
              <View style={styles.paperCornerFoldInner} />
            </View>

            {/* Fixed Top-of-Page Navigation & Title Header */}
            <View style={styles.pageHeaderWrap}>
              <View style={styles.bookTopNavRow}>
                <Pressable
                  onPress={handleBackPress}
                  onFocus={() => setIsBackFocused(true)}
                  onBlur={() => setIsBackFocused(false)}
                  accessibilityRole="button"
                  accessibilityLabel={backAccessibilityLabel}
                  style={({ pressed }) => [
                    topLeftVariant === "overview"
                      ? styles.overviewBookmarkBtn
                      : styles.bookBackBtn,
                    pressed &&
                      (topLeftVariant === "overview"
                        ? styles.overviewBookmarkPressed
                        : styles.bookBackPressed),
                    pressed && !reducedMotion && styles.bookBackPressedShift,
                    isBackFocused && styles.bookBackFocused,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                >
                  {topLeftVariant === "overview" ? (
                    <>
                      <View
                        style={styles.overviewRibbonTuckShadow}
                        accessibilityElementsHidden
                      />
                      <View style={styles.overviewRibbonIconWell}>
                        <PixelIcon
                          name="person"
                          color={tokens.colors.semantic.gralatGoldLight}
                          pixelSize={1}
                        />
                      </View>
                      <Text
                        style={[
                          styles.overviewBookmarkLabel,
                          tokens.typography.crispPixelText,
                        ]}
                        numberOfLines={1}
                      >
                        Overview
                      </Text>
                      <View
                        style={styles.overviewSwallowtailOuter}
                        accessibilityElementsHidden
                      >
                        <View style={styles.overviewSwallowtailInner} />
                      </View>
                    </>
                  ) : (
                    <View style={styles.backChevronFlip}>
                      <PixelIcon
                        name="chevron"
                        color={tokens.colors.text.onLight}
                        pixelSize={2}
                      />
                    </View>
                  )}
                </Pressable>

                <View style={styles.bookHeaderTitleCol}>
                  <Text
                    style={[styles.bookHeaderTitle, tokens.typography.crispPixelText]}
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text style={styles.bookHeaderSub} numberOfLines={1}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>

                {rightStamp ? (
                  <View style={styles.rightStampSlot}>{rightStamp}</View>
                ) : (
                  <View style={styles.rightStampSpacer} accessibilityElementsHidden />
                )}
              </View>

              <View style={styles.pageDoubleInkRule} accessibilityElementsHidden>
                <View style={styles.inkRuleThick} />
                <View style={styles.inkRuleThin} />
              </View>
            </View>

            {/* Scrollable Page Body */}
            <ScrollView
              style={styles.pageScroll}
              contentContainerStyle={styles.pageScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>

            {/* Dynamic Spine Crease Shadow & Right Curl Rim during page-flip */}
            <Animated.View
              style={[styles.flipCreaseShadow, flipCreaseStyle]}
              accessibilityElementsHidden
            />
            <Animated.View
              style={[styles.flipRightCurlRim, flipRimStyle]}
              accessibilityElementsHidden
            />
          </Animated.View>
          </View>

          {/* Pinned Bottom Stacked Page Edge + 4 Layered Hanging Bookmarks */}
          <View style={styles.pinnedBottomDock}>
            <View style={styles.pageThicknessStack} accessibilityElementsHidden>
              <View style={styles.pageEdgeLayer0} />
              <View style={styles.pageEdgeLayer1} />
              <View style={styles.pageEdgeLayer2} />
              <View style={styles.pageEdgeLayer3} />
            </View>

            <View style={styles.hangingBookmarksRow}>
              {bookmarks.map((bm, idx) => {
                const isSelected = activeBookmark === bm.id;
                const isFocused = focusedBookmark === bm.id;
                const isDisabled = Boolean(bm.disabled);
                const depth = bm.pageDepth ?? ((idx % 4) as 0 | 1 | 2 | 3);
                const effectiveDepth = isSelected ? 0 : depth;
                const overlapPullUp = (3 - effectiveDepth) * 4;
                const baseHeight = Math.min(bm.height, 88);
                const resolvedHeight = (isSelected ? baseHeight + 6 : baseHeight) + overlapPullUp;

                return (
                  <Pressable
                    key={bm.id}
                    disabled={isDisabled}
                    onPress={bm.onPress}
                    onFocus={() => setFocusedBookmark(bm.id)}
                    onBlur={() =>
                      setFocusedBookmark((curr) => (curr === bm.id ? null : curr))
                    }
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: isSelected,
                      disabled: isDisabled,
                    }}
                    accessibilityLabel={`Open ${bm.label}, ${bm.sub}`}
                    style={({ pressed }) => [
                      styles.vBookmarkWrap,
                      {
                        height: resolvedHeight,
                        marginTop: -overlapPullUp,
                        zIndex: 10 - effectiveDepth,
                      },
                      pressed && !reducedMotion && styles.vBookmarkPressedShift,
                      pressed && styles.vBookmarkPressed,
                      isFocused && styles.vBookmarkFocused,
                      isDisabled && styles.vBookmarkDisabled,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                  >
                    <View
                      style={[
                        styles.vBookmarkRibbon,
                        {
                          backgroundColor: bm.ribbonBg,
                          borderLeftColor: isSelected
                            ? tokens.colors.semantic.gralatGold
                            : bm.ribbonLeft,
                          borderRightColor: isSelected
                            ? tokens.colors.semantic.gralatGold
                            : bm.ribbonRight,
                          paddingTop: tokens.spacing.xs + 3 + Math.max(0, 4 - effectiveDepth),
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.ribbonTuckShadow,
                          {
                            height: 4 + effectiveDepth * 2,
                            opacity: 0.4 + effectiveDepth * 0.12,
                          },
                        ]}
                        accessibilityElementsHidden
                      />

                      {isSelected ? (
                        <View style={styles.activeBookmarkBar} accessibilityElementsHidden />
                      ) : null}

                      <View
                        style={[
                          styles.vRibbonIconWell,
                          isSelected && styles.vRibbonIconWellSelected,
                        ]}
                      >
                        <PixelIcon
                          name={bm.icon}
                          color={bm.iconColor}
                          accentColor={tokens.colors.semantic.gralatGold}
                          pixelSize={2}
                        />
                      </View>

                      <Text
                        style={[
                          styles.vRibbonLabel,
                          tokens.typography.crispPixelText,
                          { color: bm.textColor },
                        ]}
                        numberOfLines={1}
                      >
                        {bm.label}
                      </Text>

                      <Text
                        style={[styles.vRibbonSub, { color: bm.subColor }]}
                        numberOfLines={1}
                      >
                        {bm.sub}
                      </Text>

                      <View style={styles.vSwallowtailOuter} accessibilityElementsHidden>
                        <View style={styles.vSwallowtailInner} />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bookScreenCover: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.hardware.trimShadow,
    paddingTop: 6,
    paddingRight: 6,
    paddingBottom: 6,
    paddingLeft: 0,
  },
  bookBrassCorner: {
    position: "absolute",
    width: 14,
    height: 14,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 20,
  },
  cornerTL: { top: 2, left: 2, borderTopWidth: 3, borderLeftWidth: 3 },
  cornerTR: { top: 2, right: 2, borderTopWidth: 3, borderRightWidth: 3 },
  cornerBL: { bottom: 2, left: 2, borderBottomWidth: 3, borderLeftWidth: 3 },
  cornerBR: { bottom: 2, right: 2, borderBottomWidth: 3, borderRightWidth: 3 },
  bookFullRow: {
    flex: 1,
    flexDirection: "row",
  },
  fullSpine: {
    width: 20,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderRightColor: tokens.colors.hardware.pixelInk,
    justifyContent: "space-evenly",
    alignItems: "center",
    paddingVertical: tokens.spacing.xl,
    position: "relative",
    zIndex: 10,
  },
  spineLeatherSheen: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 2,
    width: 2,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  spineStitchLine: {
    position: "absolute",
    top: 12,
    bottom: 12,
    right: 4,
    width: 1,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.65,
  },
  bindingRingWrap: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: -11,
  },
  bindingHole: {
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  bindingRingMetal: {
    width: 16,
    height: 6,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    overflow: "hidden",
  },
  bindingRingShine: {
    height: 2,
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
  },
  bookPageColumn: {
    flex: 1,
    justifyContent: "space-between",
  },
  pageStageUnderlay: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    overflow: "hidden",
  },
  openParchmentPage: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderLeftWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    overflow: "hidden",
  },
  flipCreaseShadow: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 36,
    backgroundColor: tokens.colors.hardware.pixelInk,
    pointerEvents: "none",
    zIndex: 12,
  },
  flipRightCurlRim: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 5,
    backgroundColor: tokens.colors.hardware.trimHighlight,
    borderLeftWidth: 2,
    borderLeftColor: tokens.colors.surfaces.oakDark,
    pointerEvents: "none",
    zIndex: 12,
  },
  pageHeaderWrap: {
    paddingLeft: tokens.spacing.md + 4,
    paddingRight: tokens.spacing.md,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xs,
    gap: tokens.spacing.sm,
    zIndex: 2,
  },
  pageScroll: {
    flex: 1,
  },
  pageScrollContent: {
    flexGrow: 1,
    paddingLeft: tokens.spacing.md + 4,
    paddingRight: tokens.spacing.md,
    paddingTop: tokens.spacing.xs + 2,
    paddingBottom: tokens.spacing.md,
    gap: tokens.spacing.sm + 4,
  },
  pinnedBottomDock: {
    paddingBottom: 4,
  },
  notebookRuledLine: {
    position: "absolute",
    left: 6,
    right: 6,
    height: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.45,
  },
  pageMarginLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 12,
    width: 1,
    backgroundColor: tokens.colors.semantic.heartRed,
    opacity: 0.25,
  },
  spineShadowOnPage: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 6,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.7,
  },
  paperWearPatch: {
    position: "absolute",
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.3,
  },
  nonInteractive: {
    pointerEvents: "none",
  },
  paperInkSpeck: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.45,
  },
  paperInkSpeckSmall: {
    position: "absolute",
    width: 2,
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.28,
  },
  paperRightTearNotch: {
    position: "absolute",
    top: 172,
    right: -2,
    width: 6,
    height: 12,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 5,
  },
  paperBottomCornerFold: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 5,
  },
  paperCornerFoldInner: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 7,
    height: 7,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  bookTopNavRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  bookBackBtn: {
    width: 48,
    height: 48,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  bookBackPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  overviewBookmarkBtn: {
    position: "relative",
    minWidth: 68,
    minHeight: 56,
    marginTop: -tokens.spacing.md,
    paddingHorizontal: 6,
    paddingTop: 7,
    paddingBottom: 14,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopWidth: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderColor: tokens.colors.hardware.pixelInk,
    borderLeftColor: tokens.colors.surfaces.oakLight,
    borderRightColor: tokens.colors.surfaces.oakDark,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    ...tokens.elevation.raised1,
  },
  overviewBookmarkPressed: {
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  overviewRibbonTuckShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.45,
  },
  overviewRibbonIconWell: {
    width: 22,
    height: 22,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  overviewBookmarkLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 8,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  overviewSwallowtailOuter: {
    position: "absolute",
    bottom: -2,
    left: "50%",
    marginLeft: -8,
    width: 16,
    height: 8,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  overviewSwallowtailInner: {
    width: 8,
    height: 3,
    marginTop: -3,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  bookBackPressedShift: {
    transform: [{ translateY: 2 }],
  },
  bookBackFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  backChevronFlip: {
    transform: [{ scaleX: -1 }],
  },
  bookHeaderTitleCol: {
    flex: 1,
    alignItems: "center",
  },
  bookHeaderTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  bookHeaderSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  rightStampSlot: {
    alignItems: "flex-end",
  },
  rightStampSpacer: {
    width: 48,
  },
  pageDoubleInkRule: {
    gap: 2,
    marginTop: -4,
  },
  inkRuleThick: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  inkRuleThin: {
    height: 1,
    backgroundColor: tokens.colors.hardware.trimOak,
  },
  pageThicknessStack: {
    backgroundColor: tokens.colors.hardware.pixelInk,
    borderLeftWidth: 0,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingTop: 1,
    gap: 1,
    zIndex: 2,
  },
  pageEdgeLayer0: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    marginRight: 1,
  },
  pageEdgeLayer1: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    marginRight: 3,
  },
  pageEdgeLayer2: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    marginRight: 5,
  },
  pageEdgeLayer3: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
    marginRight: 7,
  },
  hangingBookmarksRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.xs,
    marginTop: 0,
    zIndex: 6,
  },
  vBookmarkWrap: {
    flex: 1,
    minHeight: 48,
  },
  vBookmarkPressed: {
    opacity: 0.92,
  },
  vBookmarkPressedShift: {
    transform: [{ translateY: 4 }],
  },
  vBookmarkFocused: {
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  vBookmarkDisabled: {
    opacity: 0.5,
  },
  vBookmarkRibbon: {
    flex: 1,
    position: "relative",
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    paddingTop: tokens.spacing.sm,
    paddingBottom: 16,
    gap: 3,
    ...tokens.elevation.raised1,
  },
  ribbonTuckShadow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.45,
  },
  activeBookmarkBar: {
    position: "absolute",
    top: 4,
    left: 6,
    right: 6,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  vRibbonIconWell: {
    width: 26,
    height: 26,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  vRibbonIconWellSelected: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  vRibbonLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
  },
  vRibbonSub: {
    paddingHorizontal: 3,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "500",
  },
  vSwallowtailOuter: {
    position: "absolute",
    bottom: -2,
    left: "50%",
    marginLeft: -10,
    width: 20,
    height: 10,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  vSwallowtailInner: {
    width: 10,
    height: 4,
    marginTop: -4,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
});
