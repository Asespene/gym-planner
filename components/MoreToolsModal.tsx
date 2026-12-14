import { Ionicons } from "@expo/vector-icons";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  CHARACTER_TOOLS,
  CharacterToolId,
} from "../src/modules/tools/registry";
import { theme } from "../src/theme/theme";

interface MoreToolsModalProps {
  visible: boolean;
  toolOrder: CharacterToolId[];
  onClose: () => void;
  onSelectTool: (toolId: CharacterToolId) => void;
}

export function MoreToolsModal({
  visible,
  toolOrder,
  onClose,
  onSelectTool,
}: MoreToolsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close tools menu"
        />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>More Tools</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeButton}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Close More Tools"
            >
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          >
            {toolOrder.map((toolId) => {
              const tool = CHARACTER_TOOLS[toolId];
              return (
                <TouchableOpacity
                  key={tool.id}
                  style={styles.gridItem}
                  activeOpacity={0.72}
                  onPress={() => onSelectTool(tool.id)}
                  accessibilityRole="button"
                  accessibilityLabel={tool.modalLabel}
                >
                  <View style={styles.iconWrap}>
                    <Ionicons
                      name={tool.modalIcon}
                      size={26}
                      color={theme.colors.textPrimary}
                    />
                  </View>
                  <Text style={styles.label} numberOfLines={2}>
                    {tool.modalLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingBottom: 32,
    paddingHorizontal: 16,
    maxHeight: "72%",
    boxShadow: "0px -8px 24px rgba(15, 23, 42, 0.14)",
    elevation: 12,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: "#cbd5e1",
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingBottom: 8,
  },
  gridItem: {
    width: "33.3333%",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
});
