import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import { darkFantasy } from "../../src/theme/darkFantasyTheme";
import { TactilePressable } from "../TactilePressable";
import { OrnamentalFrame } from "./OrnamentalFrame";

export type QuestState = "available" | "in_progress" | "complete" | "rest" | "needs_plan";

interface QuestCardProps {
  questTitle: string;
  dayLabel: string;
  metaText: string;
  xpReward: number;
  state: QuestState;
  actionLabel: string;
  onActionPress: () => void;
}

function getStateLabel(state: QuestState): string {
  switch (state) {
    case "in_progress":
      return "IN PROGRESS";
    case "complete":
      return "SEALED";
    case "rest":
      return "CAMP REST";
    case "needs_plan":
      return "NO CAMPAIGN";
    default:
      return "DAILY QUEST";
  }
}

export function QuestCard({
  questTitle,
  dayLabel,
  metaText,
  xpReward,
  state,
  actionLabel,
  onActionPress,
}: QuestCardProps) {
  const isComplete = state === "complete";
  const isEmberCta = state === "available" || state === "in_progress" || state === "needs_plan";

  return (
    <OrnamentalFrame style={styles.card} goldCorners={!isComplete}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.eyebrow}>
            {dayLabel} · {getStateLabel(state)}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {questTitle}
          </Text>
        </View>

        {isComplete ? (
          <View style={styles.completedSeal}>
            <Ionicons name="checkmark-done" size={14} color={darkFantasy.colors.borderGold} />
            <Text style={styles.completedSealText}>DONE</Text>
          </View>
        ) : xpReward > 0 ? (
          <View style={styles.xpBadge}>
            <Text style={styles.xpBadgeText}>+{xpReward} XP</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.metaText} numberOfLines={2}>
        {metaText}
      </Text>

      <TactilePressable
        style={[styles.ctaButton, isEmberCta ? styles.ctaEmber : styles.ctaBronze]}
        pressedScale={0.975}
        onPress={onActionPress}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
      >
        <Ionicons
          name={
            state === "in_progress" || state === "available"
              ? "flame-outline"
              : state === "complete"
                ? "trophy-outline"
                : "compass-outline"
          }
          size={18}
          color={darkFantasy.colors.textPrimary}
        />
        <Text style={styles.ctaText}>{actionLabel}</Text>
      </TactilePressable>
    </OrnamentalFrame>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: darkFantasy.spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: darkFantasy.spacing.md,
  },
  titleWrap: {
    flex: 1,
    gap: darkFantasy.spacing.xs,
  },
  eyebrow: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.textMuted,
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.lg,
    fontWeight: "700",
    color: darkFantasy.colors.textPrimary,
  },
  xpBadge: {
    paddingHorizontal: darkFantasy.spacing.sm,
    paddingVertical: darkFantasy.spacing.xs,
    backgroundColor: darkFantasy.colors.bgBase,
    borderWidth: 1,
    borderColor: darkFantasy.colors.borderGold,
    borderRadius: darkFantasy.radius.sm,
  },
  xpBadgeText: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.borderGold,
    fontVariant: ["tabular-nums"],
  },
  completedSeal: {
    flexDirection: "row",
    alignItems: "center",
    gap: darkFantasy.spacing.xs,
    paddingHorizontal: darkFantasy.spacing.sm,
    paddingVertical: darkFantasy.spacing.xs,
    backgroundColor: darkFantasy.colors.bgBase,
    borderWidth: 1,
    borderColor: darkFantasy.colors.borderGold,
    borderRadius: darkFantasy.radius.sm,
  },
  completedSealText: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.borderGold,
    letterSpacing: 0.8,
  },
  metaText: {
    fontFamily: darkFantasy.fonts.body,
    fontSize: darkFantasy.type.sm,
    color: darkFantasy.colors.textMuted,
    lineHeight: 20,
  },
  ctaButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: darkFantasy.spacing.sm,
    borderRadius: darkFantasy.radius.md,
    borderWidth: 1,
    paddingHorizontal: darkFantasy.spacing.lg,
  },
  ctaEmber: {
    backgroundColor: darkFantasy.colors.accentEmber,
    borderColor: darkFantasy.colors.borderGold,
  },
  ctaBronze: {
    backgroundColor: darkFantasy.colors.bgBase,
    borderColor: darkFantasy.colors.borderBronze,
  },
  ctaText: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.sm,
    fontWeight: "700",
    color: darkFantasy.colors.textPrimary,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});
