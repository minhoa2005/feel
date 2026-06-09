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
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Skeleton width={40} height={40} borderRadius={20} />
      <Skeleton
        width={120}
        height={16}
        borderRadius={8}
        style={{ marginLeft: 12 }}
      />
      <View style={{ flex: 1 }} />
      <Skeleton width={60} height={32} borderRadius={10} />
    </View>
  );
}

export function SkeletonCard() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1 }}>
        <Skeleton width="80%" height={16} borderRadius={8} />
        <Skeleton
          width="40%"
          height={12}
          borderRadius={6}
          style={{ marginTop: 8 }}
        />
      </View>
      <Skeleton
        width={36}
        height={36}
        borderRadius={18}
        style={{ marginLeft: 12 }}
      />
    </View>
  );
}
