import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AdventurerGuildCard } from "../../components/graal/AdventurerGuildCard";
import { OakButton } from "../../components/graal/GraalControls";
import { GraalDivider } from "../../components/graal/GraalSurfaces";
import { PixelIcon, type PixelIconName } from "../../components/graal/PixelArt";
import {
  QuestBoardEmptyRest,
  QuestBoardFrame,
  QuestScroll,
} from "../../components/graal/QuestBoard";
import {
  WeeklyRealmMap,
  type WeeklyRealmStop,
} from "../../components/graal/WeeklyRealmMap";
import { tokens } from "../../src/theme/tokens";

type QuestPreviewState = "ready" | "in_progress" | "complete" | "rest";

interface QuestData {
  dayLabel: string;
  title: string;
  summary: string;
  xpReward: number;
  statusLabel: string;
  statusColor: string;
  icon: PixelIconName;
  ctaLabel: string;
  ctaIcon: PixelIconName;
}

const QUEST_STATES: Record<QuestPreviewState, QuestData> = {
  ready: {
    dayLabel: "Wednesday",
    title: "LEGS + ABS",
    summary: "8 exercises, 24 sets, about 72 minutes.",
    xpReward: 290,
    statusLabel: "Ready",
    statusColor: tokens.colors.semantic.gralatGold,
    icon: "sword",
    ctaLabel: "Start LEGS + ABS",
    ctaIcon: "play",
  },
  in_progress: {
    dayLabel: "Wednesday",
    title: "LEGS + ABS",
    summary: "Your active session is waiting to be finished.",
    xpReward: 290,
    statusLabel: "In progress",
    statusColor: tokens.colors.semantic.gralatGold,
    icon: "sword",
    ctaLabel: "Resume workout",
    ctaIcon: "play",
  },
  complete: {
    dayLabel: "Wednesday",
    title: "LEGS + ABS",
    summary: "24 sets logged in 68 minutes today.",
    xpReward: 290,
    statusLabel: "Completed",
    statusColor: tokens.colors.semantic.gralatGreenLight,
    icon: "trophy",
    ctaLabel: "View progress",
    ctaIcon: "trophy",
  },
  rest: {
    dayLabel: "Sunday",
    title: "Rest day",
    summary: "Upper/Lower schedules today for recovery. Your streak stays intact.",
    xpReward: 0,
    statusLabel: "Recovery",
    statusColor: tokens.colors.semantic.pondBlueLight,
    icon: "moon",
    ctaLabel: "Manage plan",
    ctaIcon: "calendar",
  },
};

const SAMPLE_REALM_STOPS: WeeklyRealmStop[] = [
  { dayIndex: 0, short: "S", full: "Sunday", isWorkout: false, isCompleted: false, isToday: false },
  { dayIndex: 1, short: "M", full: "Monday", isWorkout: true, isCompleted: true, isToday: false },
  { dayIndex: 2, short: "T", full: "Tuesday", isWorkout: true, isCompleted: true, isToday: false },
  { dayIndex: 3, short: "W", full: "Wednesday", isWorkout: true, isCompleted: false, isToday: true },
  { dayIndex: 4, short: "T", full: "Thursday", isWorkout: true, isCompleted: false, isToday: false },
  { dayIndex: 5, short: "F", full: "Friday", isWorkout: true, isCompleted: false, isToday: false },
  { dayIndex: 6, short: "S", full: "Saturday", isWorkout: false, isCompleted: false, isToday: false },
];

function PreviewBoardBlock({
  state,
  data,
  level = 5,
  questSymbol = "questExclaim",
}: {
  state: QuestPreviewState;
  data: QuestData;
  level?: number;
  questSymbol?: PixelIconName;
}) {
  const isComplete = state === "complete";
  const isRest = state === "rest";

  const statusBadge = (
    <View style={styles.statusChip}>
      {isComplete ? (
        <PixelIcon name="check" pixelSize={2} />
      ) : isRest ? (
        <PixelIcon
          name="moon"
          color={tokens.colors.semantic.pondBlueLight}
          pixelSize={2}
        />
      ) : (
        <PixelIcon
          name="play"
          color={tokens.colors.semantic.gralatGold}
          pixelSize={2}
        />
      )}
      <Text style={[styles.statusChipText, { color: data.statusColor }]}>
        {data.statusLabel}
      </Text>
    </View>
  );

  return (
    <QuestBoardFrame statusBadge={statusBadge} empty={isRest}>
      {isRest ? (
        <QuestBoardEmptyRest
          actionLabel={data.ctaLabel}
          onActionPress={() => {}}
        />
      ) : (
        <QuestScroll
          dayLabel={data.dayLabel}
          title={data.title}
          summary={data.summary}
          xpReward={data.xpReward}
          level={level}
          isComplete={isComplete}
          questSymbol={questSymbol}
          emblemIcon={data.icon}
          emblemColor={data.statusColor}
          actionLabel={data.ctaLabel}
          actionIcon={data.ctaIcon}
          onActionPress={() => {}}
        />
      )}
    </QuestBoardFrame>
  );
}

export default function DevPreviewScreen() {
  const [activeState, setActiveState] = useState<QuestPreviewState>("ready");
  const currentData = QUEST_STATES[activeState];

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        testID="preview-ready"
      >
        <View style={styles.workbenchHeader}>
          <Text style={[styles.workbenchTitle, tokens.typography.crispPixelText]}>
            UI Preview Workbench
          </Text>
          <Text style={styles.workbenchSub}>
            Live production Guild Card, Quest Board &amp; Realm Map at 360dp
          </Text>

          <View style={styles.stateRow}>
            {(["ready", "in_progress", "complete", "rest"] as QuestPreviewState[]).map(
              (st) => (
                <OakButton
                  key={st}
                  label={st === "in_progress" ? "Active" : st}
                  variant="secondary"
                  selected={activeState === st}
                  onPress={() => setActiveState(st)}
                  style={styles.stateBtn}
                />
              )
            )}
          </View>
        </View>

        <GraalDivider gem />

        <View testID="preview-card-guild-id-card" style={styles.captureFrame}>
          <AdventurerGuildCard
            name="ANIME MO"
            initials="AM"
            planName="GODLY PPL"
            level={6}
            streak={2}
            totalWorkouts={6}
            totalSets={110}
            xpIntoLevel={430}
            xpForNextLevel={650}
            levelProgress={430 / 650}
            onPress={() => {}}
          />
        </View>

        <GraalDivider />

        <View testID="preview-card-weekly-world-map" style={styles.captureFrame}>
          <WeeklyRealmMap trainingDays={5} stops={SAMPLE_REALM_STOPS} />
        </View>

        <GraalDivider />

        <View testID="preview-card-quest-board-active" style={styles.captureFrame}>
          <PreviewBoardBlock
            state={activeState}
            data={currentData}
            questSymbol="questExclaim"
          />
        </View>

        <GraalDivider />

        <View testID="preview-card-quest-board-complete" style={styles.captureFrame}>
          <PreviewBoardBlock state="complete" data={QUEST_STATES.complete} />
        </View>

        <GraalDivider />

        <View testID="preview-card-quest-board-rest" style={styles.captureFrame}>
          <PreviewBoardBlock state="rest" data={QUEST_STATES.rest} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  scroll: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  content: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl,
  },
  workbenchHeader: {
    gap: tokens.spacing.sm,
  },
  workbenchTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    lineHeight: tokens.typography.roles.display.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  workbenchSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  stateRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.xs,
  },
  stateBtn: {
    flexGrow: 1,
    minWidth: 76,
  },
  captureFrame: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    paddingVertical: tokens.spacing.xs,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
    ...tokens.elevation.flat,
  },
  statusChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
  },
});
