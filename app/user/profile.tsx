import { Avatar } from "@/components/Avatar";
import { ConfirmModal } from "@/components/ConfirmModal";
import { SkeletonCard } from "@/components/Skeleton";
import { useAuthStore } from "@/lib/store";
import { useTheme, type ThemeMode } from "@/lib/theme";
import { useResponsiveMetrics } from "@/lib/responsive";
import { supabase } from "@/lib/supabase";
import type { Post } from "@/lib/types";
import { timeAgo, hapticImpact, hapticNotification } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { profile, signOut, session, fetchProfile } = useAuthStore();
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const metrics = useResponsiveMetrics();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState(profile?.username ?? "");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [myPosts, setMyPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    if (!session?.user?.id) return;
    setLoadingPosts(true);
    supabase
      .from("posts")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setMyPosts(data ?? []);
        setLoadingPosts(false);
      });
  }, [session?.user?.id]);
  const username = profile?.username ?? "user";

  const handleSaveUsername = async () => {
    if (!newUsername.trim() || !session?.user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ username: newUsername.trim() })
      .eq("id", session.user.id);
    setSaving(false);
    if (error) {
      Alert.alert("Error", error.message);
    } else {
      hapticNotification("success");
      setEditing(false);
      fetchProfile();
    }
  };

  const handleDeletePost = (postId: string) => {
    setDeleteTarget(postId);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || !session?.user?.id) return;
    await supabase.from("posts").delete().eq("id", deleteTarget);
    hapticNotification("warning");
    setDeleteTarget(null);
    const { data } = await supabase
      .from("posts")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });
    setMyPosts(data ?? []);
  };

  const handleSignOut = async () => {
    hapticImpact("medium");
    await signOut();
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* Cover Background */}
        <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 200, backgroundColor: colors.primary, opacity: 0.1, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 }} />

        <View style={{ width: metrics.contentWidth, minHeight: metrics.topBarHeight, alignSelf: "center", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: metrics.space.sm }}>
          <TouchableOpacity onPress={() => router.back()} style={{ width: metrics.iconButton, height: metrics.iconButton, borderRadius: metrics.iconButton / 2, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="arrow-back" size={metrics.font.xl} color={colors.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: metrics.font.lg, fontWeight: "700", color: colors.text }}>Profile</Text>
          <TouchableOpacity onPress={handleSignOut} style={{ width: metrics.iconButton, height: metrics.iconButton, borderRadius: metrics.iconButton / 2, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.dangerBorder, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="log-out-outline" size={metrics.font.xl} color={colors.danger} />
          </TouchableOpacity>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: metrics.contentWidth,
            alignSelf: "center",
            paddingBottom: metrics.space.xxl,
          }}
        >
        {/* Profile Card */}
        <View style={{ alignItems: "center", paddingVertical: metrics.space.xl }}>
          <Avatar username={username} size={metrics.profileAvatar} />

          {editing ? (
            <View style={{ marginTop: metrics.space.md, width: "100%", maxWidth: metrics.contentWidth * 0.75 }}>
              <TextInput
                value={newUsername}
                onChangeText={setNewUsername}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ backgroundColor: colors.inputBg, borderRadius: metrics.radius.sm, paddingHorizontal: metrics.space.md, paddingVertical: metrics.space.sm, textAlign: "center", fontSize: metrics.font.lg, fontWeight: "600", borderWidth: 1, borderColor: colors.border, color: colors.text }}
                autoFocus
              />
              <View style={{ flexDirection: "row", gap: metrics.space.sm, marginTop: metrics.space.sm }}>
                <TouchableOpacity
                  onPress={() => setEditing(false)}
                  style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: metrics.radius.sm, paddingVertical: metrics.space.sm, alignItems: "center" }}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: "500", fontSize: metrics.font.sm }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSaveUsername}
                  disabled={saving}
                  style={{ flex: 1, backgroundColor: colors.primary, borderRadius: metrics.radius.sm, paddingVertical: metrics.space.sm, alignItems: "center" }}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={{ color: "#fff", fontWeight: "500", fontSize: metrics.font.sm }}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={{ fontSize: metrics.font.xl, fontWeight: "700", color: colors.text, marginTop: metrics.space.sm }}>
                @{username}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setNewUsername(username);
                  setEditing(true);
                }}
                style={{ marginTop: metrics.space.xs, backgroundColor: colors.surface, paddingHorizontal: metrics.space.lg, paddingVertical: metrics.space.xs, borderRadius: metrics.radius.sm, borderWidth: 1, borderColor: colors.border }}
              >
                <Text style={{ color: colors.primary, fontWeight: "500", fontSize: metrics.font.sm }}>
                  Edit Profile
                </Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={{ color: colors.textMuted, fontSize: metrics.font.sm, marginTop: metrics.space.sm }}>
            {myPosts.length} feeling{myPosts.length !== 1 ? "s" : ""} shared
          </Text>
        </View>

        {/* Theme Settings */}
        <View style={{ marginBottom: metrics.space.md }}>
          <Text style={{ fontSize: metrics.font.sm, fontWeight: "600", color: colors.textSecondary, marginBottom: metrics.space.xs }}>
            Appearance
          </Text>
          <View style={{ flexDirection: "row", backgroundColor: colors.surfaceSecondary, borderRadius: metrics.radius.md, padding: 4 }}>
            {(["light", "dark", "system"] as ThemeMode[]).map((mode) => {
              const isActive = themeMode === mode;
              const icon = mode === "light" ? "sunny-outline" : mode === "dark" ? "moon-outline" : "phone-portrait-outline";
              const label = mode.charAt(0).toUpperCase() + mode.slice(1);
              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => { hapticImpact("light"); setThemeMode(mode); }}
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingVertical: metrics.space.sm,
                    borderRadius: metrics.radius.sm - 2,
                    backgroundColor: isActive ? colors.surface : "transparent",
                    shadowColor: isActive ? "#000" : "transparent",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: isActive ? 0.1 : 0,
                    shadowRadius: 4,
                    elevation: isActive ? 2 : 0,
                  }}
                >
                  <Ionicons name={icon as any} size={metrics.font.lg} color={isActive ? colors.text : colors.textMuted} />
                  <Text style={{ fontSize: metrics.font.xs, fontWeight: "600", marginTop: metrics.space.xxs, color: isActive ? colors.text : colors.textMuted }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Post History */}
        <View style={{ marginBottom: metrics.space.xs }}>
          <Text style={{ fontSize: metrics.font.lg, fontWeight: "600", color: colors.textSecondary }}>
            Your Feelings
          </Text>
        </View>

        {loadingPosts ? (
          <View style={{ gap: metrics.space.xs }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : myPosts.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: metrics.space.xxl }}>
            <Text style={{ color: colors.textMuted, textAlign: "center", fontSize: metrics.font.sm }}>
              No feelings yet. Go share your vibe!
            </Text>
          </View>
        ) : (
          <View style={{ gap: metrics.space.xs }}>
            {myPosts.map((item) => (
              <PostHistoryCard key={item.id} post={item} onDelete={handleDeletePost} />
            ))}
          </View>
        )}
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={deleteTarget !== null}
        title="Delete Post"
        message="This feeling will be permanently removed. This action cannot be undone."
        confirmText="Delete"
        cancelText="Keep"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
  );
}

function PostHistoryCard({
  post,
  onDelete,
}: {
  post: Post;
  onDelete: (id: string) => void;
}) {
  const bgColor = post.bg_color || "#6C5CE7";
  const metrics = useResponsiveMetrics();

  return (
    <View
      style={{
        backgroundColor: bgColor,
        borderRadius: metrics.radius.lg,
        padding: metrics.space.md,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{ color: "#fff", fontSize: metrics.font.md, fontWeight: "600" }}
          numberOfLines={2}
        >
          {post.caption}
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.45)",
            fontSize: metrics.font.xs,
            marginTop: metrics.space.xs,
          }}
        >
          {timeAgo(post.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => onDelete(post.id)}
        style={{
          backgroundColor: "rgba(255,255,255,0.15)",
          width: metrics.iconButton * 0.9,
          height: metrics.iconButton * 0.9,
          borderRadius: (metrics.iconButton * 0.9) / 2,
          alignItems: "center",
          justifyContent: "center",
          marginLeft: metrics.space.sm,
        }}
      >
        <Ionicons
          name="trash-outline"
          size={metrics.font.lg}
          color="rgba(255,255,255,0.7)"
        />
      </TouchableOpacity>
    </View>
  );
}
