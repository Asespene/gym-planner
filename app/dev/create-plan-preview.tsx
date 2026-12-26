import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { OakButton } from "../../components/graal/GraalControls";
import { PixelGralat, PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const STEP_META = [
  {
    step: 1,
    short: "Name",
    icon: "person" as const,
    title: "Name your character",
    subtitle: "Choose a name for this training profile.",
    label: "Character Name",
    placeholder: "e.g. Saitama",
  },
  {
    step: 2,
    short: "Goal",
    icon: "trophy" as const,
    title: "Set your goal",
    subtitle: "What are you training toward?",
    label: "Training Goal",
    placeholder: "e.g. Lean strength, Hypertrophy",
  },
  {
    step: 3,
    short: "Days",
    icon: "calendar" as const,
    title: "Training days",
    subtitle: "How many days per week will you lift?",
    label: "Days per week (1–7)",
    placeholder: "e.g. 5",
  },
] as const;

export default function CreatePlanPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [currentStep, setCurrentStep] = useState(1);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState("");
  const [days, setDays] = useState("5");
  const [isInputFocused, setIsInputFocused] = useState(false);

  const meta = STEP_META[currentStep - 1];
  const currentValue =
    currentStep === 1 ? name : currentStep === 2 ? goal : days;

  const handleChangeValue = (text: string) => {
    if (currentStep === 1) {
      setName(text);
    } else if (currentStep === 2) {
      setGoal(text);
    } else {
      setDays(text.replace(/[^0-9]/g, ""));
    }
  };

  return (
    <SafeAreaView style={styles.meadowScreen} edges={["top", "bottom"]}>
      {/* Top Navigation Bar */}
      <View style={styles.topNavBar}>
        <Pressable
          onPress={() => setCurrentStep((s) => Math.max(1, s - 1))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [
            styles.backBtn,
            pressed && styles.backBtnPressed,
            pressed && !reducedMotion && styles.backBtnShift,
          ]}
        >
          <View style={styles.chevronFlip}>
            <PixelIcon
              name="chevron"
              color={tokens.colors.text.onLight}
              pixelSize={2}
            />
          </View>
        </Pressable>

        <View style={styles.topNavTitleCol}>
          <Text style={[styles.topNavTitle, tokens.typography.crispPixelText]}>
            NEW CHARACTER
          </Text>
          <Text style={styles.topNavSub}>Guild Recruitment Charter</Text>
        </View>

        <View style={styles.stepStamp}>
          <Text style={[styles.stepStampText, tokens.typography.crispPixelText]}>
            {currentStep}/3
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        testID="preview-ready"
      >
        {/* Hero Crest + Intro */}
        <View style={styles.crestRow}>
          <View style={styles.brandSeal}>
            <PixelGralat color="gold" pixelSize={2} />
          </View>
          <View style={styles.crestCopy}>
            <Text style={[styles.heroTitle, tokens.typography.crispPixelText]}>
              Create a Character
            </Text>
            <Text style={styles.heroSubtitle}>
              Set your name, goal, and weekly training days.
            </Text>
          </View>
        </View>

        {/* 3-Step Segmented Quest Progress Track */}
        <View style={styles.progressPanel}>
          <View style={styles.progressTrackRow}>
            {STEP_META.map((item) => {
              const isDone = item.step < currentStep;
              const isCurrent = item.step === currentStep;
              return (
                <Pressable
                  key={item.step}
                  onPress={() => setCurrentStep(item.step)}
                  accessibilityRole="button"
                  accessibilityLabel={`Step ${item.step}: ${item.short}`}
                  style={styles.progressStepCol}
                >
                  <View
                    style={[
                      styles.progressBlock,
                      (isDone || isCurrent) && styles.progressBlockFilled,
                      isCurrent && styles.progressBlockCurrent,
                    ]}
                  >
                    {isDone || isCurrent ? (
                      <View style={styles.progressBlockShine} />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      styles.progressStepLabel,
                      tokens.typography.crispPixelText,
                      isCurrent && styles.progressStepLabelCurrent,
                    ]}
                  >
                    {item.step}. {item.short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Parchment Charter Question Card */}
        <View style={styles.charterCard}>
          <View style={styles.charterTopRoller} accessibilityElementsHidden>
            <View style={styles.rollerHighlight} />
          </View>

          <View style={styles.charterBody}>
            <View style={styles.charterHeaderRow}>
              <View style={styles.stepPill}>
                <Text style={[styles.stepPillText, tokens.typography.crispPixelText]}>
                  Step {meta.step}
                </Text>
              </View>
              <View style={styles.charterIconWell}>
                <PixelIcon
                  name={meta.icon}
                  color={tokens.colors.semantic.gralatGoldLight}
                  pixelSize={2}
                />
              </View>
            </View>

            <View style={styles.questionCopy}>
              <Text style={[styles.questionTitle, tokens.typography.crispPixelText]}>
                {meta.title}
              </Text>
              <Text style={styles.questionSubtitle}>{meta.subtitle}</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{meta.label}</Text>
              <View
                style={[
                  styles.inputTrough,
                  isInputFocused && styles.inputTroughFocused,
                ]}
              >
                <TextInput
                  style={[
                    styles.textInput,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder={meta.placeholder}
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  value={currentValue}
                  onChangeText={handleChangeValue}
                  keyboardType={currentStep === 3 ? "number-pad" : "default"}
                  onFocus={() => setIsInputFocused(true)}
                  onBlur={() => setIsInputFocused(false)}
                />
              </View>
            </View>

            {currentStep === 3 ? (
              <View style={styles.dayPresetsRow}>
                {[3, 4, 5, 6].map((preset) => {
                  const isSelected = days === String(preset);
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => setDays(String(preset))}
                      accessibilityRole="button"
                      style={[
                        styles.dayPresetBtn,
                        isSelected && styles.dayPresetBtnSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayPresetText,
                          tokens.typography.crispPixelText,
                          isSelected && styles.dayPresetTextSelected,
                        ]}
                      >
                        {preset}d
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          <View style={styles.charterBottomRoller} accessibilityElementsHidden>
            <View style={styles.rollerHighlight} />
          </View>
        </View>
      </ScrollView>

      {/* Pinned Oak Footer Dock */}
      <View style={styles.footerDock}>
        <View style={styles.footerSlot}>
          {currentStep > 1 ? (
            <OakButton
              label="Back"
              variant="secondary"
              onPress={() => setCurrentStep((s) => Math.max(1, s - 1))}
            />
          ) : null}
        </View>

        <View style={styles.footerCenterPill}>
          <Text style={[styles.footerCenterText, tokens.typography.crispPixelText]}>
            {currentStep} of 3
          </Text>
        </View>

        <View style={styles.footerSlot}>
          <OakButton
            label={currentStep === 3 ? "Finish" : "Next"}
            variant="primary"
            onPress={() => setCurrentStep((s) => (s < 3 ? s + 1 : 1))}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  meadowScreen: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  topNavBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  backBtn: {
    width: 48,
    height: 48,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtnPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  backBtnShift: {
    transform: [{ translateY: 2 }],
  },
  chevronFlip: {
    transform: [{ scaleX: -1 }],
  },
  topNavTitleCol: {
    flex: 1,
    alignItems: "center",
  },
  topNavTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  topNavSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  stepStamp: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  stepStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  crestRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
  },
  brandSeal: {
    width: 52,
    height: 52,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.raised1,
  },
  crestCopy: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  heroSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },

  /* 3-Step Quest Progress Panel */
  progressPanel: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
  },
  progressTrackRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  progressStepCol: {
    flex: 1,
    gap: 5,
    alignItems: "center",
  },
  progressBlock: {
    width: "100%",
    height: 10,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    position: "relative",
  },
  progressBlockFilled: {
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  progressBlockCurrent: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  progressBlockShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGreenLight,
  },
  progressStepLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  progressStepLabelCurrent: {
    color: tokens.colors.text.gralatGold,
  },

  /* Parchment Charter Card */
  charterCard: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.raised1,
  },
  charterTopRoller: {
    height: 10,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  charterBottomRoller: {
    height: 10,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
  },
  rollerHighlight: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  charterBody: {
    padding: tokens.spacing.md + 2,
    gap: tokens.spacing.md,
  },
  charterHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepPill: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGreen,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  stepPillText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  charterIconWell: {
    width: 48,
    height: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.surfaces.oakDark,
    alignItems: "center",
    justifyContent: "center",
  },
  questionCopy: {
    gap: 4,
  },
  questionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  questionSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  inputGroup: {
    gap: tokens.spacing.xs + 2,
  },
  inputLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  inputTrough: {
    minHeight: 52,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.md,
    justifyContent: "center",
    ...tokens.elevation.inset1,
  },
  inputTroughFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  textInput: {
    minHeight: 46,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onDark,
  },
  dayPresetsRow: {
    flexDirection: "row",
    gap: tokens.spacing.xs + 2,
  },
  dayPresetBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  dayPresetBtnSelected: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  dayPresetText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  dayPresetTextSelected: {
    color: tokens.colors.text.gralatGold,
  },

  /* Pinned Footer Dock */
  footerDock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
  },
  footerSlot: {
    minWidth: 96,
  },
  footerCenterPill: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.trimOak,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.xs + 2,
  },
  footerCenterText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
});
