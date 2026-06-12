import { useEffect } from "react";
import { View, type ViewStyle } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolateColor,
} from "react-native-reanimated";
import { useTheme } from "@/lib/theme";
import { useResponsiveMetrics } from "@/lib/responsive";

interface SkeletonProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width, height, borderRadius = 8, style }: SkeletonProps) {
  const { colors } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1000 }),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [colors.border, colors.surfaceSecondary]
    ),
  }));

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function SkeletonRow() {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.md,
        padding: metrics.space.sm,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Skeleton width={metrics.iconButton} height={metrics.iconButton} borderRadius={metrics.iconButton / 2} />
      <Skeleton
        width="35%"
        height={metrics.font.md}
        borderRadius={metrics.radius.sm}
        style={{ marginLeft: metrics.space.sm }}
      />
      <View style={{ flex: 1 }} />
      <Skeleton width={metrics.iconButton * 1.5} height={metrics.iconButton * 0.8} borderRadius={metrics.radius.sm} />
    </View>
  );
}

export function SkeletonCard() {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.lg,
        padding: metrics.space.md,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1 }}>
        <Skeleton width="80%" height={metrics.font.md} borderRadius={metrics.radius.sm} />
        <Skeleton
          width="40%"
          height={metrics.font.xs}
          borderRadius={metrics.radius.sm}
          style={{ marginTop: metrics.space.xs }}
        />
      </View>
      <Skeleton
        width={metrics.iconButton * 0.9}
        height={metrics.iconButton * 0.9}
        borderRadius={(metrics.iconButton * 0.9) / 2}
        style={{ marginLeft: metrics.space.sm }}
      />
    </View>
  );
}
