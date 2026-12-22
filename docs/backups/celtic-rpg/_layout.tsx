import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { type ComponentProps, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tokens } from "../../src/theme/tokens";

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

function CelticTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  return (
    <View
      style={[
        styles.dock,
        tokens.gradients.stoneBar,
        { paddingBottom: Math.max(insets.bottom, tokens.spacing.sm) },
      ]}
    >
      <View style={styles.dockTopHighlight} />
      <View style={styles.dockRow}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const label =
            typeof options.title === "string" ? options.title : route.name;

          const iconColor = isFocused
            ? tokens.colors.semantic.goldFocus
            : tokens.colors.text.mutedOnDark;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          const iconNode = options.tabBarIcon
            ? options.tabBarIcon({
                focused: isFocused,
                color: iconColor,
                size: 20,
              })
            : null;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              onFocus={() => setFocusedKey(route.key)}
              onBlur={() =>
                setFocusedKey((curr) => (curr === route.key ? null : curr))
              }
              style={({ pressed }) => [
                styles.tabButton,
                isFocused ? styles.tabButtonActive : styles.tabButtonRest,
                pressed && !isFocused && styles.tabButtonPressed,
                focusedKey === route.key && styles.tabButtonFocused,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              <View style={styles.iconWrap}>{iconNode}</View>
              <Text
                style={[
                  styles.tabLabel,
                  isFocused ? styles.tabLabelActive : styles.tabLabelRest,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CelticTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons
              name={focused ? "shield" : "shield-outline"}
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
          tabBarIcon: ({ color, focused, size }) => (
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

const styles = StyleSheet.create({
  dock: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.bronzeMid,
    paddingTop: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    ...tokens.elevation.raised2,
  },
  dockTopHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: tokens.colors.metals.goldHighlight40,
  },
  dockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  tabButton: {
    flex: 1,
    minHeight: 54,
    borderRadius: tokens.radii.md,
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabButtonRest: {
    backgroundColor: tokens.colors.surfaces.wellRaised,
    borderWidth: tokens.borders.frameThinWidth,
    borderTopColor: tokens.colors.metals.bronzeMid,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    ...tokens.elevation.flat,
  },
  tabButtonActive: {
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.metals.gold,
    ...tokens.elevation.inset2,
  },
  tabButtonPressed: {
    backgroundColor: tokens.colors.surfaces.wellBase,
    transform: [{ translateY: 1 }],
    ...tokens.elevation.inset1,
  },
  tabButtonFocused: {
    boxShadow: `0px 0px 0px 2px ${tokens.colors.semantic.goldFocus40}`,
  },
  iconWrap: {
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "600",
  },
  tabLabelRest: {
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  tabLabelActive: {
    color: tokens.colors.semantic.goldFocus,
    ...tokens.typography.textShadows.onDark,
  },
});
