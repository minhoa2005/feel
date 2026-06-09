import { Avatar } from "@/components/Avatar";
import { ConfirmModal } from "@/components/ConfirmModal";
import { SkeletonCard } from "@/components/Skeleton";
import { useAuthStore, usePostsStore } from "@/lib/store";
import { useTheme, type ThemeMode } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import type { Post } from "@/lib/types";
import { timeAgo, hapticImpact, hapticNotification } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { profile, signOut, session, fetchProfile } = useAuthStore();
  const { posts, loading, fetchPosts } = usePostsStore();
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [newUsername, setNewUsername] = useState(profile?.username ?? "");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  useEffect(() => {
    fetchPosts();
  }, []);

  const myPosts = posts.filter((p) => p.user_id === session?.user?.id);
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
    if (!deleteTarget) return;
    await supabase.from("posts").delete().eq("id", deleteTarget);
    hapticNotification("warning");
    setDeleteTarget(null);
    fetchPosts();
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
        className="flex-1"
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 12 }}>
          <TouchableOpacity onPress={() => router.back()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>Profile</Text>
          <TouchableOpacity onPress={handleSignOut} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.dangerBorder, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View className="items-center px-6 py-6">
          <Avatar username={username} size={72} />

          {editing ? (
            <View style={{ marginTop: 16, width: "100%", maxWidth: 260 }}>
              <TextInput
                value={newUsername}
                onChangeText={setNewUsername}
                style={{ backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, textAlign: "center", fontSize: 18, fontWeight: "600", borderWidth: 1, borderColor: colors.border, color: colors.text }}
                autoFocus
              />
              <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
                <TouchableOpacity
                  onPress={() => setEditing(false)}
                  style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: "500" }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSaveUsername}
                  disabled={saving}
                  style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: "center" }}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={{ color: "#fff", fontWeight: "500" }}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text, marginTop: 12 }}>
                @{username}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setNewUsername(username);
                  setEditing(true);
                }}
                style={{ marginTop: 8, backgroundColor: colors.surface, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
              >
                <Text style={{ color: colors.primary, fontWeight: "500", fontSize: 14 }}>
                  Edit Profile
                </Text>
              </TouchableOpacity>
            </>
          )}

          <Text style={{ color: colors.textMuted, fontSize: 14, marginTop: 12 }}>
            {myPosts.length} feeling{myPosts.length !== 1 ? "s" : ""} shared
          </Text>
        </View>

        {/* Theme Settings */}
        <View style={{ paddingHorizontal: 24, marginBottom: 16 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: colors.textSecondary, marginBottom: 10 }}>
            Appearance
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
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
                    paddingVertical: 12,
                    borderRadius: 12,
                    backgroundColor: isActive ? colors.primary : colors.surface,
                    borderWidth: 1.5,
                    borderColor: isActive ? colors.primary : colors.border,
                  }}
                >
                  <Ionicons name={icon as any} size={20} color={isActive ? "#fff" : colors.textSecondary} />
                  <Text style={{ fontSize: 12, fontWeight: "600", marginTop: 4, color: isActive ? "#fff" : colors.textSecondary }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Post History */}
        <View style={{ paddingHorizontal: 24, marginBottom: 8 }}>
          <Text style={{ fontSize: 18, fontWeight: "600", color: colors.textSecondary }}>
            Your Feelings
          </Text>
        </View>

        {loading ? (
          <View style={{ paddingHorizontal: 24, gap: 10 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ) : myPosts.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 32, paddingHorizontal: 32 }}>
            <Text style={{ color: colors.textMuted, textAlign: "center" }}>
              No feelings yet. Go share your vibe!
            </Text>
          </View>
        ) : (
          <FlatList
            data={myPosts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            renderItem={({ item }) => (
              <PostHistoryCard post={item} onDelete={handleDeletePost} />
            )}
          />
        )}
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

  return (
    <View
      style={{
        backgroundColor: bgColor,
        borderRadius: 16,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{ color: "#fff", fontSize: 16, fontWeight: "600" }}
          numberOfLines={2}
        >
          {post.caption}
        </Text>
        <Text
          style={{
            color: "rgba(255,255,255,0.45)",
            fontSize: 12,
            marginTop: 6,
          }}
        >
          {timeAgo(post.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => onDelete(post.id)}
        style={{
          backgroundColor: "rgba(255,255,255,0.15)",
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          marginLeft: 12,
        }}
      >
        <Ionicons
          name="trash-outline"
          size={18}
          color="rgba(255,255,255,0.7)"
        />
      </TouchableOpacity>
    </View>
  );
}
