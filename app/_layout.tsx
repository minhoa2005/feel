import { useEffect } from "react";
import { useFonts } from "expo-font";
import { Stack, router, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { View } from "react-native";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/lib/store";
import { ThemeProvider, useTheme } from "@/lib/theme";
import "../global.css";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <ThemeProvider>
      <RootLayoutInner />
    </ThemeProvider>
  );
}

function RootLayoutInner() {
  const [loaded, fontError] = useFonts({
    SpaceMono: require("../assets/fonts/SpaceMono-Regular.ttf"),
  });

  const { session, loading, setSession, setLoading, fetchProfile } = useAuthStore();
  const segments = useSegments();
  const { isDark, colors } = useTheme();

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  // Auth initialization with error handling
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        if (session) fetchProfile();
      })
      .catch((err) => {
        console.warn("Failed to restore session:", err);
      })
      .finally(() => {
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile();
    });

    return () => subscription.unsubscribe();
  }, []);

  // Centralized auth redirect — single source of truth
  // Gate on `loaded` so the Stack navigator is mounted before we call router.replace()
  useEffect(() => {
    if (loading || !loaded) return;

    const inAuthGroup = segments[0] === "(auth)";
    const inUserGroup = segments[0] === "user";

    if (!session && !inAuthGroup) {
      // Not logged in → go to login
      router.replace("/(auth)/login");
    } else if (session && !inUserGroup) {
      // Logged in but not on a user screen → go to home
      router.replace("/user/home");
    }

    // Hide splash only after the redirect has been issued
    SplashScreen.hideAsync();
  }, [session, loading, loaded, segments]);

  if (!loaded || loading) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: colors.background }} className={isDark ? "dark" : ""}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
    </GestureHandlerRootView>
  );
}
