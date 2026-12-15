import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { fetchCharacter } from "../../lib/supabase/characters";
import {
  createSimpleWorkoutPlan,
  createWorkoutPlanFromTemplate,
} from "../../lib/supabase/workout_plans";
import {
  WORKOUT_SPLIT_TEMPLATES,
  WorkoutSplitTemplate,
} from "../../src/data/splitTemplates";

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
      showAlert("Error", "Requires a character ID");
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
      showAlert("Error", "Requires a character ID");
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
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <Text style={styles.kicker}>Workout plan</Text>
              {targetCharacterId ? (
                <TouchableOpacity
                  onPress={() =>
                    router.replace({
                      pathname: "/characters/[id]",
                      params: { id: targetCharacterId },
                    })
                  }
                  activeOpacity={0.75}
                >
                  <Text style={styles.skipLinkText}>Skip for now</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Text style={styles.headerTitle}>Choose a split</Text>
            <Text style={styles.headerSubtitle}>
              Pick a ready-made template or build your own from scratch.
            </Text>
          </View>

          {/* Mode Toggle */}
          <View style={styles.modeSwitch}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "templates" && styles.modeBtnActive]}
              onPress={() => setMode("templates")}
              activeOpacity={0.8}
            >
              <Ionicons
                name="flash-outline"
                size={16}
                color={mode === "templates" ? "#ffffff" : "#475569"}
              />
              <Text style={[styles.modeText, mode === "templates" && styles.modeTextActive]}>
                Templates
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "custom" && styles.modeBtnActive]}
              onPress={() => setMode("custom")}
              activeOpacity={0.8}
            >
              <Ionicons
                name="create-outline"
                size={16}
                color={mode === "custom" ? "#ffffff" : "#475569"}
              />
              <Text style={[styles.modeText, mode === "custom" && styles.modeTextActive]}>
                Custom
              </Text>
            </TouchableOpacity>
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
                            <Text style={styles.daysBadgeText}>{template.shortTag}</Text>
                          </View>
                          {isRecommended ? (
                            <View style={styles.recommendedBadge}>
                              <Text style={styles.recommendedBadgeText}>Recommended</Text>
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
                        {template.routines.length} routines · {totalExercises} exercises
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.useTemplateBtn,
                          isSubmitting && styles.buttonDisabled,
                        ]}
                        onPress={() => void handleUseTemplate(template)}
                        disabled={isSubmitting}
                        activeOpacity={0.82}
                      >
                        {isThisLoading ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <>
                            <Text style={styles.useTemplateText}>Select</Text>
                            <Ionicons name="arrow-forward" size={15} color="#ffffff" />
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.customCard}>
              <View style={styles.cardAccent} />
              <Text style={styles.customTitle}>Custom Plan</Text>
              <Text style={styles.customSubtitle}>
                Name your plan, then add routines and exercises.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Workout plan name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Strength PPL"
                  placeholderTextColor="#94a3b8"
                  value={planName}
                  onChangeText={setPlanName}
                  autoFocus
                  returnKeyType="next"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Description (optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. Five-day plan focused on strength and consistency."
                  placeholderTextColor="#94a3b8"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  returnKeyType="done"
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.84}
                onPress={handleCreateWorkoutPlan}
                disabled={isSubmitting}
                style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
              >
                <Text style={styles.primaryButtonText}>
                  {isSubmitting ? "Creating..." : "Create Custom Plan"}
                </Text>
                <Ionicons name="checkmark" color="#ffffff" size={18} />
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6f8fb",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 36,
    gap: 16,
  },
  header: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    gap: 4,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skipLinkText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
  },
  kicker: {
    color: "#0f766e",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  headerTitle: {
    color: "#172033",
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 34,
  },
  headerSubtitle: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  modeSwitch: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  modeBtnActive: {
    backgroundColor: "#0f766e",
  },
  modeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
  },
  modeTextActive: {
    color: "#ffffff",
  },
  templatesList: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    gap: 12,
  },
  templateCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dbe4ee",
    padding: 16,
    gap: 10,
    boxShadow: "0px 6px 16px rgba(15, 23, 42, 0.05)",
    elevation: 2,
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
    fontSize: 18,
    fontWeight: "800",
    color: "#172033",
  },
  badgesRow: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  daysBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "#f1f5f9",
  },
  daysBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  recommendedBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "#ccfbf1",
  },
  recommendedBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#0f766e",
  },
  templateDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: "#475569",
  },
  routinesPreviewRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  routineChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  routineChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
  },
  templateFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  templateMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
  },
  useTemplateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#0f766e",
  },
  useTemplateText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#ffffff",
  },
  customCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    overflow: "hidden",
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#dbe4ee",
    padding: 20,
    gap: 14,
    boxShadow: "0px 8px 20px rgba(15, 23, 42, 0.06)",
    elevation: 3,
  },
  cardAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: "#0f766e",
  },
  customTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#172033",
    marginTop: 4,
  },
  customSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: "#475569",
    marginTop: -6,
  },
  fieldGroup: {
    gap: 6,
  },
  inputLabel: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  input: {
    width: "100%",
    height: 48,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: "600",
    color: "#172033",
    backgroundColor: "#ffffff",
  },
  textArea: {
    minHeight: 96,
    height: 96,
    paddingTop: 12,
    paddingBottom: 12,
  },
  primaryButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 10,
    backgroundColor: "#0f766e",
    marginTop: 4,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
