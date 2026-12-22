import { Tabs } from "expo-router";
import { type ComponentProps, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

function GraalTabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  return (
    <View
      style={[
        styles.dock,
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
            ? tokens.colors.text.gralatGold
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
                  tokens.typography.crispPixelText,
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
      tabBar={(props) => <GraalTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <PixelIcon
              name="shield"
              color={
                focused
                  ? tokens.colors.semantic.gralatGold
                  : tokens.colors.text.mutedOnDark
              }
              pixelSize={2}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => (
            <PixelIcon
              name="person"
              color={
                focused
                  ? tokens.colors.semantic.gralatGold
                  : tokens.colors.text.mutedOnDark
              }
              pixelSize={2}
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
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    paddingTop: tokens.spacing.sm + 2,
    paddingHorizontal: tokens.spacing.md,
    ...tokens.elevation.raised2,
  },
  dockTopHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  dockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  tabButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: tokens.radii.pixel,
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  tabButtonRest: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    ...tokens.elevation.flat,
  },
  tabButtonActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    ...tokens.elevation.inset2,
  },
  tabButtonPressed: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    transform: [{ translateY: 2 }],
    ...tokens.elevation.inset1,
  },
  tabButtonFocused: {
    boxShadow: `0px 0px 0px 2px ${tokens.colors.semantic.gralatGold}`,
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
    fontWeight: "700",
  },
  tabLabelRest: {
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  tabLabelActive: {
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
});
