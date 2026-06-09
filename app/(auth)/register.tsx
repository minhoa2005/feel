import { useState } from "react";
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";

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
        <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 32, alignItems: "center" }}>
          <Text style={{ fontSize: 32, marginBottom: 16 }}>✉️</Text>
          <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text, textAlign: "center" }}>
            Check your email
          </Text>
          <Text style={{ fontSize: 16, color: colors.textMuted, marginTop: 8, textAlign: "center" }}>
            We sent a confirmation link to{"\n"}{email}
          </Text>
          <TouchableOpacity
            onPress={() => router.back()}
            style={{ marginTop: 32 }}
          >
            <Text style={{ textAlign: "center", color: colors.primary, fontWeight: "600" }}>
              Back to Sign In
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 32 }}>
        {/* Logo */}
        <View style={{ alignItems: "center", marginBottom: 48 }}>
          <Text style={{ fontSize: 32, fontWeight: "700", color: colors.text }}>Join Feel</Text>
          <Text style={{ fontSize: 16, color: colors.textMuted, marginTop: 4 }}>
            create your vibe
          </Text>
        </View>

        {/* Form */}
        <View style={{ gap: 16 }}>
          <TextInput
            placeholder="Username"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            style={{ backgroundColor: colors.surfaceSecondary, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, fontSize: 16, color: colors.text }}
            placeholderTextColor={colors.inputPlaceholder}
          />
          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            style={{ backgroundColor: colors.surfaceSecondary, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, fontSize: 16, color: colors.text }}
            placeholderTextColor={colors.inputPlaceholder}
          />
          <View style={{ position: "relative" }}>
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              style={{ backgroundColor: colors.surfaceSecondary, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 16, fontSize: 16, color: colors.text }}
              placeholderTextColor={colors.inputPlaceholder}
            />
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={{ position: "absolute", right: 16, top: 14 }}
            >
              <Ionicons
                name={showPassword ? "eye-off-outline" : "eye-outline"}
                size={22}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          {error ? (
            <Text style={{ color: colors.danger, fontSize: 14, textAlign: "center" }}>{error}</Text>
          ) : null}

          <TouchableOpacity
            onPress={handleRegister}
            disabled={loading}
            style={{ backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 16, alignItems: "center", marginTop: 8, opacity: loading ? 0.6 : 1 }}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}>
                Create Account
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Login link */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ marginTop: 24 }}
        >
          <Text style={{ textAlign: "center", color: colors.textMuted }}>
            Already have an account?{" "}
            <Text style={{ color: colors.primary, fontWeight: "600" }}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}
