import { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { theme } from "../src/theme/theme";

interface BottomSheetProps {
    isPresented: boolean;
    onDismiss: () => void;
    title?: string;
    children: ReactNode;
}

export default function BottomSheetComponent({
    isPresented,
    onDismiss,
    title,
    children,
}: BottomSheetProps) {
    return (
        <Modal
            visible={isPresented}
            transparent
            animationType="slide"
            onRequestClose={onDismiss}
        >
            <View style={styles.overlay}>
                <Pressable style={styles.backdrop} onPress={onDismiss} />
                <View style={styles.sheet}>
                    <View style={styles.handle} />

                    {title ? (
                        <View style={styles.header}>
                            <Text style={styles.title}>{title}</Text>
                        </View>
                    ) : null}

                    <View style={styles.content}>{children}</View>

                    <View style={styles.footer}>
                        <TouchableOpacity
                            style={styles.cancelButton}
                            activeOpacity={0.78}
                            onPress={onDismiss}
                            accessibilityRole="button"
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(15, 23, 42, 0.45)",
    },
    backdrop: {
        flex: 1,
    },
    sheet: {
        width: "100%",
        maxWidth: 520,
        alignSelf: "center",
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 28,
        borderTopLeftRadius: theme.radii.card,
        borderTopRightRadius: theme.radii.card,
        backgroundColor: theme.colors.surface,
        gap: 12,
        ...theme.shadows.floating,
    },
    handle: {
        alignSelf: "center",
        width: 40,
        height: 4,
        borderRadius: theme.radii.pill,
        backgroundColor: theme.colors.border,
        marginBottom: 4,
    },
    header: {
        alignItems: "center",
        paddingHorizontal: 10,
    },
    title: {
        color: theme.colors.textPrimary,
        fontSize: 18,
        fontWeight: "800",
        lineHeight: 24,
        textAlign: "center",
    },
    content: {
        gap: 10,
        paddingTop: 4,
    },
    footer: {
        paddingTop: 4,
    },
    cancelButton: {
        height: 48,
        borderRadius: theme.radii.pill,
        backgroundColor: theme.colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
    },
    cancelButtonText: {
        color: theme.colors.textSecondary,
        fontSize: 15,
        fontWeight: "700",
    },
});
