import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OakButton } from "../../components/graal/GraalControls";
import { PixelIcon } from "../../components/graal/PixelArt";
import { fetchCharacter } from "../../lib/supabase/characters";
import {
  createSimpleWorkoutPlan,
  createWorkoutPlanFromTemplate,
} from "../../lib/supabase/workout_plans";
import {
  WORKOUT_SPLIT_TEMPLATES,
  WorkoutSplitTemplate,
} from "../../src/data/splitTemplates";
import { tokens } from "../../src/theme/tokens";

type BuilderMode = "templates" | "custom";

export default function CreateWorkoutPlan() {
  const router = useRouter();

  const { characterId, id } = useLocalSearchParams<{ characterId?: string; id?: string }>();
  const targetCharacterId = characterId || id;

  const [mode, setMode] = useState<BuilderMode>("templates");
  const [trainingDays, setTrainingDays] = useState<number | null>(null);
  const [planName, setPlanName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittingTemplateId, setSubmittingTemplateId] = useState<string | null>(null);

  useEffect(() => {
    if (!targetCharacterId) {
      return;
    }
    let mounted = true;
    void fetchCharacter(targetCharacterId)
      .then((char) => {
        if (mounted) {
          setTrainingDays(char.training_days);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [targetCharacterId]);

  const sortedTemplates = useMemo(() => {
    if (!trainingDays) {
      return WORKOUT_SPLIT_TEMPLATES;
    }
    return [...WORKOUT_SPLIT_TEMPLATES].sort((a, b) => {
      const aDiff = Math.abs(a.daysPerWeek - trainingDays);
      const bDiff = Math.abs(b.daysPerWeek - trainingDays);
      return aDiff - bDiff;
    });
  }, [trainingDays]);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  const handleUseTemplate = async (template: WorkoutSplitTemplate) => {
    if (isSubmitting) {
      return;
    }
    if (!targetCharacterId) {
      showAlert("Error", "Requires a profile ID");
      return;
    }

    setIsSubmitting(true);
    setSubmittingTemplateId(template.id);
    try {
      const newPlan = await createWorkoutPlanFromTemplate({
        character_id: targetCharacterId,
        template,
      });

      router.replace({
        pathname: "/characters/[id]/plan",
        params: { id: targetCharacterId, planId: newPlan.id },
      });
    } catch (err) {
      console.error("Error creating workout plan from template", err);
      showAlert("Error", "Could not create your workout plan from template.");
    } finally {
      setIsSubmitting(false);
      setSubmittingTemplateId(null);
    }
  };

  const handleCreateWorkoutPlan = async () => {
    if (isSubmitting) {
      return;
    }

    if (!targetCharacterId) {
      showAlert("Error", "Requires a profile ID");
      return;
    }

    if (!planName.trim()) {
      showAlert("Error", "Requires a name for the plan");
      return;
    }

    setIsSubmitting(true);
    try {
      const newPlan = await createSimpleWorkoutPlan({
        character_id: targetCharacterId,
        name: planName.trim(),
        description: description.trim() || null,
      });

      router.replace({
        pathname: "/characters/[id]/plan",
        params: { id: targetCharacterId, planId: newPlan.id },
      });
    } catch (err) {
      console.error("Error in creating workout plan", err);
      showAlert("Error", "Could not create your workout plan");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Top Oak Header Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <View style={styles.flipLeft}>
              <PixelIcon name="chevron" color={tokens.colors.text.onLight} pixelSize={2} />
            </View>
          </Pressable>

          <View style={styles.topBarCenter}>
            <Text style={[styles.topBarTitle, tokens.typography.crispPixelText]}>
              CHOOSE A SPLIT
            </Text>
            <Text style={styles.topBarSub}>Workout Plan Builder</Text>
          </View>

          {targetCharacterId ? (
            <Pressable
              onPress={() =>
                router.replace({
                  pathname: "/characters/[id]",
                  params: { id: targetCharacterId },
                })
              }
              style={({ pressed }) => [styles.skipBtn, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={[styles.skipLinkText, tokens.typography.crispPixelText]}>
                Skip
              </Text>
            </Pressable>
          ) : (
            <View style={styles.topSpacer} />
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Mode Toggle */}
          <View style={styles.modeSwitch}>
            <Pressable
              style={({ pressed }) => [
                styles.modeBtn,
                mode === "templates" && styles.modeBtnActive,
                pressed && styles.pressed,
              ]}
              onPress={() => setMode("templates")}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === "templates" }}
            >
              <PixelIcon
                name="calendar"
                pixelSize={1}
                color={
                  mode === "templates"
                    ? tokens.colors.text.gralatGold
                    : tokens.colors.text.mutedOnDark
                }
              />
              <Text
                style={[
                  styles.modeText,
                  tokens.typography.crispPixelText,
                  mode === "templates" && styles.modeTextActive,
                ]}
              >
                Templates
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.modeBtn,
                mode === "custom" && styles.modeBtnActive,
                pressed && styles.pressed,
              ]}
              onPress={() => setMode("custom")}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === "custom" }}
            >
              <PixelIcon
                name="sword"
                pixelSize={1}
                color={
                  mode === "custom"
                    ? tokens.colors.text.gralatGold
                    : tokens.colors.text.mutedOnDark
                }
              />
              <Text
                style={[
                  styles.modeText,
                  tokens.typography.crispPixelText,
                  mode === "custom" && styles.modeTextActive,
                ]}
              >
                Custom
              </Text>
            </Pressable>
          </View>

          {mode === "templates" ? (
            <View style={styles.templatesList}>
              {sortedTemplates.map((template, idx) => {
                const isRecommended =
                  trainingDays !== null &&
                  (template.daysPerWeek === trainingDays || idx === 0);
                const isThisLoading = submittingTemplateId === template.id;
                const totalExercises = template.routines.reduce(
                  (sum, r) => sum + r.exercises.length,
                  0
                );

                return (
                  <View key={template.id} style={styles.templateCard}>
                    <View style={styles.templateTop}>
                      <View style={styles.templateTitleWrap}>
                        <Text style={styles.templateTitle}>{template.name}</Text>
                        <View style={styles.badgesRow}>
                          <View style={styles.daysBadge}>
                            <Text
                              style={[
                                styles.daysBadgeText,
                                tokens.typography.crispPixelText,
                              ]}
                            >
                              {template.shortTag}
                            </Text>
                          </View>
                          {isRecommended ? (
                            <View style={styles.recommendedBadge}>
                              <Text
                                style={[
                                  styles.recommendedBadgeText,
                                  tokens.typography.crispPixelText,
                                ]}
                              >
                                Recommended
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </View>

                    <Text style={styles.templateDesc}>{template.description}</Text>

                    <View style={styles.routinesPreviewRow}>
                      {template.routines.map((r) => (
                        <View key={r.key} style={styles.routineChip}>
                          <Text style={styles.routineChipText}>{r.name}</Text>
                        </View>
                      ))}
                    </View>

                    <View style={styles.templateFooter}>
                      <Text style={styles.templateMeta}>
                        {template.routines.length} routines — {totalExercises} exercises
                      </Text>
                      <OakButton
                        label={isThisLoading ? "Saving..." : "Select"}
                        variant="primary"
                        onPress={() => void handleUseTemplate(template)}
                        disabled={isSubmitting}
                        style={styles.selectBtn}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.customCard}>
              <View style={styles.cardTopTrim} accessibilityElementsHidden />
              <Text style={[styles.customTitle, tokens.typography.crispPixelText]}>
                CUSTOM PLAN
              </Text>
              <Text style={styles.customSubtitle}>
                Name your plan, then add routines and exercises.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Workout plan name</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="e.g. Strength PPL"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  value={planName}
                  onChangeText={setPlanName}
                  autoFocus
                  returnKeyType="next"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Description (optional)</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="e.g. Five-day plan focused on strength and consistency."
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  returnKeyType="done"
                />
              </View>

              <OakButton
                label={isSubmitting ? "Creating..." : "Create Custom Plan"}
                variant="primary"
                onPress={handleCreateWorkoutPlan}
                disabled={isSubmitting}
                leftIcon={<PixelIcon name="check" pixelSize={2} />}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  keyboardView: {
    flex: 1,
  },
  pressed: {
    opacity: 0.82,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  flipLeft: {
    transform: [{ scaleX: -1 }],
  },
  topBarCenter: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  topBarTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  topBarSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  skipBtn: {
    minWidth: 52,
    minHeight: 40,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakBase,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  skipLinkText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  topSpacer: {
    width: 44,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xl,
    gap: tokens.spacing.md,
  },
  modeSwitch: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  modeBtn: {
    flex: 1,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  modeBtnActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  modeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  modeTextActive: {
    color: tokens.colors.text.gralatGold,
  },
  templatesList: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    gap: tokens.spacing.md,
  },
  templateCard: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm + 2,
    ...tokens.elevation.raised1,
  },
  templateTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  templateTitleWrap: {
    flex: 1,
    gap: 6,
  },
  templateTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  badgesRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  daysBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakBase,
  },
  daysBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  recommendedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGreenLight,
  },
  recommendedBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  templateDesc: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: 19,
    color: tokens.colors.text.mutedOnLight,
  },
  routinesPreviewRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  routineChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  routineChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  templateFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    paddingTop: tokens.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.oakDark,
  },
  templateMeta: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  selectBtn: {
    minWidth: 108,
  },
  customCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.md + 4,
    gap: tokens.spacing.sm + 4,
    ...tokens.elevation.raised1,
  },
  cardTopTrim: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
    marginHorizontal: -(tokens.spacing.md + 4),
    marginTop: -(tokens.spacing.md + 4),
    marginBottom: 4,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  customTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  customSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    color: tokens.colors.text.mutedOnLight,
  },
  fieldGroup: {
    gap: 4,
  },
  inputLabel: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.mutedOnLight,
    fontSize: 11,
    fontWeight: "700",
  },
  input: {
    width: "100%",
    minHeight: 48,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm + 4,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  textArea: {
    minHeight: 96,
    paddingTop: 12,
    paddingBottom: 12,
  },
});
