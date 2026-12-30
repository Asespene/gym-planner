import { Cinzel_700Bold } from "@expo-google-fonts/cinzel";
import { CinzelDecorative_700Bold } from "@expo-google-fonts/cinzel-decorative";
import {
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
} from "@expo-google-fonts/ibm-plex-sans";
import {
  Silkscreen_400Regular,
  Silkscreen_700Bold,
} from "@expo-google-fonts/silkscreen";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { Platform } from "react-native";

import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { tokens } from "../src/theme/tokens";

void SplashScreen.preventAutoHideAsync().catch(() => {});

function RouteGuard() {
  const router = useRouter();

  const { user, isLoadingSession } = useAuth();

  const segments = useSegments();

  //create segments to figure out which part of the app we are in
  const inAuth = segments[0] === "(auth)";
  const inOnboarding = segments[1] === "setUpProfile";
  const inDevPreview = __DEV__ && segments[0] === "dev";

  useEffect(() => {
    if (isLoadingSession || inDevPreview) {
      return;
    }

    if (!user) {
      if (!inAuth || inOnboarding) {
        router.replace("/(auth)/login");
      }
      return;
    }

    if (!user.onboardingCompleted) {
      if (!inOnboarding) {
        router.replace("/(auth)/setUpProfile");
      }
      return;
    }

    if (inAuth) {
      router.replace("/(tabs)");
    }


   
  }, [user, inAuth, router, isLoadingSession, inOnboarding, inDevPreview]);


  return (
    <Stack
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: tokens.colors.surfaces.meadowDeep },
          headerShadowVisible: false,
          animation: route.name.startsWith("characters/[id]/")
            ? "none"
            : "slide_from_right",
          headerTintColor: tokens.colors.text.onDark,
          headerTitleStyle: {
            fontWeight: "700",
            fontSize: 17,
            color: tokens.colors.text.onDark,
          },
          headerShown: false,
        })}
      >
        <Stack.Screen 
          name="(auth)"
        />

        <Stack.Screen 
          name="(tabs)"
        />

        <Stack.Screen
          name="dev/preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/character-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/progress-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/history-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/plan-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/tools-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/profile-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/create-plan-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/stats-options-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/active-workout-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="dev/sprites-preview"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="create-user-plan"
          options={{
            title: "Create your plan",
            headerShown: false,
          }}
        />

        <Stack.Screen 
          name="characters/[id]"
          options={{
            title: "Character Details",
            headerShown: false,
          }}
      />

        <Stack.Screen
          name="characters/[id]/plan"
          options={{
            title: "Workout Plan",
            headerShown: false,
            animation: "none",
          }}
        />

        <Stack.Screen
          name="characters/[id]/history"
          options={{
            title: "Workout History",
            headerShown: false,
            animation: "none",
          }}
        />

        <Stack.Screen
          name="characters/[id]/progress"
          options={{
            title: "Progress & PRs",
            headerShown: false,
            animation: "none",
          }}
        />

        <Stack.Screen
          name="characters/[id]/achievements"
          options={{
            title: "Achievements",
            headerShown: false,
            animation: "none",
          }}
        />

        <Stack.Screen
          name="characters/[id]/nutrition"
          options={{
            title: "Nutrition Tracker",
            headerShown: false,
            animation: "none",
          }}
        />

        <Stack.Screen
          name="characters/create_workout_plan"
          options={{
            title: "Create Workout Plan",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="sessions/active"
          options={{
            headerShown: false,
            title: "Live Workout",
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Silkscreen_400Regular,
    Silkscreen_700Bold,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
    Cinzel_700Bold,
    CinzelDecorative_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (Platform.OS !== "web" && !fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AuthProvider>
      <RouteGuard />
    </AuthProvider>
  );
}
