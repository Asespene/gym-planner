import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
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

import { uploadProfileImage } from "@/lib/supabase/storage";
import BottomSheetComponent from "../../components/BottomSheet";
import { TactilePressable } from "../../components/TactilePressable";
import { fetchAllCharacters } from "../../lib/supabase/characters";
import { fetchCharacterProgressData } from "../../lib/supabase/workout_sessions";
import { useAuth } from "../../src/context/AuthContext";
import { useImagePicker } from "../../src/hooks/useImagePicker";
import {
  useWeightUnitStore,
  WeightUnit,
} from "../../src/modules/settings/useWeightUnitStore";
import { theme } from "../../src/theme/theme";

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const SEGMENT_WIDTH = 44;

interface AccountSummary {
  characters: number;
  workouts: number;
  sets: number;
}

function getInitials(name?: string | null): string {
  if (!name?.trim()) {
    return "GP";
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Profile() {
  const { user, updateUser, signOut } = useAuth();
  const weightUnit = useWeightUnitStore((state) => state.unit);
  const setWeightUnit = useWeightUnitStore((state) => state.setUnit);
  const { takePhoto, pickImage } = useImagePicker();

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);
  const [accountSummary, setAccountSummary] = useState<AccountSummary>({
    characters: 0,
    workouts: 0,
    sets: 0,
  });

  const reduceMotion = useReducedMotion();
  const thumbX = useSharedValue(weightUnit === "kg" ? SEGMENT_WIDTH : 0);

  useEffect(() => {
    const targetX = weightUnit === "kg" ? SEGMENT_WIDTH : 0;
    thumbX.value = reduceMotion
      ? targetX
      : withTiming(targetX, { duration: 170, easing: EASE_OUT });
  }, [reduceMotion, thumbX, weightUnit]);

  const thumbAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
  }));

  useFocusEffect(
    useCallback(() => {
      const userId = user?.id;
      if (!userId) {
        return;
      }

      let isMounted = true;
      async function loadSummary(uid: string) {
        try {
          const chars = await fetchAllCharacters(uid);
          const progressList = await Promise.all(
            chars.map((c) =>
              fetchCharacterProgressData(c.id, c.training_days).catch(() => null)
            )
          );
          if (!isMounted) {
            return;
          }
          let workouts = 0;
          let sets = 0;
          for (const p of progressList) {
            if (p) {
              workouts += p.totalWorkouts;
              sets += p.totalSets;
            }
          }
          setAccountSummary({
            characters: chars.length,
            workouts,
            sets,
          });
        } catch {
          // Keep previous summary quietly
        }
      }

      void loadSummary(userId);
      return () => {
        isMounted = false;
      };
    }, [user?.id])
  );

  const displayedProfileImage = profileImage ?? user?.profileImage ?? null;

  const handlePickImagePress = async () => {
    const uri = await pickImage();
    if (!uri || !user) {
      return;
    }

    setIsUploading(true);
    try {
      const profileImageUrl = await uploadProfileImage(user.id, uri);
      await updateUser({ profileImage: profileImageUrl });
      setProfileImage(uri);
    } catch (error) {
      console.error("Failed to update the profile.", error);
    } finally {
      setIsAvatarSheetOpen(false);
      setIsUploading(false);
    }
  };

  const handleTakePhotoPress = async () => {
    const uri = await takePhoto();
    if (!uri || !user) {
      return;
    }

    setIsUploading(true);
    try {
      const profileImageUrl = await uploadProfileImage(user.id, uri);
      await updateUser({ profileImage: profileImageUrl });
      setProfileImage(uri);
    } catch (error) {
      console.error("Error in capturing a photo", error);
    } finally {
      setIsAvatarSheetOpen(false);
      setIsUploading(false);
    }
  };

  const handleSignOut = async () => {
    if (!user || isUploading) {
      return;
    }

    try {
      await signOut();
    } catch (error) {
      console.error("Error, Sign out failed", error);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* Dark Identity Hero Card (matches Home Active Training surface) */}
        <View style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <TactilePressable
              style={styles.profileImageButton}
              pressedScale={0.95}
              onPress={() => setIsAvatarSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Change profile photo"
            >
              {displayedProfileImage ? (
                <Image
                  source={{ uri: displayedProfileImage }}
                  style={styles.profileImage}
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>{getInitials(user?.name)}</Text>
                </View>
              )}

              <View style={styles.editBadge}>
                {isUploading ? (
                  <ActivityIndicator size="small" color="#0f2926" />
                ) : (
                  <Ionicons name="camera" color="#0f2926" size={14} />
                )}
              </View>
            </TactilePressable>

            <View style={styles.identity}>
              <Text style={styles.name}>{user?.name || "Athlete"}</Text>
              <Text style={styles.username}>
                {user?.username ? `@${user.username}` : "Add a username"}
              </Text>
            </View>
          </View>

          {/* Lifetime Account Stats Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{accountSummary.characters}</Text>
              <Text style={styles.statLabel}>Characters</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{accountSummary.workouts}</Text>
              <Text style={styles.statLabel}>Workouts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCell}>
              <Text style={styles.statValue}>{accountSummary.sets}</Text>
              <Text style={styles.statLabel}>Sets Done</Text>
            </View>
          </View>
        </View>

        {/* Grouped Account & Preferences Card */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Account &amp; preferences</Text>
          <View style={styles.groupedCard}>
            <View style={styles.groupedRow}>
              <View style={styles.rowIcon}>
                <Ionicons name="mail-outline" color="#0f766e" size={18} />
              </View>
              <View style={styles.rowCopy}>
                <Text style={styles.rowLabel}>Email</Text>
                <Text style={styles.rowValue} numberOfLines={1}>
                  {user?.email || "Not available"}
                </Text>
              </View>
            </View>

            <View style={styles.groupedDivider} />

            <View style={styles.groupedRow}>
              <View style={styles.rowIcon}>
                <Ionicons name="barbell-outline" color="#0f766e" size={18} />
              </View>
              <View style={styles.rowCopy}>
                <Text style={styles.rowLabel}>Weight unit</Text>
                <Text style={styles.rowValue}>
                  {weightUnit === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}
                </Text>
              </View>

              {/* Animated Segmented Control */}
              <View style={styles.segmentedTrack}>
                <Animated.View style={[styles.segmentedThumb, thumbAnimatedStyle]} />
                {(["lb", "kg"] as WeightUnit[]).map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={styles.segmentedOption}
                    onPress={() => setWeightUnit(option)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Use ${option}`}
                  >
                    <Text
                      style={[
                        styles.segmentedText,
                        weightUnit === option && styles.segmentedTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        </View>

        {/* Separated Sign Out Card */}
        <TactilePressable
          style={styles.signOutCard}
          pressedScale={0.98}
          onPress={handleSignOut}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <View style={styles.signOutIcon}>
            <Ionicons name="log-out-outline" color="#dc2626" size={19} />
          </View>
          <View style={styles.rowCopy}>
            <Text style={styles.signOutTitle}>Sign out</Text>
            <Text style={styles.signOutSubtitle}>Sign out of this device</Text>
          </View>
          <Ionicons name="chevron-forward" color="#f87171" size={17} />
        </TactilePressable>
      </ScrollView>

      <BottomSheetComponent
        isPresented={isAvatarSheetOpen}
        onDismiss={() => setIsAvatarSheetOpen(false)}
        title="Update profile picture"
      >
        <TactilePressable
          style={styles.sheetAction}
          pressedScale={0.98}
          onPress={handlePickImagePress}
        >
          <View style={styles.sheetActionIcon}>
            <Ionicons name="image-outline" color="#0f766e" size={21} />
          </View>
          <View style={styles.sheetActionCopy}>
            <Text style={styles.sheetActionTitle}>Choose from library</Text>
            <Text style={styles.sheetActionSubtitle}>Upload an existing picture</Text>
          </View>
          <Ionicons name="chevron-forward" color="#94a3b8" size={18} />
        </TactilePressable>

        <TactilePressable
          style={styles.sheetAction}
          pressedScale={0.98}
          onPress={handleTakePhotoPress}
        >
          <View style={styles.sheetActionIcon}>
            <Ionicons name="camera-outline" color="#0f766e" size={21} />
          </View>
          <View style={styles.sheetActionCopy}>
            <Text style={styles.sheetActionTitle}>Take a photo</Text>
            <Text style={styles.sheetActionSubtitle}>Use your camera now</Text>
          </View>
          <Ionicons name="chevron-forward" color="#94a3b8" size={18} />
        </TactilePressable>
      </BottomSheetComponent>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 132,
    gap: 20,
  },
  header: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.4,
  },

  /* Dark Teal-Slate Profile Hero */
  heroCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: "#0f2926",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1d4540",
    padding: 20,
    gap: 18,
    boxShadow: "0px 10px 26px rgba(15, 41, 38, 0.2)",
    elevation: 5,
  },
  avatarWrap: {
    alignItems: "center",
    gap: 12,
  },
  profileImageButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(20, 184, 166, 0.16)",
    borderWidth: 2,
    borderColor: "rgba(94, 234, 212, 0.4)",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 48,
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#ffffff",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  editBadge: {
    position: "absolute",
    right: 0,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2dd4bf",
    borderWidth: 2.5,
    borderColor: "#0f2926",
  },
  identity: {
    alignItems: "center",
    gap: 2,
  },
  name: {
    color: "#ffffff",
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  username: {
    color: "#5eead4",
    fontSize: 13,
    fontWeight: "700",
  },
  statsStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    borderRadius: 16,
    paddingVertical: 12,
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  statValue: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  statLabel: {
    color: "rgba(204, 251, 241, 0.72)",
    fontSize: 11,
    fontWeight: "600",
  },

  /* Grouped Settings Card */
  section: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    gap: 8,
  },
  sectionLabel: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: 4,
  },
  groupedCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    overflow: "hidden",
    boxShadow: "0px 4px 14px rgba(15, 23, 42, 0.04)",
    elevation: 1,
  },
  groupedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  groupedDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginLeft: 64,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surfaceTint,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rowLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  rowValue: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },

  /* Animated Segmented Control */
  segmentedTrack: {
    flexDirection: "row",
    position: "relative",
    width: SEGMENT_WIDTH * 2 + 6,
    height: 34,
    padding: 3,
    borderRadius: 10,
    backgroundColor: "#eef2f6",
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.05)",
  },
  segmentedThumb: {
    position: "absolute",
    top: 2,
    left: 2,
    width: SEGMENT_WIDTH,
    height: 28,
    borderRadius: 7,
    backgroundColor: "#0f766e",
    boxShadow: "0px 2px 6px rgba(15, 118, 110, 0.25)",
  },
  segmentedOption: {
    width: SEGMENT_WIDTH,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  segmentedText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#475569",
    textTransform: "uppercase",
  },
  segmentedTextActive: {
    color: "#ffffff",
  },

  /* Separated Sign Out Card */
  signOutCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(220, 38, 38, 0.14)",
    boxShadow: "0px 2px 10px rgba(15, 23, 42, 0.04)",
    elevation: 1,
  },
  signOutIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fef2f2",
  },
  signOutTitle: {
    color: "#dc2626",
    fontSize: 15,
    fontWeight: "800",
  },
  signOutSubtitle: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "500",
  },

  /* Avatar Bottom Sheet Actions */
  sheetAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  sheetActionIcon: {
    width: 42,
    height: 42,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ecfdf5",
  },
  sheetActionCopy: {
    flex: 1,
    minWidth: 0,
  },
  sheetActionTitle: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "800",
  },
  sheetActionSubtitle: {
    marginTop: 2,
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },
});
