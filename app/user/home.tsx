import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { Avatar } from "@/components/Avatar";
import { Skeleton } from "@/components/Skeleton";
import { usePostsStore, useAuthStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { timeAgo, hapticImpact, hapticNotification, hapticSelection } from "@/lib/utils";
import type { Post } from "@/lib/types";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const CARD_SIZE = Math.min(SCREEN_W - 48, SCREEN_H * 0.38);
const SWIPE_THRESHOLD = 80;
const MAX_CHARS = 280;
const LOAD_AHEAD = 3;

const COLORS = [
  "#6C5CE7", "#E17055", "#00B894", "#FDCB6E", "#E84393",
  "#0984E3", "#00CEC9", "#FF7675", "#2D3436", "#DFE6E9",
];

export default function HomeScreen() {
  const { posts, loading, hasMore, fetchPosts, loadMore, addPost } = usePostsStore();
  const { session, profile } = useAuthStore();
  const { colors } = useTheme();
  const myId = session?.user?.id;
  const username = profile?.username ?? "user";

  const [caption, setCaption] = useState("");
  const [posting, setPosting] = useState(false);
  const [cardColor, setCardColor] = useState(COLORS[0]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    fetchPosts(true);
  }, []);

  // Memoize items array to avoid recreating on every render
  const items = useMemo(() => [null, ...posts] as (Post | null)[], [posts]);
  const currentItem = items[currentIndex];
  const isCompose = currentItem === null;
  const canPost = caption.trim().length > 0 && !posting;

  // Lazy load: trigger when approaching end, but don't block renders
  const needsMore = !isCompose && currentIndex >= items.length - LOAD_AHEAD && hasMore && !loading;
  useEffect(() => {
    if (needsMore) {
      loadMore();
    }
  }, [needsMore]);

  const handlePost = async () => {
    if (!canPost) return;
    Keyboard.dismiss();
    setEditing(false);
    setPosting(true);
    await addPost(caption.trim(), cardColor);
    hapticNotification("success");
    setPosting(false);
    setCaption("");
  };

  const goNext = () => {
    if (currentIndex < items.length - 1) {
      setEditing(false);
      Keyboard.dismiss();
      setCurrentIndex(currentIndex + 1);
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setEditing(false);
      Keyboard.dismiss();
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleCardTap = () => {
    if (isCompose && !editing) {
      hapticImpact("light");
      setEditing(true);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const currentPost = !isCompose ? (currentItem as Post) : null;
  const isOwnPost = currentPost?.user_id === myId;
  const displayUsername = isOwnPost ? "Me" : (currentPost?.profiles?.username ?? "anon");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Top bar — avatar left, friends button right */}
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 12 }}>
          <TouchableOpacity onPress={() => router.push("/user/profile")}>
            <Avatar username={username} size={42} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              hapticImpact("light");
              router.push("/user/friends");
            }}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.border,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="people-outline" size={22} color="#6C5CE7" />
          </TouchableOpacity>
        </View>

        {/* Card — centered */}
        <View className="flex-1 items-center justify-center">
          {loading && posts.length === 0 ? (
            <View style={{ alignItems: "center" }}>
              <Skeleton width={CARD_SIZE} height={CARD_SIZE} borderRadius={24} />
              <View style={{ flexDirection: "row", gap: 6, marginTop: 16 }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} width={i === 0 ? 20 : 6} height={6} borderRadius={3} />
                ))}
              </View>
            </View>
          ) : (
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={{ alignItems: "center" }}>
                <SwipeCard
                  key={currentIndex}
                  onSwipeLeft={goNext}
                  onSwipeRight={goPrev}
                  canSwipeLeft={currentIndex < items.length - 1}
                  canSwipeRight={currentIndex > 0}
                  onTap={handleCardTap}
                >
                  {isCompose ? (
                    <BlankFace
                      caption={caption}
                      setCaption={setCaption}
                      posting={posting}
                      canPost={canPost}
                      onPost={handlePost}
                      cardColor={cardColor}
                      setCardColor={setCardColor}
                      editing={editing}
                      inputRef={inputRef}
                    />
                  ) : (
                    <PostFace post={currentPost!} />
                  )}
                </SwipeCard>

                {/* Username + time under card */}
                {!isCompose && currentPost && (
                  <View style={{ alignItems: "center", marginTop: 16 }}>
                    <Text style={{ color: colors.textSecondary, fontSize: 15, fontWeight: "500" }}>
                      @{displayUsername}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 2 }}>
                      {timeAgo(currentPost.created_at)}
                    </Text>
                  </View>
                )}

                {/* Page indicator */}
                <View style={{ flexDirection: "row", gap: 6, marginTop: 12 }}>
                  {items.slice(0, 15).map((_, i) => (
                    <View
                      key={i}
                      style={{
                        width: i === currentIndex ? 20 : 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: i === currentIndex ? colors.text : colors.border,
                      }}
                    />
                  ))}
                  {items.length > 15 && (
                    <Text style={{ color: colors.textMuted, fontSize: 11, marginLeft: 4 }}>
                      +{items.length - 15}
                    </Text>
                  )}
                </View>

                {/* Loading more indicator */}
                {loading && posts.length > 0 && (
                  <ActivityIndicator size="small" color={colors.textMuted} style={{ marginTop: 8 }} />
                )}
              </View>
            </TouchableWithoutFeedback>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// =============================================
// Swipe Card
// =============================================
function SwipeCard({
  onSwipeLeft,
  onSwipeRight,
  canSwipeLeft,
  canSwipeRight,
  onTap,
  children,
}: {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  canSwipeLeft: boolean;
  canSwipeRight: boolean;
  onTap: () => void;
  children: React.ReactNode;
}) {
  const translateX = useSharedValue(0);
  const crossedThreshold = useSharedValue(false);

  const triggerHaptic = () => {
    hapticImpact("light");
  };

  const triggerSuccess = () => {
    hapticNotification("success");
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      if ((!canSwipeLeft && e.translationX < 0) || (!canSwipeRight && e.translationX > 0)) {
        translateX.value = e.translationX * 0.15;
      } else {
        translateX.value = e.translationX;
      }

      // Fire haptic once when crossing threshold
      const absX = Math.abs(e.translationX);
      if (absX > SWIPE_THRESHOLD && !crossedThreshold.value) {
        crossedThreshold.value = true;
        runOnJS(triggerHaptic)();
      } else if (absX <= SWIPE_THRESHOLD && crossedThreshold.value) {
        crossedThreshold.value = false;
      }
    })
    .onEnd((e) => {
      const goLeft = e.translationX < -SWIPE_THRESHOLD && canSwipeLeft;
      const goRight = e.translationX > SWIPE_THRESHOLD && canSwipeRight;
      crossedThreshold.value = false;

      if (goLeft || goRight) {
        const dir = goLeft ? -1 : 1;
        translateX.value = withTiming(dir * SCREEN_W, {
          duration: 200,
          easing: Easing.out(Easing.quad),
        });
        runOnJS(triggerSuccess)();
        runOnJS(goLeft ? onSwipeLeft : onSwipeRight)();
      } else {
        translateX.value = withSpring(0, { damping: 20, stiffness: 300 });
      }
    });

  const tap = Gesture.Tap().onEnd(() => runOnJS(onTap)());
  const gesture = Gesture.Race(pan, tap);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      {
        rotate: `${interpolate(
          translateX.value,
          [-SCREEN_W, 0, SCREEN_W],
          [-6, 0, 6],
          Extrapolation.CLAMP,
        )}deg`,
      },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[cardStyle, { width: CARD_SIZE, height: CARD_SIZE }]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

// =============================================
// Blank Face — compose card
// =============================================
function BlankFace({
  caption,
  setCaption,
  posting,
  canPost,
  onPost,
  cardColor,
  setCardColor,
  editing,
  inputRef,
}: {
  caption: string;
  setCaption: (s: string) => void;
  posting: boolean;
  canPost: boolean;
  onPost: () => void;
  cardColor: string;
  setCardColor: (c: string) => void;
  editing: boolean;
  inputRef: React.RefObject<TextInput | null>;
}) {
  const charsLeft = MAX_CHARS - caption.length;

  return (
    <View
      style={{
        width: CARD_SIZE,
        height: CARD_SIZE,
        backgroundColor: cardColor,
        borderRadius: 24,
        padding: 20,
        justifyContent: "space-between",
      }}
      pointerEvents="box-none"
    >
      {/* Hidden TextInput — off-screen, only for keyboard input */}
      {editing && (
        <TextInput
          ref={inputRef}
          value={caption}
          onChangeText={(t) => {
            if (t.length <= MAX_CHARS) setCaption(t);
          }}
          maxLength={MAX_CHARS}
          autoFocus
          style={{
            position: "absolute",
            top: -9999,
            left: -9999,
            width: 1,
            height: 1,
            opacity: 0,
          }}
        />
      )}

      {/* Color picker */}
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }} pointerEvents="box-none">
        {COLORS.map((c) => (
          <TouchableOpacity
            key={c}
            onPress={() => {
              hapticSelection();
              setCardColor(c);
            }}
            style={{
              backgroundColor: c,
              width: 22,
              height: 22,
              borderRadius: 11,
              borderWidth: cardColor === c ? 2.5 : 0,
              borderColor: "#fff",
            }}
          />
        ))}
      </View>

      {/* Text display — always a plain Text, never blocks gestures */}
      <View style={{ flex: 1, justifyContent: "center" }}>
        {caption ? (
          <Text style={{ color: "#fff", fontSize: 20, fontWeight: "600", lineHeight: 28 }}>
            {caption}
            {editing && <Text style={{ color: "rgba(255,255,255,0.5)" }}>|</Text>}
          </Text>
        ) : (
          <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 20 }}>
            {editing ? "Start typing..." : "Tap to type..."}
          </Text>
        )}
      </View>

      {/* Bottom */}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }} pointerEvents="box-none">
        <Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>{charsLeft}</Text>
        <TouchableOpacity
          onPress={onPost}
          disabled={!canPost || posting}
          style={{
            backgroundColor: canPost ? "#fff" : "rgba(255,255,255,0.15)",
            opacity: !canPost || posting ? 0.6 : 1,
            paddingHorizontal: 32,
            paddingVertical: 14,
            borderRadius: 16,
          }}
        >
          {posting ? (
            <ActivityIndicator color={cardColor} size="small" />
          ) : (
            <Text style={{ color: canPost ? cardColor : "rgba(255,255,255,0.3)", fontWeight: "700", fontSize: 15 }}>
              Post
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

// =============================================
// Post Face — a feeling card
// =============================================
function PostFace({ post }: { post: Post }) {
  return (
    <View
      style={{
        width: CARD_SIZE,
        height: CARD_SIZE,
        backgroundColor: post.bg_color || "#6C5CE7",
        borderRadius: 24,
        padding: 20,
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "600", lineHeight: 32 }}>
        {post.caption}
      </Text>
    </View>
  );
}
