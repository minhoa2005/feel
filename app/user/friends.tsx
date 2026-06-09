import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Avatar } from "@/components/Avatar";
import { SkeletonRow } from "@/components/Skeleton";
import { useFriendsStore, useAuthStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { timeAgo, hapticImpact, hapticNotification } from "@/lib/utils";
import type { Friendship, Profile } from "@/lib/types";

export default function FriendsScreen() {
  const { session } = useAuthStore();
  const { colors } = useTheme();
  const myId = session?.user?.id;
  const {
    pending,
    searchResults,
    searching,
    loadingPending,
    searchUsers,
    clearSearch,
    fetchPending,
    sendRequest,
    acceptRequest,
    rejectRequest,
  } = useFriendsStore();

  const [query, setQuery] = useState("");
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchPending();
  }, []);

  const handleSearch = useCallback(
    (text: string) => {
      setQuery(text);
      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!text.trim()) {
        clearSearch();
        return;
      }

      debounceRef.current = setTimeout(() => {
        searchUsers(text.trim());
      }, 300);
    },
    [searchUsers, clearSearch]
  );

  const handleSendRequest = async (userId: string) => {
    const { error } = await sendRequest(userId);
    if (!error) {
      hapticNotification("success");
      setSentIds((prev) => new Set(prev).add(userId));
    }
  };

  const handleAccept = async (id: string) => {
    await acceptRequest(id);
    hapticNotification("success");
  };

  const handleReject = async (id: string) => {
    await rejectRequest(id);
    hapticImpact("medium");
  };

  const showSearch = query.trim().length > 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top", "bottom"]}>
      {/* Top bar */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 20,
          paddingVertical: 12,
        }}
      >
        <TouchableOpacity onPress={() => router.back()} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>
          Friends
        </Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Search input */}
      <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.inputBg,
            borderRadius: 14,
            borderWidth: 1.5,
            borderColor: colors.border,
            paddingHorizontal: 14,
            height: 48,
          }}
        >
          <Ionicons name="search" size={20} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={handleSearch}
            placeholder="Search by username..."
            placeholderTextColor={colors.inputPlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              flex: 1,
              marginLeft: 10,
              fontSize: 16,
              color: colors.text,
            }}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch("")}>
              <Ionicons name="close-circle" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      {showSearch ? (
        /* Search results */
        searching ? (
          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </View>
        ) : searchResults.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 32 }}>
            <Text style={{ color: colors.textMuted, fontSize: 15, textAlign: "center" }}>
              No users found
            </Text>
          </View>
        ) : (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            renderItem={({ item }) => (
              <SearchResultRow
                profile={item}
                sent={sentIds.has(item.id)}
                onAdd={() => handleSendRequest(item.id)}
              />
            )}
          />
        )
      ) : (
        /* Pending requests */
        loadingPending ? (
          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </View>
        ) : pending.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 40, paddingHorizontal: 32 }}>
            <Ionicons name="people-outline" size={48} color={colors.border} />
            <Text style={{ color: colors.textMuted, fontSize: 15, marginTop: 12, textAlign: "center" }}>
              No pending requests
            </Text>
          </View>
        ) : (
          <FlatList
            data={pending}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            ListHeaderComponent={
              <Text style={{ fontSize: 14, fontWeight: "600", color: colors.textSecondary, marginBottom: 8 }}>
                Waiting for your response
              </Text>
            }
            renderItem={({ item }) => (
              <PendingRow
                friendship={item}
                onAccept={() => handleAccept(item.id)}
                onReject={() => handleReject(item.id)}
              />
            )}
          />
        )
      )}
    </SafeAreaView>
  );
}

function SearchResultRow({
  profile,
  sent,
  onAdd,
}: {
  profile: Profile;
  sent: boolean;
  onAdd: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={profile.username} size={40} />
      <Text style={{ flex: 1, marginLeft: 12, fontSize: 16, fontWeight: "600", color: colors.text }}>
        @{profile.username}
      </Text>
      {sent ? (
        <View
          style={{
            backgroundColor: colors.surfaceSecondary,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
          }}
        >
          <Text style={{ color: colors.textMuted, fontSize: 14, fontWeight: "600" }}>Sent</Text>
        </View>
      ) : (
        <TouchableOpacity
          onPress={onAdd}
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderRadius: 10,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>Add</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function PendingRow({
  friendship,
  onAccept,
  onReject,
}: {
  friendship: Friendship;
  onAccept: () => void;
  onReject: () => void;
}) {
  const { colors } = useTheme();
  const username = friendship.profiles?.username ?? "user";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={username} size={40} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text }}>
          @{username}
        </Text>
        <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
          {timeAgo(friendship.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onAccept}
        style={{
          backgroundColor: colors.primary,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 10,
          marginRight: 8,
        }}
      >
        <Ionicons name="checkmark" size={18} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onReject}
        style={{
          backgroundColor: colors.surfaceSecondary,
          width: 36,
          height: 36,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons name="close" size={18} color={colors.textSecondary} />
      </TouchableOpacity>
    </View>
  );
}
