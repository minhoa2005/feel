import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";
import { useTheme } from "@/lib/theme";

export default function NotFoundScreen() {
  const { colors } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title: "Oops!" }} />
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 20, backgroundColor: colors.background }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text }}>This screen doesn't exist.</Text>
        <Link href="/user/home" style={{ marginTop: 16 }}>
          <Text style={{ color: colors.primary, fontSize: 16 }}>Go to home screen</Text>
        </Link>
      </View>
    </>
  );
}
