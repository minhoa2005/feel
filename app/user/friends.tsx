import { Avatar } from "@/components/Avatar";
import { SkeletonRow } from "@/components/Skeleton";
import { useResponsiveMetrics } from "@/lib/responsive";
import { useAuthStore, useFriendsStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import type { Friendship, Profile } from "@/lib/types";
import { hapticImpact, hapticNotification, timeAgo } from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Tab = "friends" | "incoming" | "outgoing";

export default function FriendsScreen() {
  const { session, loading: authLoading } = useAuthStore();
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const myId = session?.user?.id;
  const {
    friends,
    pendingIncoming,
    pendingOutgoing,
    searchResults,
    searching,
    loadingFriends,
    loadingPending,
    searchUsers,
    clearSearch,
    fetchAll,
    sendRequest,
    acceptRequest,
    rejectRequest,
    removeFriend,
    cancelRequest,
  } = useFriendsStore();

  const [query, setQuery] = useState("");
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<Tab>("friends");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const authReady = !authLoading && !!myId;

  useEffect(() => {
    if (authReady) fetchAll();
  }, [authReady, myId, fetchAll]);

  const handleSearch = useCallback(
    (text: string) => {
      setQuery(text);
    },
    [],
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      clearSearch();
      return;
    }

    if (!authReady) return;

    debounceRef.current = setTimeout(() => {
      searchUsers(trimmedQuery);
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [authReady, query, searchUsers, clearSearch]);

  const handleSendRequest = async (userId: string) => {
    const { error } = await sendRequest(userId);
    if (!error) {
      hapticNotification("success");
      setSentIds((prev) => new Set(prev).add(userId));
    } else {
      hapticImpact("medium");
    }
  };

  const handleAccept = async (id: string) => {
    const { error } = await acceptRequest(id);
    if (!error) {
      hapticNotification("success");
    } else {
      hapticImpact("medium");
    }
  };

  const handleReject = async (id: string) => {
    const { error } = await rejectRequest(id);
    if (!error) hapticImpact("medium");
  };

  const handleRemoveFriend = async (id: string) => {
    const { error } = await removeFriend(id);
    if (!error) hapticImpact("medium");
  };

  const handleCancelRequest = async (id: string, userId: string) => {
    const { error } = await cancelRequest(id);
    if (!error) {
      setSentIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      hapticImpact("medium");
    }
  };

  const showSearch = query.trim().length > 0;

  const renderTabButton = (tab: Tab, label: string, count: number) => (
    <TouchableOpacity
      onPress={() => setActiveTab(tab)}
      style={{
        flex: 1,
        paddingVertical: metrics.space.sm,
        alignItems: "center",
        borderBottomWidth: 2,
        borderBottomColor: activeTab === tab ? colors.primary : "transparent",
      }}
    >
      <Text
        style={{
          fontSize: metrics.font.sm,
          fontWeight: activeTab === tab ? "700" : "500",
          color: activeTab === tab ? colors.primary : colors.textSecondary,
        }}
      >
        {label}
        {count > 0 && (
          <Text style={{ color: colors.textMuted, fontWeight: "400" }}>
            {" "}
            ({count})
          </Text>
        )}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top", "bottom"]}
    >
      {/* Top bar */}
      <View
        style={{
          width: metrics.contentWidth,
          minHeight: metrics.topBarHeight,
          alignSelf: "center",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: metrics.space.sm,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: metrics.iconButton,
            height: metrics.iconButton,
            borderRadius: metrics.iconButton / 2,
            backgroundColor: colors.surface,
            borderWidth: 1.5,
            borderColor: colors.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons
            name="arrow-back"
            size={metrics.font.xl}
            color={colors.text}
          />
        </TouchableOpacity>
        <Text
          style={{
            fontSize: metrics.font.lg,
            fontWeight: "700",
            color: colors.text,
          }}
        >
          Friends
        </Text>
        <View style={{ width: metrics.iconButton }} />
      </View>

      {/* Search input */}
      <View
        style={{
          width: metrics.contentWidth,
          alignSelf: "center",
          marginBottom: metrics.space.md,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.inputBg,
            borderRadius: metrics.radius.md,
            borderWidth: 1.5,
            borderColor: colors.border,
            paddingHorizontal: metrics.space.sm,
            minHeight: metrics.topBarHeight - metrics.space.sm,
          }}
        >
          <Ionicons
            name="search"
            size={metrics.font.lg}
            color={colors.textMuted}
          />
          <TextInput
            value={query}
            onChangeText={handleSearch}
            placeholder="Search by username..."
            placeholderTextColor={colors.inputPlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              flex: 1,
              marginLeft: metrics.space.xs,
              fontSize: metrics.font.md,
              color: colors.text,
            }}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { handleSearch(""); Keyboard.dismiss(); }}>
              <Ionicons
                name="close-circle"
                size={metrics.font.lg}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Content */}
      {showSearch ? (
        /* Search results */
        authLoading || searching ? (
          <View
            style={{
              width: metrics.contentWidth,
              alignSelf: "center",
              gap: metrics.space.xs,
            }}
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </View>
        ) : searchResults.length === 0 ? (
          <View
            style={{
              width: metrics.contentWidth,
              alignSelf: "center",
              alignItems: "center",
              marginTop: metrics.space.xxl,
            }}
          >
            <Text
              style={{
                color: colors.textMuted,
                fontSize: metrics.font.sm,
                textAlign: "center",
              }}
            >
              No users found
            </Text>
          </View>
        ) : (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              width: metrics.contentWidth,
              alignSelf: "center",
              paddingBottom: metrics.space.xxl,
            }}
            ItemSeparatorComponent={() => (
              <View style={{ height: metrics.space.xs }} />
            )}
            renderItem={({ item }) => {
              const hasOutgoingRequest =
                sentIds.has(item.id) ||
                pendingOutgoing.some((p) => p.addressee_id === item.id);
              const hasIncomingRequest = pendingIncoming.some(
                (p) => p.requester_id === item.id,
              );
              const isFriend = friends.some((f) => {
                const friendId =
                  f.requester_id === myId ? f.addressee_id : f.requester_id;
                return friendId === item.id;
              });

              return (
                <SearchResultRow
                  profile={item}
                  requestStatus={
                    hasOutgoingRequest
                      ? "sent"
                      : hasIncomingRequest
                        ? "incoming"
                        : null
                  }
                  isFriend={isFriend}
                  onAdd={() => handleSendRequest(item.id)}
                />
              );
            }}
          />
        )
      ) : (
        <>
          {/* Tabs */}
          <View
            style={{
              flexDirection: "row",
              width: metrics.contentWidth,
              alignSelf: "center",
              marginBottom: metrics.space.md,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            {renderTabButton("friends", "Friends", friends.length)}
            {renderTabButton("incoming", "Incoming", pendingIncoming.length)}
            {renderTabButton("outgoing", "Sent", pendingOutgoing.length)}
          </View>

          {/* Tab content */}
          {activeTab === "friends" &&
            (authLoading || loadingFriends ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  gap: metrics.space.xs,
                }}
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </View>
            ) : friends.length === 0 ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  alignItems: "center",
                  marginTop: metrics.space.xxl,
                }}
              >
                <View style={{ backgroundColor: colors.surfaceSecondary, width: metrics.profileAvatar * 1.5, height: metrics.profileAvatar * 1.5, borderRadius: (metrics.profileAvatar * 1.5) / 2, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons
                    name="people-outline"
                    size={metrics.profileAvatar * 0.7}
                    color={colors.textMuted}
                  />
                </View>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: metrics.font.sm,
                    marginTop: metrics.space.sm,
                    textAlign: "center",
                  }}
                >
                  No friends yet
                </Text>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: metrics.font.xs,
                    marginTop: metrics.space.xs,
                    textAlign: "center",
                  }}
                >
                  Search for users to add friends
                </Text>
              </View>
            ) : (
              <FlatList
                data={friends}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  paddingBottom: metrics.space.xxl,
                }}
                ItemSeparatorComponent={() => (
                  <View style={{ height: metrics.space.xs }} />
                )}
                renderItem={({ item }) => (
                  <FriendRow
                    friendship={item}
                    onRemove={() => handleRemoveFriend(item.id)}
                  />
                )}
              />
            ))}

          {activeTab === "incoming" &&
            (authLoading || loadingPending ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  gap: metrics.space.xs,
                }}
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </View>
            ) : pendingIncoming.length === 0 ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  alignItems: "center",
                  marginTop: metrics.space.xxl,
                }}
              >
                <View style={{ backgroundColor: colors.surfaceSecondary, width: metrics.profileAvatar * 1.5, height: metrics.profileAvatar * 1.5, borderRadius: (metrics.profileAvatar * 1.5) / 2, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons
                    name="mail-outline"
                    size={metrics.profileAvatar * 0.7}
                    color={colors.textMuted}
                  />
                </View>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: metrics.font.sm,
                    marginTop: metrics.space.sm,
                    textAlign: "center",
                  }}
                >
                  No pending requests
                </Text>
              </View>
            ) : (
              <FlatList
                data={pendingIncoming}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  paddingBottom: metrics.space.xxl,
                }}
                ItemSeparatorComponent={() => (
                  <View style={{ height: metrics.space.xs }} />
                )}
                ListHeaderComponent={
                  <Text
                    style={{
                      fontSize: metrics.font.sm,
                      fontWeight: "600",
                      color: colors.textSecondary,
                      marginBottom: metrics.space.xs,
                    }}
                  >
                    Waiting for your response
                  </Text>
                }
                renderItem={({ item }) => (
                  <PendingIncomingRow
                    friendship={item}
                    onAccept={() => handleAccept(item.id)}
                    onReject={() => handleReject(item.id)}
                  />
                )}
              />
            ))}

          {activeTab === "outgoing" &&
            (authLoading ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  gap: metrics.space.xs,
                }}
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <SkeletonRow key={i} />
                ))}
              </View>
            ) : pendingOutgoing.length === 0 ? (
              <View
                style={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  alignItems: "center",
                  marginTop: metrics.space.xxl,
                }}
              >
                <View style={{ backgroundColor: colors.surfaceSecondary, width: metrics.profileAvatar * 1.5, height: metrics.profileAvatar * 1.5, borderRadius: (metrics.profileAvatar * 1.5) / 2, alignItems: "center", justifyContent: "center" }}>
                  <Ionicons
                    name="paper-plane-outline"
                    size={metrics.profileAvatar * 0.7}
                    color={colors.textMuted}
                  />
                </View>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: metrics.font.sm,
                    marginTop: metrics.space.sm,
                    textAlign: "center",
                  }}
                >
                  No sent requests
                </Text>
              </View>
            ) : (
              <FlatList
                data={pendingOutgoing}
                keyExtractor={(item) => item.id}
                contentContainerStyle={{
                  width: metrics.contentWidth,
                  alignSelf: "center",
                  paddingBottom: metrics.space.xxl,
                }}
                ItemSeparatorComponent={() => (
                  <View style={{ height: metrics.space.xs }} />
                )}
                ListHeaderComponent={
                  <Text
                    style={{
                      fontSize: metrics.font.sm,
                      fontWeight: "600",
                      color: colors.textSecondary,
                      marginBottom: metrics.space.xs,
                    }}
                  >
                    Waiting for their response
                  </Text>
                }
                renderItem={({ item }) => (
                  <PendingOutgoingRow
                    friendship={item}
                    onCancel={() =>
                      handleCancelRequest(item.id, item.addressee_id)
                    }
                  />
                )}
              />
            ))}
        </>
      )}
    </SafeAreaView>
  );
}

function SearchResultRow({
  profile,
  requestStatus,
  isFriend,
  onAdd,
}: {
  profile: Profile;
  requestStatus: "sent" | "incoming" | null;
  isFriend: boolean;
  onAdd: () => void;
}) {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.md,
        padding: metrics.space.sm,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={profile.username} size={metrics.iconButton} />
      <Text
        style={{
          flex: 1,
          marginLeft: metrics.space.sm,
          fontSize: metrics.font.md,
          fontWeight: "600",
          color: colors.text,
        }}
        numberOfLines={1}
      >
        @{profile.username}
      </Text>
      {isFriend ? (
        <View
          style={{
            backgroundColor: colors.surfaceSecondary,
            paddingHorizontal: metrics.space.md,
            paddingVertical: metrics.space.xs,
            borderRadius: metrics.radius.sm,
          }}
        >
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: metrics.font.sm,
              fontWeight: "600",
            }}
          >
            Friends
          </Text>
        </View>
      ) : requestStatus ? (
        <View
          style={{
            backgroundColor: colors.surfaceSecondary,
            paddingHorizontal: metrics.space.md,
            paddingVertical: metrics.space.xs,
            borderRadius: metrics.radius.sm,
          }}
        >
          <Text
            style={{
              color: colors.textMuted,
              fontSize: metrics.font.sm,
              fontWeight: "600",
            }}
          >
            {requestStatus === "incoming" ? "Respond" : "Sent"}
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          onPress={onAdd}
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: metrics.space.md,
            paddingVertical: metrics.space.xs,
            borderRadius: metrics.radius.sm,
          }}
        >
          <Text
            style={{
              color: "#fff",
              fontSize: metrics.font.sm,
              fontWeight: "600",
            }}
          >
            Add
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function FriendRow({
  friendship,
  onRemove,
}: {
  friendship: Friendship;
  onRemove: () => void;
}) {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const username = (friendship.profiles as any)?.username ?? "user";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.md,
        padding: metrics.space.sm,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={username} size={metrics.iconButton} />
      <View style={{ flex: 1, marginLeft: metrics.space.sm }}>
        <Text
          style={{
            fontSize: metrics.font.md,
            fontWeight: "600",
            color: colors.text,
          }}
          numberOfLines={1}
        >
          @{username}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: metrics.font.xs,
            marginTop: 2,
          }}
        >
          Friends since {timeAgo(friendship.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onRemove}
        style={{
          backgroundColor: colors.surfaceSecondary,
          paddingHorizontal: metrics.space.md,
          paddingVertical: metrics.space.xs,
          borderRadius: metrics.radius.sm,
        }}
      >
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: metrics.font.sm,
            fontWeight: "600",
          }}
        >
          Remove
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function PendingIncomingRow({
  friendship,
  onAccept,
  onReject,
}: {
  friendship: Friendship;
  onAccept: () => void;
  onReject: () => void;
}) {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const username = friendship.profiles?.username ?? "user";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.md,
        padding: metrics.space.sm,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={username} size={metrics.iconButton} />
      <View style={{ flex: 1, marginLeft: metrics.space.sm }}>
        <Text
          style={{
            fontSize: metrics.font.md,
            fontWeight: "600",
            color: colors.text,
          }}
          numberOfLines={1}
        >
          @{username}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: metrics.font.xs,
            marginTop: 2,
          }}
        >
          {timeAgo(friendship.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onAccept}
        style={{
          backgroundColor: "#00B894",
          width: metrics.iconButton * 0.9,
          height: metrics.iconButton * 0.9,
          borderRadius: metrics.radius.sm,
          alignItems: "center",
          justifyContent: "center",
          marginRight: metrics.space.xs,
        }}
      >
        <Ionicons name="checkmark" size={metrics.font.lg} color="#fff" />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onReject}
        style={{
          backgroundColor: colors.surfaceSecondary,
          width: metrics.iconButton * 0.9,
          height: metrics.iconButton * 0.9,
          borderRadius: metrics.radius.sm,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Ionicons
          name="close"
          size={metrics.font.lg}
          color={colors.textSecondary}
        />
      </TouchableOpacity>
    </View>
  );
}

function PendingOutgoingRow({
  friendship,
  onCancel,
}: {
  friendship: Friendship;
  onCancel: () => void;
}) {
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const username = friendship.profiles?.username ?? "user";

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderRadius: metrics.radius.md,
        padding: metrics.space.sm,
        borderWidth: 1,
        borderColor: colors.borderLight,
      }}
    >
      <Avatar username={username} size={metrics.iconButton} />
      <View style={{ flex: 1, marginLeft: metrics.space.sm }}>
        <Text
          style={{
            fontSize: metrics.font.md,
            fontWeight: "600",
            color: colors.text,
          }}
          numberOfLines={1}
        >
          @{username}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: metrics.font.xs,
            marginTop: 2,
          }}
        >
          Sent {timeAgo(friendship.created_at)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={onCancel}
        style={{
          backgroundColor: colors.surfaceSecondary,
          paddingHorizontal: metrics.space.md,
          paddingVertical: metrics.space.xs,
          borderRadius: metrics.radius.sm,
        }}
      >
        <Text
          style={{
            color: colors.textSecondary,
            fontSize: metrics.font.sm,
            fontWeight: "600",
          }}
        >
          Cancel
        </Text>
      </TouchableOpacity>
    </View>
  );
}
