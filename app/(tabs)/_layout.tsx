import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { theme } from "../../src/theme/theme";

export default function TabsLayout() {
  return (
    <Tabs
        screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.accent,
            tabBarInactiveTintColor: theme.colors.textSecondary,
            tabBarActiveBackgroundColor: theme.colors.surfaceTint,
            tabBarItemStyle: {
                borderRadius: theme.radii.pill,
                marginHorizontal: 6,
                marginVertical: 6,
            },
            tabBarLabelStyle: {
                fontSize: 12,
                fontWeight: "700",
                marginBottom: 2,
            },
            tabBarStyle: {
                position: "absolute",
                left: 24,
                right: 24,
                bottom: Platform.OS === "ios" ? 24 : 18,
                height: 68,
                borderRadius: theme.radii.pill,
                borderTopWidth: 0,
                borderWidth: 1,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                paddingHorizontal: 8,
                ...theme.shadows.floating,
            },
        }}
    >
        <Tabs.Screen 
            name="index"
            options={{
                title: "Home",
                tabBarIcon: ({size, color, focused}) => (
                    <Ionicons 
                        name={focused ? "home" : "home-outline"}
                        color={color}
                        size={size}
                    />
                ),
            }}
        />

        <Tabs.Screen 
            name="profile"
            options={{
                title: "Profile",
                tabBarIcon: ({color, size, focused}) => (
                    <Ionicons 
                        name={focused ? "person" : "person-outline"}
                        color={color}
                        size={size}
                    />
                ),
            }}
        />
    </Tabs>
  );
}
