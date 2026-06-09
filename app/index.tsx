import { View, ActivityIndicator } from "react-native";
import { useTheme } from "@/lib/theme";

// Splash/loading screen — auth redirect is handled by _layout.tsx
export default function IndexScreen() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}
