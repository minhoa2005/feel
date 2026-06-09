import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { useAuthStore } from "@/lib/store";

export default function UserLayout() {
  const { session, loading } = useAuthStore();

  useEffect(() => {
    // Defensive guard: if no session and auth is done loading, redirect
    if (!loading && !session) {
      router.replace("/(auth)/login");
    }
  }, [session, loading]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
