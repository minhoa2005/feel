import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { useResponsiveMetrics } from "@/lib/responsive";

export default function NotFoundScreen() {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: metrics.pagePadding, backgroundColor: colors.background }}>
        <View style={{ width: metrics.contentWidth, alignItems: "center" }}>
        <Text style={{ fontSize: metrics.font.lg, fontWeight: "700", color: colors.text, textAlign: "center" }}>This screen doesn't exist.</Text>
        <Link href="/user/home" style={{ marginTop: metrics.space.md }}>
          <Text style={{ color: colors.primary, fontSize: metrics.font.md }}>Go to home screen</Text>
        </Link>
        </View>
      </View>
    </>
  );
}
