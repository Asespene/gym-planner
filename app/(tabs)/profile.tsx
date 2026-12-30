import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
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

import { uploadProfileImage } from "@/lib/supabase/storage";
import BottomSheetComponent from "../../components/BottomSheet";
import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
} from "../../components/graal/PixelArt";
import { fetchAllCharacters } from "../../lib/supabase/characters";
import { fetchCharacterProgressData } from "../../lib/supabase/workout_sessions";
import { useAuth } from "../../src/context/AuthContext";
import { useImagePicker } from "../../src/hooks/useImagePicker";
import { redeemPromoCodeMatch } from "../../src/modules/rpg/achievements";
import { useRedeemCodesStore } from "../../src/modules/settings/useRedeemCodesStore";
import {
  useWeightUnitStore,
  WeightUnit,
} from "../../src/modules/settings/useWeightUnitStore";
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
  const bodyweightLb = useWeightUnitStore((state) => state.bodyweightLb);
  const setBodyweightLb = useWeightUnitStore((state) => state.setBodyweightLb);
  const { takePhoto, pickImage } = useImagePicker();
  const reducedMotion = useReducedMotion();

  const displayedBodyweight =
    bodyweightLb !== null
      ? String(
          weightUnit === "kg"
            ? Math.round(bodyweightLb / 2.20462)
            : Math.round(bodyweightLb)
        )
      : "";

  const handleBodyweightChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, "");
    if (!cleaned) {
      setBodyweightLb(null);
      return;
    }
    const parsed = Number.parseInt(cleaned, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setBodyweightLb(null);
      return;
    }
    const asLb = weightUnit === "kg" ? Math.round(parsed * 2.20462) : parsed;
    setBodyweightLb(asLb);
  };

  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoFeedback, setPromoFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const redeemedSkinIds = useRedeemCodesStore((state) => state.redeemedSkinIds);
  const addRedeemedSkinId = useRedeemCodesStore((state) => state.addRedeemedSkinId);

  const handleRedeemCode = () => {
    const matched = redeemPromoCodeMatch(promoCodeInput);
    if (!matched) {
      setPromoFeedback({
        tone: "error",
        text: "Code not recognized.",
      });
      return;
    }

    if (redeemedSkinIds.includes(matched.id)) {
      setPromoFeedback({
        tone: "success",
        text: `${matched.name} is already in Badges > Sprite Skins.`,
      });
      setPromoCodeInput("");
      return;
    }

    addRedeemedSkinId(matched.id);
    setPromoCodeInput("");
    setPromoFeedback({
      tone: "success",
      text: `Unlocked ${matched.name}! Equip it in Badges > Sprite Skins.`,
    });
  };
  const [accountSummary, setAccountSummary] = useState<AccountSummary>({
    characters: 0,
    workouts: 0,
    sets: 0,
  });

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
    <SafeAreaView style={styles.meadowScreen} edges={["top"]}>
      {/* Subtle Meadow World Pixel Tufts */}
      <View style={[styles.meadowTuft, { top: 64, left: 18 }]} accessibilityElementsHidden />
      <View style={[styles.meadowTuft, { top: 140, right: 24 }]} accessibilityElementsHidden />
      <View style={[styles.meadowTuft, { bottom: 130, left: 28 }]} accessibilityElementsHidden />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Screen Header */}
        <View style={styles.topHeaderRow}>
          <Text style={[styles.screenTitle, tokens.typography.crispPixelText]}>
            Profile
          </Text>
          <View style={styles.memberBadge}>
            <PixelGralat color="green" pixelSize={1} />
            <Text style={[styles.memberBadgeText, tokens.typography.crispPixelText]}>
              Member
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
              onPress={() => setIsAvatarSheetOpen(true)}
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
                {displayedProfileImage ? (
                  <Image
                    source={{ uri: displayedProfileImage }}
                    style={styles.portraitPhoto}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={[styles.portraitInitials, tokens.typography.crispPixelText]}>
                    {getInitials(user?.name)}
                  </Text>
                )}
              </View>
              <View style={styles.editCornerBadge}>
                {isUploading ? (
                  <ActivityIndicator size="small" color={tokens.colors.text.onLight} />
                ) : (
                  <PixelIcon
                    name="plus"
                    color={tokens.colors.text.onLight}
                    pixelSize={1}
                  />
                )}
              </View>
            </Pressable>

            <Text style={[styles.memberName, tokens.typography.crispPixelText]}>
              {user?.name || "Athlete"}
            </Text>
            <Text style={styles.memberHandle}>
              {user?.username ? `@${user.username}` : "Add a username"}
            </Text>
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
                  {accountSummary.characters}
                </Text>
              </View>
              <Text style={styles.statLabel}>Profiles</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCell}>
              <View style={styles.statTopRow}>
                <PixelIcon name="fist" pixelSize={1} />
                <Text style={[styles.statNum, tokens.typography.crispPixelText]}>
                  {accountSummary.workouts}
                </Text>
              </View>
              <Text style={styles.statLabel}>Workouts</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statCell}>
              <View style={styles.statTopRow}>
                <PixelIcon name="bomb" pixelSize={1} />
                <Text style={[styles.statNum, tokens.typography.crispPixelText]}>
                  {accountSummary.sets}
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
                  {user?.email || "Not available"}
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
                  {weightUnit === "lb" ? "Pounds (lb)" : "Kilograms (kg)"}
                </Text>
              </View>

              {/* Crisp Pixel Segmented Unit Toggle */}
              <View style={styles.unitToggleTrack}>
                {(["lb", "kg"] as WeightUnit[]).map((opt) => {
                  const isActive = weightUnit === opt;
                  return (
                    <Pressable
                      key={opt}
                      onPress={() => setWeightUnit(opt)}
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

            <View style={styles.prefDivider} />

            <View style={styles.prefRow}>
              <View style={styles.prefIconWell}>
                <PixelIcon
                  name="person"
                  color={tokens.colors.semantic.gralatGoldLight}
                  pixelSize={1}
                />
              </View>
              <View style={styles.prefCopy}>
                <Text style={styles.prefLabel}>Bodyweight ({weightUnit})</Text>
                <Text style={styles.prefHint}>Used for Strength score</Text>
              </View>

              <View style={styles.bwInputWrap}>
                <TextInput
                  style={[
                    styles.bwInput,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  value={displayedBodyweight}
                  onChangeText={handleBodyweightChange}
                  placeholder={weightUnit === "kg" ? "75" : "165"}
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  keyboardType="number-pad"
                  maxLength={3}
                  accessibilityLabel={`Bodyweight in ${weightUnit}`}
                />
              </View>
            </View>

            <View style={styles.prefDivider} />

            <View style={styles.redeemBlock}>
              <View style={styles.prefRow}>
                <View style={styles.prefIconWell}>
                  <PixelIcon
                    name="shield"
                    color={tokens.colors.semantic.gralatGoldLight}
                    pixelSize={1}
                  />
                </View>
                <View style={styles.prefCopy}>
                  <Text style={styles.prefLabel}>Redeem Code</Text>
                  <Text style={styles.prefHint}>Unlock exclusive sprite skins</Text>
                </View>
              </View>

              <View style={styles.redeemInputRow}>
                <TextInput
                  style={[
                    styles.redeemInput,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  value={promoCodeInput}
                  onChangeText={(val) => {
                    setPromoCodeInput(val);
                    if (promoFeedback) {
                      setPromoFeedback(null);
                    }
                  }}
                  placeholder="Enter code"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleRedeemCode}
                  accessibilityLabel="Redeem cosmetic code"
                />
                <Pressable
                  onPress={handleRedeemCode}
                  disabled={!promoCodeInput.trim()}
                  accessibilityRole="button"
                  accessibilityLabel="Redeem code"
                  style={({ pressed }) => [
                    styles.redeemBtn,
                    !promoCodeInput.trim() && styles.redeemBtnDisabled,
                    pressed && styles.redeemBtnPressed,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                >
                  <Text
                    style={[styles.redeemBtnText, tokens.typography.crispPixelText]}
                  >
                    Redeem
                  </Text>
                </Pressable>
              </View>

              {promoFeedback ? (
                <Text
                  style={[
                    styles.redeemFeedback,
                    promoFeedback.tone === "error"
                      ? styles.redeemFeedbackError
                      : styles.redeemFeedbackSuccess,
                  ]}
                >
                  {promoFeedback.text}
                </Text>
              ) : null}
            </View>
          </View>
        </View>

        {/* Destructive Sign Out Wood Plaque */}
        <Pressable
          onPress={handleSignOut}
          disabled={isUploading}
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

      <BottomSheetComponent
        isPresented={isAvatarSheetOpen}
        onDismiss={() => setIsAvatarSheetOpen(false)}
        title="Update profile picture"
      >
        <Pressable
          style={({ pressed }) => [
            styles.sheetAction,
            pressed && styles.sheetActionPressed,
          ]}
          onPress={handlePickImagePress}
          accessibilityRole="button"
        >
          <View style={styles.sheetActionIcon}>
            <PixelIcon
              name="person"
              color={tokens.colors.semantic.gralatGreenLight}
              pixelSize={2}
            />
          </View>
          <View style={styles.sheetActionCopy}>
            <Text style={styles.sheetActionTitle}>Choose from library</Text>
            <Text style={styles.sheetActionSubtitle}>Upload an existing picture</Text>
          </View>
          <PixelIcon
            name="chevron"
            color={tokens.colors.text.mutedOnLight}
            pixelSize={1}
          />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.sheetAction,
            pressed && styles.sheetActionPressed,
          ]}
          onPress={handleTakePhotoPress}
          accessibilityRole="button"
        >
          <View style={styles.sheetActionIcon}>
            <PixelIcon
              name="lantern"
              pixelSize={2}
            />
          </View>
          <View style={styles.sheetActionCopy}>
            <Text style={styles.sheetActionTitle}>Take a photo</Text>
            <Text style={styles.sheetActionSubtitle}>Use your camera now</Text>
          </View>
          <PixelIcon
            name="chevron"
            color={tokens.colors.text.mutedOnLight}
            pixelSize={1}
          />
        </Pressable>
      </BottomSheetComponent>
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
    paddingBottom: 120,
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
  portraitPhoto: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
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
  prefHint: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  bwInputWrap: {
    width: 76,
    minHeight: 44,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    justifyContent: "center",
    ...tokens.elevation.inset1,
  },
  bwInput: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    textAlign: "center",
    paddingHorizontal: tokens.spacing.xs,
    paddingVertical: tokens.spacing.xs,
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
  redeemBlock: {
    gap: tokens.spacing.xs + 2,
  },
  redeemInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  redeemInput: {
    flex: 1,
    minHeight: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm + 2,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  redeemBtn: {
    minHeight: 48,
    paddingHorizontal: tokens.spacing.md,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  redeemBtnDisabled: {
    opacity: tokens.disabledOpacity,
  },
  redeemBtnPressed: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  redeemBtnText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  redeemFeedback: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  redeemFeedbackSuccess: {
    color: tokens.colors.surfaces.meadowDeep,
  },
  redeemFeedbackError: {
    color: tokens.colors.rarity.redDeep,
  },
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
  sheetAction: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
    padding: tokens.spacing.sm + 2,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    marginBottom: tokens.spacing.sm,
  },
  sheetActionPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  sheetActionIcon: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetActionCopy: {
    flex: 1,
    gap: 1,
  },
  sheetActionTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  sheetActionSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
});
