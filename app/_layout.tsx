import { Stack, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { theme } from "../src/theme/theme";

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
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.bg },
          headerShadowVisible: false,
          animation: "slide_from_right",
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: {
            fontWeight: "700",
            fontSize: 17,
            color: theme.colors.textPrimary,
          },
          headerShown: false,
        }}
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
          }}
        />

        <Stack.Screen
          name="characters/[id]/history"
          options={{
            title: "Workout History",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="characters/[id]/progress"
          options={{
            title: "Progress & PRs",
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="characters/[id]/nutrition"
          options={{
            title: "Nutrition Tracker",
            headerShown: true,
            headerBackTitle: "Back",
          }}
        />

        <Stack.Screen
          name="characters/create_workout_plan"
          options={{
            title: "Create Workout Plan",
            headerShown: true,
            headerBackTitle: "Back",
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
  return (
    <AuthProvider>
      <RouteGuard />
    </AuthProvider>
  );
}
