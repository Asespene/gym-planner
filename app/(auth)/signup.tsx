import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OakButton } from "../../components/graal/GraalControls";
import { PixelGralat } from "../../components/graal/PixelArt";
import { useAuth } from "../../src/context/AuthContext";
import { tokens } from "../../src/theme/tokens";

export default function SignUp() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { signUp } = useAuth();

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
      return;
    }

    Alert.alert(title, message);
  };

  const handleSignUp = async () => {
    if (!email || !password || !confirmPassword) {
      showAlert("Error", "Must fill in each of the fields!");
      return;
    }

    if (password.length < 6) {
      showAlert("Error", "Password must be at least 6 characters!");
      return;
    }

    if (password !== confirmPassword) {
      showAlert("Error", "Passwords do not match!");
      return;
    }

    setIsLoading(true);

    try {
      await signUp(email, password);
      router.replace("/(auth)/setUpProfile");
    } catch (error) {
      console.error("Error", error);
      showAlert(
        "Error",
        error instanceof Error ? error.message : "Sign up failed!"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <View style={styles.charterCard}>
            <View style={styles.topTrim} accessibilityElementsHidden />
            <View style={[styles.cornerPin, styles.pinTL]} accessibilityElementsHidden />
            <View style={[styles.cornerPin, styles.pinTR]} accessibilityElementsHidden />
            <View style={[styles.cornerPin, styles.pinBL]} accessibilityElementsHidden />
            <View style={[styles.cornerPin, styles.pinBR]} accessibilityElementsHidden />

            <View style={styles.brandRow}>
              <View style={styles.brandMark}>
                <PixelGralat color="blue" pixelSize={2} />
              </View>
              <View style={styles.brandCopy}>
                <Text style={[styles.title, tokens.typography.crispPixelText]}>
                  CREATE ACCOUNT
                </Text>
                <Text style={styles.subtitle}>
                  Track workouts, PRs, and nutrition.
                </Text>
              </View>
            </View>

            <View style={styles.fields}>
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Email</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Email address"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  keyboardType="email-address"
                  autoComplete="email"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Password</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Password (6+ chars)"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  autoComplete="new-password"
                  autoCapitalize="none"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Confirm password</Text>
                <TextInput
                  style={[
                    styles.input,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                  placeholder="Confirm password"
                  placeholderTextColor={tokens.colors.text.mutedOnDark}
                  autoComplete="new-password"
                  autoCapitalize="none"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
              </View>
            </View>

            <OakButton
              label={isLoading ? "Creating..." : "Sign Up"}
              variant="primary"
              onPress={handleSignUp}
              disabled={isLoading}
            />

            <Pressable
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
              onPress={() => router.push("/(auth)/login")}
              accessibilityRole="button"
            >
              <Text style={styles.secondaryButtonText}>
                Already have an account?{" "}
                <Text style={styles.linkText}>Log In</Text>
              </Text>
            </Pressable>
          </View>
        </View>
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
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.md + 4,
  },
  charterCard: {
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.lg,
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
  cornerPin: {
    position: "absolute",
    width: 6,
    height: 6,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  pinTL: { top: 12, left: 6, borderTopWidth: 2, borderLeftWidth: 2 },
  pinTR: { top: 12, right: 6, borderTopWidth: 2, borderRightWidth: 2 },
  pinBL: { bottom: 6, left: 6, borderBottomWidth: 2, borderLeftWidth: 2 },
  pinBR: { bottom: 6, right: 6, borderBottomWidth: 2, borderRightWidth: 2 },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 4,
  },
  brandMark: {
    width: 52,
    height: 52,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    alignItems: "center",
    justifyContent: "center",
  },
  brandCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  subtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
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
  secondaryButton: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  pressed: {
    opacity: 0.82,
  },
  secondaryButtonText: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.mutedOnLight,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
  },
  linkText: {
    color: tokens.colors.surfaces.meadowDeep,
    fontWeight: "700",
  },
});
