import { type ReactNode, useMemo, useRef } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  View,
} from "react-native";

import { tokens } from "../src/theme/tokens";

interface DraggableExerciseRowProps {
  index: number;
  totalCount: number;
  isDragging: boolean;
  isDropTargetBefore: boolean;
  isDropTargetAfter: boolean;
  disabled?: boolean;
  onDragStart: (index: number) => void;
  onDragHover: (targetIndex: number) => void;
  onDragEnd: (fromIndex: number, toIndex: number) => void;
  onDragCancel: () => void;
  children: ReactNode;
}

const DEFAULT_ROW_HEIGHT = 72;

export function DraggableExerciseRow({
  index,
  totalCount,
  isDragging,
  isDropTargetBefore,
  isDropTargetAfter,
  disabled = false,
  onDragStart,
  onDragHover,
  onDragEnd,
  onDragCancel,
  children,
}: DraggableExerciseRowProps) {
  const translateY = useRef(new Animated.Value(0)).current;
  const rowHeightRef = useRef(DEFAULT_ROW_HEIGHT);
  const startIndexRef = useRef(index);
  const targetIndexRef = useRef(index);

  // Keep latest callbacks in refs so PanResponder never uses stale closures
  const propsRef = useRef({
    index,
    totalCount,
    disabled,
    onDragStart,
    onDragHover,
    onDragEnd,
    onDragCancel,
  });
  propsRef.current = {
    index,
    totalCount,
    disabled,
    onDragStart,
    onDragHover,
    onDragEnd,
    onDragCancel,
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !propsRef.current.disabled,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !propsRef.current.disabled && Math.abs(gesture.dy) > 2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startIndexRef.current = propsRef.current.index;
          targetIndexRef.current = propsRef.current.index;
          translateY.setValue(0);
          propsRef.current.onDragStart(propsRef.current.index);
        },
        onPanResponderMove: (_, gesture) => {
          translateY.setValue(gesture.dy);
          const step = Math.max(48, rowHeightRef.current);
          const rawTarget = startIndexRef.current + Math.round(gesture.dy / step);
          const clamped = Math.max(
            0,
            Math.min(propsRef.current.totalCount - 1, rawTarget)
          );
          if (clamped !== targetIndexRef.current) {
            targetIndexRef.current = clamped;
            propsRef.current.onDragHover(clamped);
          }
        },
        onPanResponderRelease: () => {
          const from = startIndexRef.current;
          const to = targetIndexRef.current;
          translateY.setValue(0);
          propsRef.current.onDragEnd(from, to);
        },
        onPanResponderTerminate: () => {
          translateY.setValue(0);
          propsRef.current.onDragCancel();
        },
      }),
    [translateY]
  );

  return (
    <View
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        if (h > 30) {
          rowHeightRef.current = h;
        }
      }}
      style={[styles.outer, isDragging && styles.outerDragging]}
    >
      {isDropTargetBefore ? <View style={styles.dropIndicator} /> : null}

      <Animated.View
        style={[
          styles.rowWrap,
          isDragging && styles.rowDragging,
          { transform: [{ translateY }] },
        ]}
      >
        <View
          {...panResponder.panHandlers}
          style={[styles.dragHandle, disabled && styles.dragHandleDisabled]}
          accessibilityLabel="Drag to reorder exercise"
        >
          <View style={styles.gripStack} accessibilityElementsHidden>
            <View style={[styles.gripBar, isDragging && styles.gripBarActive]} />
            <View style={[styles.gripBar, isDragging && styles.gripBarActive]} />
            <View style={[styles.gripBar, isDragging && styles.gripBarActive]} />
          </View>
        </View>
        <View style={styles.contentWrap}>{children}</View>
      </Animated.View>

      {isDropTargetAfter ? <View style={styles.dropIndicator} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "relative",
    zIndex: 1,
  },
  outerDragging: {
    zIndex: 30,
  },
  rowWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  rowDragging: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    opacity: 0.96,
  },
  dragHandle: {
    width: 30,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 4,
    ...(Platform.OS === "web" ? ({ cursor: "grab", userSelect: "none" } as object) : {}),
  },
  dragHandleDisabled: {
    opacity: 0.35,
  },
  gripStack: {
    gap: 3,
    alignItems: "center",
  },
  gripBar: {
    width: 14,
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  gripBarActive: {
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  contentWrap: {
    flex: 1,
  },
  dropIndicator: {
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGreen,
    marginVertical: 2,
  },
});
