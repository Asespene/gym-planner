import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { theme } from "../../src/theme/theme";

export default function TabsLayout() {
  return (
    <Tabs
        screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.accentDark,
            tabBarInactiveTintColor: theme.colors.textSecondary,
            tabBarActiveBackgroundColor: theme.colors.surfaceTint,
            tabBarItemStyle: {
                borderRadius: 26,
                overflow: "hidden",
                marginHorizontal: 5,
                marginVertical: 5,
            },
            tabBarLabelStyle: {
                fontSize: 11,
                fontWeight: "700",
                marginBottom: 2,
            },
            tabBarStyle: {
                position: "absolute",
                left: 24,
                right: 24,
                bottom: Platform.OS === "ios" ? 24 : 18,
                height: 64,
                borderRadius: 32,
                overflow: "hidden",
                borderTopWidth: 0,
                borderWidth: 1,
                borderColor: "rgba(15, 23, 42, 0.08)",
                backgroundColor: theme.colors.surface,
                paddingHorizontal: 4,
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
