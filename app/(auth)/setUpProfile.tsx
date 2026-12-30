import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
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
import { uploadProfileImage } from "@/lib/supabase/storage";
import { supabase } from "../../lib/supabase/client";
import { useAuth } from "../../src/context/AuthContext";
import { useImagePicker } from "../../src/hooks/useImagePicker";
import { useWeightUnitStore } from "../../src/modules/settings/useWeightUnitStore";
import { tokens } from "../../src/theme/tokens";

export default function SetUpProfile() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [username, setUserName] = useState("");
  const [bodyweightInput, setBodyweightInput] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const { user, updateUser } = useAuth();
  const { pickImage, takePhoto } = useImagePicker();
  const weightUnit = useWeightUnitStore((state) => state.unit);
  const setBodyweightLb = useWeightUnitStore((state) => state.setBodyweightLb);

  const handlePickImagePress = async () => {
    const uri = await pickImage();
    if (uri) {
      setProfileImage(uri);
    }
  };

  const handleTakePhotoPress = async () => {
    const uri = await takePhoto();
    if (uri) {
      setProfileImage(uri);
    }
  };

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
      return;
    }

    Alert.alert(title, message);
  };

  const handleComplete = async () => {
    const trimmedName = name.trim();
    const trimmedUsername = username.trim();

    if (!user) {
      showAlert("Error", "You must be signed in to complete your profile.");
      router.replace("/(auth)/signup");
      return;
    }

    if (!trimmedName || !trimmedUsername) {
      showAlert("Error", "Please fill out all of the fields");
      return;
    }

    if (trimmedUsername.length < 3) {
      showAlert("Error", "Username must be at least 3 characters");
      return;
    }

    setIsLoading(true);
    try {
      const { data: existingUser, error: usernameError } = await supabase
        .from("user_profile")
        .select("id")
        .eq("username", trimmedUsername)
        .neq("id", user.id)
        .maybeSingle();

      if (usernameError) {
        throw usernameError;
      }

      if (existingUser) {
        showAlert("Error", "Username already exists, choose another one");
        return;
      }

      let profileImageUrl: string | undefined;
      if (profileImage) {
        try {
          profileImageUrl = await uploadProfileImage(user.id, profileImage);
        } catch (error) {
          console.error("Error in uploading a profile image", error);
          showAlert("Warning", "Failed to upload profile image");
        }
      }

      const parsedBw = Number(bodyweightInput.trim());
      if (Number.isFinite(parsedBw) && parsedBw > 0) {
        const bwLb =
          weightUnit === "kg" ? Math.round(parsedBw * 2.20462) : Math.round(parsedBw);
        setBodyweightLb(bwLb);
      }

      await updateUser({
        name: trimmedName,
        username: trimmedUsername,
        profileImage: profileImageUrl,
        onboardingCompleted: true,
      });

      router.replace("/create-user-plan");
    } catch (error) {
      console.error("Error completing profile setup:", error);
      showAlert("Error", "Failed to complete setting up profile");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formCard}>
            <View style={styles.topTrim} accessibilityElementsHidden />

            <View style={styles.header}>
              <Text style={[styles.title, tokens.typography.crispPixelText]}>
                PROFILE SETUP
              </Text>
              <Text style={styles.subtitle}>
                Add your name, username, and a portrait photo.
              </Text>
            </View>

            <View style={styles.avatarWrap}>
              <Pressable
                onPress={handlePickImagePress}
                style={({ pressed }) => [
                  styles.profileImageButton,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Pick profile photo"
              >
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.profileImage} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <PixelIcon
                      name="person"
                      color={tokens.colors.semantic.gralatGold}
                      pixelSize={3}
                    />
                  </View>
                )}
              </Pressable>
            </View>

            <View style={styles.photoActions}>
              <Pressable
                style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}
                onPress={handlePickImagePress}
                accessibilityRole="button"
              >
                <PixelIcon name="plus" color={tokens.colors.text.onLight} pixelSize={1} />
                <Text style={styles.photoButtonText}>Library</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}
                onPress={handleTakePhotoPress}
                accessibilityRole="button"
              >
                <PixelIcon name="lantern" color={tokens.colors.text.onLight} pixelSize={1} />
                <Text style={styles.photoButtonText}>Camera</Text>
              </Pressable>
            </View>

            <View style={styles.fields}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Name</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Your name"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  autoComplete="name"
                  autoCapitalize="words"
                  returnKeyType="next"
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Username</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Username (3+ chars)"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  autoComplete="username"
                  autoCapitalize="none"
                  returnKeyType="next"
                  value={username}
                  onChangeText={setUserName}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>
                  Bodyweight ({weightUnit}) — optional
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Used to score Strength (default 165 lb)"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  keyboardType="numeric"
                  returnKeyType="done"
                  value={bodyweightInput}
                  onChangeText={setBodyweightInput}
                />
              </View>
            </View>

            <OakButton
              label={isLoading ? "Saving..." : "Complete Profile"}
              variant="primary"
              onPress={handleComplete}
              disabled={isLoading}
              leftIcon={<PixelIcon name="check" pixelSize={2} />}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.md + 4,
    paddingVertical: tokens.spacing.lg,
  },
  pressed: {
    opacity: 0.82,
  },
  formCard: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    padding: tokens.spacing.lg,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    gap: tokens.spacing.md,
    ...tokens.elevation.raised1,
  },
  topTrim: {
    height: 6,
    backgroundColor: tokens.colors.surfaces.oakBase,
    marginHorizontal: -tokens.spacing.lg,
    marginTop: -tokens.spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  header: {
    gap: 4,
  },
  title: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  subtitle: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.mutedOnLight,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
  },
  avatarWrap: {
    alignItems: "center",
  },
  profileImageButton: {
    width: 96,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  profileImage: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  photoActions: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  photoButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  photoButtonText: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.onLight,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
  },
  fields: {
    gap: tokens.spacing.sm + 2,
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  input: {
    height: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm + 4,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
});
