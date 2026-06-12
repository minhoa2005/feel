import { useState } from "react";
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

export default function RegisterScreen() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const signUp = useAuthStore((s) => s.signUp);
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();

  const handleRegister = async () => {
    if (!username || !email || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    setError("");
    const result = await signUp(email, password, username);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else if (!result.hasSession) {
      // Email confirmation is enabled — user needs to verify
      setNeedsVerification(true);
    }
    // If hasSession is true, _layout.tsx auth redirect handles navigation
  };

  if (needsVerification) {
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
        <View style={{ width: metrics.contentWidth, alignItems: "center" }}>
          <Text style={{ fontSize: metrics.font.title, marginBottom: metrics.space.md }}>✉️</Text>
          <Text style={{ fontSize: metrics.font.xl, fontWeight: "700", color: colors.text, textAlign: "center" }}>
            Check your email
          </Text>
          <Text style={{ fontSize: metrics.font.md, color: colors.textMuted, marginTop: metrics.space.xs, textAlign: "center" }}>
            We sent a confirmation link to{"\n"}{email}
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{ marginTop: metrics.space.xxl }}
          >
            <Text style={{ textAlign: "center", color: colors.primary, fontWeight: "600" }}>
              Back to Sign In
            </Text>
          </TouchableOpacity>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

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
          <Text style={{ fontSize: metrics.font.title, fontWeight: "700", color: colors.text }}>Join Feel</Text>
          <Text style={{ fontSize: metrics.font.md, color: colors.textMuted, marginTop: metrics.space.xxs }}>
            create your vibe
          </Text>
        </View>

        {/* Form */}
        <View style={{ gap: metrics.space.md }}>
          <TextInput
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            style={{ backgroundColor: colors.surfaceSecondary, borderRadius: metrics.radius.lg, paddingHorizontal: metrics.space.lg, paddingVertical: metrics.space.md, fontSize: metrics.font.md, color: colors.text }}
            placeholderTextColor={colors.inputPlaceholder}
          />
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{ backgroundColor: colors.surfaceSecondary, borderRadius: metrics.radius.lg, paddingHorizontal: metrics.space.lg, paddingVertical: metrics.space.md, fontSize: metrics.font.md, color: colors.text }}
            placeholderTextColor={colors.inputPlaceholder}
          />
          <View style={{ position: "relative" }}>
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={{ backgroundColor: colors.surfaceSecondary, borderRadius: metrics.radius.lg, paddingHorizontal: metrics.space.lg, paddingRight: metrics.space.xxl + metrics.space.lg, paddingVertical: metrics.space.md, fontSize: metrics.font.md, color: colors.text }}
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
            onPress={handleRegister}
            disabled={loading}
            style={{ backgroundColor: colors.primary, borderRadius: metrics.radius.lg, paddingVertical: metrics.space.md, alignItems: "center", marginTop: metrics.space.xs, opacity: loading ? 0.6 : 1 }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff", fontSize: metrics.font.md, fontWeight: "600" }}>
                Create Account
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Login link */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: metrics.space.xl }}
        >
          <Text style={{ textAlign: "center", color: colors.textMuted }}>
            Already have an account?{" "}
            <Text style={{ color: colors.primary, fontWeight: "600" }}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
