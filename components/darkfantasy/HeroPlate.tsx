import { Ionicons } from "@expo/vector-icons";
import { Image, StyleSheet, Text, View } from "react-native";

import { darkFantasy } from "../../src/theme/darkFantasyTheme";
import { TactilePressable } from "../TactilePressable";
import { DiamondDivider, OrnamentalFrame } from "./OrnamentalFrame";
import { XPBar } from "./XPBar";

interface HeroPlateProps {
  name: string;
  initials: string;
  imageUrl?: string | null;
  rankTitle: string;
  classLabel: string;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgress: number;
  streak: number;
  totalWorkouts: number;
  totalSets: number;
  onPress: () => void;
  onLongPress?: () => void;
}

export function HeroPlate({
  name,
  initials,
  imageUrl,
  rankTitle,
  classLabel,
  level,
  xpIntoLevel,
  xpForNextLevel,
  levelProgress,
  streak,
  totalWorkouts,
  totalSets,
  onPress,
  onLongPress,
}: HeroPlateProps) {
  return (
    <TactilePressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={`Open ${name} character sheet`}
    >
      <OrnamentalFrame style={styles.plate} goldCorners>
        {/* Top Hero Row: Framed Portrait + Identity + Level Plate */}
        <View style={styles.topRow}>
          <View style={styles.portraitFrame}>
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={styles.portraitImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.portraitEmblem}>
                <Ionicons
                  name="shield-outline"
                  size={16}
                  color={darkFantasy.colors.borderGold}
                />
                <Text style={styles.portraitInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.levelPlate}>
              <Text style={styles.levelPlateText}>LV {level}</Text>
            </View>
          </View>

          <View style={styles.identity}>
            <Text style={styles.classEyebrow} numberOfLines={1}>
              {rankTitle} · {classLabel}
            </Text>
            <Text style={styles.heroName} numberOfLines={1}>
              {name}
            </Text>
            <View style={styles.sheetLinkRow}>
              <Text style={styles.sheetLinkText}>Inspect Hero Sheet</Text>
              <Ionicons
                name="chevron-forward"
                size={14}
                color={darkFantasy.colors.borderGold}
              />
            </View>
          </View>
        </View>

        <XPBar
          level={level}
          xpIntoLevel={xpIntoLevel}
          xpForNextLevel={xpForNextLevel}
          progress={levelProgress}
        />

        <DiamondDivider />

        {/* 3 Key Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{totalWorkouts}</Text>
            <Text style={styles.statLabel}>Quests</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{totalSets}</Text>
            <Text style={styles.statLabel}>Sets</Text>
          </View>
        </View>
      </OrnamentalFrame>
    </TactilePressable>
  );
}

const styles = StyleSheet.create({
  plate: {
    gap: darkFantasy.spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: darkFantasy.spacing.lg,
  },
  portraitFrame: {
    width: 72,
    height: 84,
    backgroundColor: darkFantasy.colors.bgBase,
    borderWidth: 1,
    borderColor: darkFantasy.colors.borderGold,
    borderRadius: darkFantasy.radius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  portraitImage: {
    width: "100%",
    height: "100%",
  },
  portraitEmblem: {
    alignItems: "center",
    justifyContent: "center",
    gap: darkFantasy.spacing.xs,
    paddingBottom: darkFantasy.spacing.md,
  },
  portraitInitials: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.lg,
    fontWeight: "700",
    color: darkFantasy.colors.textPrimary,
    letterSpacing: 1,
  },
  levelPlate: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: darkFantasy.colors.bgPanel,
    borderTopWidth: 1,
    borderTopColor: darkFantasy.colors.borderGold,
    paddingVertical: 2,
    alignItems: "center",
  },
  levelPlateText: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.borderGold,
    letterSpacing: 0.8,
    fontVariant: ["tabular-nums"],
  },
  identity: {
    flex: 1,
    minWidth: 0,
    gap: darkFantasy.spacing.xs,
  },
  classEyebrow: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.borderGold,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  heroName: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xl,
    fontWeight: "700",
    color: darkFantasy.colors.textPrimary,
    lineHeight: 32,
  },
  sheetLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: darkFantasy.spacing.xs,
  },
  sheetLinkText: {
    fontFamily: darkFantasy.fonts.body,
    fontSize: darkFantasy.type.xs,
    fontWeight: "600",
    color: darkFantasy.colors.textMuted,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    gap: darkFantasy.spacing.xs,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: darkFantasy.colors.borderBronze,
    opacity: 0.4,
  },
  statValue: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.lg,
    fontWeight: "700",
    color: darkFantasy.colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
});
