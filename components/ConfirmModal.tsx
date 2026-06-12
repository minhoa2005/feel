import { Modal, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/lib/theme";
import { useResponsiveMetrics } from "@/lib/responsive";

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.overlay,
          justifyContent: "center",
          alignItems: "center",
          padding: metrics.pagePadding,
        }}
      >
        <View
          style={{
            backgroundColor: colors.surface,
            borderRadius: metrics.radius.xl,
            padding: metrics.space.xl,
            width: "100%",
            maxWidth: Math.min(metrics.contentWidth, 340),
            alignItems: "center",
          }}
        >
          {/* Icon */}
          <View
            style={{
              width: metrics.profileAvatar * 0.72,
              height: metrics.profileAvatar * 0.72,
              borderRadius: (metrics.profileAvatar * 0.72) / 2,
              backgroundColor: destructive ? colors.dangerBg : colors.surfaceSecondary,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: metrics.space.md,
            }}
          >
            <Ionicons
              name={destructive ? "trash-outline" : "alert-circle-outline"}
              size={metrics.font.xl}
              color={destructive ? colors.danger : colors.textSecondary}
            />
          </View>

          {/* Title */}
          <Text
            style={{
              fontSize: metrics.font.lg,
              fontWeight: "700",
              color: colors.text,
              marginBottom: metrics.space.xs,
              textAlign: "center",
            }}
          >
            {title}
          </Text>

          {/* Message */}
          <Text
            style={{
              fontSize: metrics.font.sm,
              color: colors.textSecondary,
              textAlign: "center",
              lineHeight: metrics.font.sm + metrics.space.xs,
              marginBottom: metrics.space.xl,
            }}
          >
            {message}
          </Text>

          {/* Buttons */}
          <View style={{ flexDirection: "row", gap: metrics.space.sm, width: "100%" }}>
            <TouchableOpacity
              onPress={onCancel}
              style={{
                flex: 1,
                backgroundColor: colors.surfaceSecondary,
                paddingVertical: metrics.space.sm,
                borderRadius: metrics.radius.md,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: metrics.font.sm, fontWeight: "600", color: colors.textSecondary }}>
                {cancelText}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onConfirm}
              style={{
                flex: 1,
                backgroundColor: destructive ? colors.danger : colors.primary,
                paddingVertical: metrics.space.sm,
                borderRadius: metrics.radius.md,
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: metrics.font.sm, fontWeight: "600", color: "#fff" }}>
                {confirmText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
