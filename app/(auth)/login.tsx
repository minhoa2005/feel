import { useState, useRef } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { useResponsiveMetrics } from "@/lib/responsive";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const signIn = useAuthStore((s) => s.signIn);
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const passwordRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }
    setLoading(true);
    setError("");
    const result = await signIn(email, password);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    }
    // Navigation handled by _layout.tsx auth redirect
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: metrics.pagePadding,
          paddingVertical: metrics.space.xxl,
        }}
      >
      <View style={{ width: metrics.contentWidth }}>
        {/* Logo */}
        <View style={{ alignItems: "center", marginBottom: metrics.space.xxl }}>
          <Text style={{ fontSize: metrics.font.title, fontWeight: "700", color: colors.text }}>Feel</Text>
          <Text style={{ fontSize: metrics.font.md, color: colors.textMuted, marginTop: metrics.space.xxs }}>
            share your vibe, feel the world
          </Text>
        </View>

        {/* Form */}
        <View style={{ gap: metrics.space.md }}>
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            returnKeyType="next"
            editable={!loading}
            onSubmitEditing={() => passwordRef.current?.focus()}
            style={{ backgroundColor: colors.surface, borderRadius: metrics.radius.lg, paddingHorizontal: metrics.space.lg, paddingVertical: metrics.space.md, fontSize: metrics.font.md, color: colors.text, borderWidth: 1, borderColor: colors.border, opacity: loading ? 0.5 : 1 }}
            placeholderTextColor={colors.inputPlaceholder}
          />
          <View style={{ position: "relative" }}>
            <TextInput
              ref={passwordRef}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              editable={!loading}
              onSubmitEditing={handleLogin}
              style={{ backgroundColor: colors.surface, borderRadius: metrics.radius.lg, paddingHorizontal: metrics.space.lg, paddingRight: metrics.space.xxl + metrics.space.lg, paddingVertical: metrics.space.md, fontSize: metrics.font.md, color: colors.text, borderWidth: 1, borderColor: colors.border, opacity: loading ? 0.5 : 1 }}
              placeholderTextColor={colors.inputPlaceholder}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={{ position: "absolute", right: metrics.space.md, top: 0, bottom: 0, justifyContent: "center" }}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={metrics.font.xl}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          {error ? (
            <Text style={{ color: colors.danger, fontSize: metrics.font.sm, textAlign: "center" }}>{error}</Text>
          ) : null}

          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            style={{ backgroundColor: colors.primary, borderRadius: metrics.radius.lg, paddingVertical: metrics.space.md, alignItems: "center", marginTop: metrics.space.xs, opacity: loading ? 0.7 : 1, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 }}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff", fontSize: metrics.font.md, fontWeight: "600" }}>
                Sign In
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Register link */}
        <TouchableOpacity
          onPress={() => router.push("/(auth)/register")}
          style={{ marginTop: metrics.space.xl }}
        >
          <Text style={{ textAlign: "center", color: colors.textMuted }}>
            Don't have an account?{" "}
            <Text style={{ color: colors.primary, fontWeight: "600" }}>Sign Up</Text>
          </Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
