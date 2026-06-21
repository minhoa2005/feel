import { Avatar } from "@/components/Avatar";
import { Skeleton } from "@/components/Skeleton";
import { useResponsiveMetrics, type ResponsiveMetrics } from "@/lib/responsive";
import { useAuthStore, usePostsStore } from "@/lib/store";
import { useTheme, type ThemeColors } from "@/lib/theme";
import type { Post } from "@/lib/types";
import {
  hapticImpact,
  hapticNotification,
  hapticSelection,
  timeAgo,
  getContrastColor,
} from "@/lib/utils";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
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
import { SafeAreaView } from "react-native-safe-area-context";

const MAX_CHARS = 280;
const LOAD_AHEAD = 3;

const COLORS = [
  "#6C5CE7",
  "#E17055",
  "#00B894",
  "#FDCB6E",
  "#E84393",
  "#0984E3",
  "#00CEC9",
  "#FF7675",
  "#2D3436",
  "#DFE6E9",
];

export default function HomeScreen() {
  const { posts, loading, hasMore, fetchPosts, loadMore, addPost } =
    usePostsStore();
  const { session, profile } = useAuthStore();
  const { colors } = useTheme();
  const metrics = useResponsiveMetrics();
  const myId = session?.user?.id;
  const username = profile?.username ?? "user";

  const [caption, setCaption] = useState("");
  const [posting, setPosting] = useState(false);
  const [cardColor, setCardColor] = useState(COLORS[0]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    fetchPosts(true);
  }, []);

  // Memoize items array to avoid recreating on every render
  const items = useMemo(() => [null, ...posts] as (Post | null)[], [posts]);
  const currentItem = items[currentIndex];
  const isCompose = currentItem === null;
  const canPost = caption.trim().length > 0 && !posting;
  const canGoNext = currentIndex < items.length - 1;
  const canGoPrev = currentIndex > 0;

  // Lazy load: trigger when approaching end, but don't block renders
  const needsMore =
    !isCompose &&
    currentIndex >= items.length - LOAD_AHEAD &&
    hasMore &&
    !loading;
  useEffect(() => {
    if (needsMore) {
      loadMore();
    }
  }, [needsMore]);

  const handlePost = async () => {
    if (!canPost) return;
    Keyboard.dismiss();
    setPosting(true);
    await addPost(caption.trim(), cardColor);
    hapticNotification("success");
    setPosting(false);
    setCaption("");
  };

  const goNext = () => {
    if (canGoNext) {
      Keyboard.dismiss();
      hapticSelection();
      setCurrentIndex((index) => Math.min(index + 1, items.length - 1));
    }
  };

  const goPrev = () => {
    if (canGoPrev) {
      Keyboard.dismiss();
      hapticSelection();
      setCurrentIndex((index) => Math.max(index - 1, 0));
    }
  };

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (currentIndex > 0) {
          Keyboard.dismiss();
          hapticSelection();
          setCurrentIndex(0);
          return true;
        }

        return false;
      },
    );

    return () => subscription.remove();
  }, [currentIndex]);

  const currentPost = !isCompose ? (currentItem as Post) : null;
  const isOwnPost = currentPost?.user_id === myId;
  const displayUsername = isOwnPost
    ? "Me"
    : (currentPost?.profiles?.username ?? "anon");

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top", "bottom"]}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          {/* Top bar — avatar left, friends button right */}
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
            <TouchableOpacity onPress={() => router.push("/user/profile")}>
              <Avatar username={username} size={metrics.avatar} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                hapticImpact("light");
                router.push("/user/friends");
              }}
              style={{
                width: metrics.avatar,
                height: metrics.avatar,
                borderRadius: metrics.avatar / 2,
                backgroundColor: colors.surface,
                borderWidth: 1.5,
                borderColor: colors.border,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Ionicons
                name="people-outline"
                size={metrics.font.xl}
                color="#6C5CE7"
              />
            </TouchableOpacity>
          </View>

          {/* Card — centered */}
          <View
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
          >
            {loading && posts.length === 0 ? (
              <View style={{ alignItems: "center" }}>
                <Skeleton
                  width={metrics.cardSize}
                  height={metrics.cardSize}
                  borderRadius={metrics.radius.xl}
                />
                <View
                  style={{
                    flexDirection: "row",
                    gap: metrics.space.xs,
                    marginTop: metrics.space.md,
                  }}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton
                      key={i}
                      width={i === 0 ? metrics.space.lg : metrics.space.xs}
                      height={metrics.space.xs}
                      borderRadius={metrics.space.xs / 2}
                    />
                  ))}
                </View>
              </View>
            ) : (
              <View style={{ alignItems: "center" }}>
                <SwipeCard
                  key={currentIndex}
                  onSwipeLeft={goNext}
                  onSwipeRight={goPrev}
                  canSwipeLeft={canGoNext}
                  canSwipeRight={canGoPrev}
                  metrics={metrics}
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
                      metrics={metrics}
                    />
                  ) : (
                    <PostFace post={currentPost!} metrics={metrics} />
                  )}
                </SwipeCard>


                {/* Username + time under card */}
                {!isCompose && currentPost && (
                  <View
                    style={{
                      alignItems: "center",
                      marginTop: metrics.space.md,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.textSecondary,
                        fontSize: metrics.font.sm,
                        fontWeight: "500",
                      }}
                    >
                      @{displayUsername}
                    </Text>
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: metrics.font.xs,
                        marginTop: 2,
                      }}
                    >
                      {timeAgo(currentPost.created_at)}
                    </Text>
                  </View>
                )}

                {/* Page indicator */}
                <View
                  style={{
                    flexDirection: "row",
                    gap: metrics.space.xs,
                    marginTop: metrics.space.sm,
                  }}
                >
                  {items.slice(0, 15).map((_, i) => (
                    <View
                      key={i}
                      style={{
                        width:
                          i === currentIndex
                            ? metrics.space.lg
                            : metrics.space.xs,
                        height: metrics.space.xs,
                        borderRadius: metrics.space.xs / 2,
                        backgroundColor:
                          i === currentIndex ? colors.text : colors.border,
                      }}
                    />
                  ))}
                  {items.length > 15 && (
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: metrics.font.xxs,
                        marginLeft: metrics.space.xxs,
                      }}
                    >
                      +{items.length - 15}
                    </Text>
                  )}
                </View>

                {/* Loading more indicator */}
                {loading && posts.length > 0 && (
                  <ActivityIndicator
                    size="small"
                    color={colors.textMuted}
                    style={{ marginTop: metrics.space.xs }}
                  />
                )}
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

function CardNavButton({
  icon,
  label,
  disabled,
  onPress,
  metrics,
  colors,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  disabled: boolean;
  onPress: () => void;
  metrics: ResponsiveMetrics;
  colors: ThemeColors;
}) {
  return (
    <TouchableOpacity
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={{
        width: metrics.iconButton + metrics.space.xl,
        height: metrics.iconButton,
        borderRadius: metrics.radius.md,
        borderWidth: 1,
        borderColor: disabled ? colors.border : colors.text,
        backgroundColor: disabled ? colors.surface : colors.text,
        alignItems: "center",
        justifyContent: "center",
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <Ionicons
        name={icon}
        size={metrics.font.lg}
        color={disabled ? colors.textMuted : colors.background}
      />
    </TouchableOpacity>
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
  metrics,
  children,
}: {
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  canSwipeLeft: boolean;
  canSwipeRight: boolean;
  metrics: ResponsiveMetrics;
  children: React.ReactNode;
}) {
  const translateX = useSharedValue(0);
  const crossedThreshold = useSharedValue(false);
  const swipeThreshold = metrics.cardSize * 0.26;

  const triggerHaptic = () => {
    hapticImpact("light");
  };

  const triggerSuccess = () => {
    hapticNotification("success");
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onBegin(() => {
      runOnJS(Keyboard.dismiss)();
    })
    .onUpdate((e) => {
      if (
        (!canSwipeLeft && e.translationX < 0) ||
        (!canSwipeRight && e.translationX > 0)
      ) {
        translateX.value = e.translationX * 0.15;
      } else {
        translateX.value = e.translationX;
      }

      // Fire haptic once when crossing threshold
      const absX = Math.abs(e.translationX);
      if (absX > swipeThreshold && !crossedThreshold.value) {
        crossedThreshold.value = true;
        runOnJS(triggerHaptic)();
      } else if (absX <= swipeThreshold && crossedThreshold.value) {
        crossedThreshold.value = false;
      }
    })
    .onEnd((e) => {
      const goLeft = e.translationX < -swipeThreshold && canSwipeLeft;
      const goRight = e.translationX > swipeThreshold && canSwipeRight;
      crossedThreshold.value = false;

      if (goLeft || goRight) {
        const dir = goLeft ? -1 : 1;
        translateX.value = withTiming(
          dir * metrics.width,
          { duration: 200, easing: Easing.out(Easing.quad) },
          (finished) => {
            if (finished) {
              runOnJS(triggerSuccess)();
              runOnJS(goLeft ? onSwipeLeft : onSwipeRight)();
            }
          },
        );
      } else {
        translateX.value = withSpring(0, { damping: 20, stiffness: 300 });
      }
    });

  const native = Gesture.Native();
  const gesture = Gesture.Simultaneous(pan, native);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      {
        rotate: `${interpolate(
          translateX.value,
          [-metrics.width, 0, metrics.width],
          [-6, 0, 6],
          Extrapolation.CLAMP,
        )}deg`,
      },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          cardStyle,
          { width: metrics.cardSize, height: metrics.cardSize },
        ]}
      >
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
  metrics,
}: {
  caption: string;
  setCaption: (s: string) => void;
  posting: boolean;
  canPost: boolean;
  onPost: () => void;
  cardColor: string;
  setCardColor: (c: string) => void;
  metrics: ResponsiveMetrics;
}) {
  const charsLeft = MAX_CHARS - caption.length;
  const textColor = getContrastColor(cardColor);
  const placeholderColor = textColor === "#ffffff" ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)";
  const borderColor = textColor === "#ffffff" ? "#fff" : "rgba(0,0,0,0.8)";
  const buttonBg = canPost ? textColor : (textColor === "#ffffff" ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)");
  const buttonText = canPost ? cardColor : (textColor === "#ffffff" ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)");

  return (
    <View
      style={{
        width: metrics.cardSize,
        height: metrics.cardSize,
        backgroundColor: cardColor,
        borderRadius: metrics.radius.xl,
        padding: metrics.space.lg,
        justifyContent: "space-between",
        shadowColor: cardColor,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
      }}
      pointerEvents="box-none"
    >
      {/* Color picker */}
      <View
        style={{
          flexDirection: "row",
          gap: metrics.space.xs,
          marginBottom: metrics.space.sm,
          flexWrap: "wrap",
        }}
      >
        {COLORS.map((c) => (
          <TouchableOpacity
            key={c}
            onPress={(e) => {
              e.stopPropagation();
              hapticSelection();
              setCardColor(c);
            }}
            style={{
              backgroundColor: c,
              width: metrics.font.xl,
              height: metrics.font.xl,
              borderRadius: metrics.font.xl / 2,
              borderWidth: cardColor === c ? 2.5 : 0,
              borderColor: borderColor,
            }}
          />
        ))}
      </View>

      {/* Visible TextInput */}
      <View style={{ justifyContent: "center", flex: 1 }}>
        <TextInput
          value={caption}
          onChangeText={(t) => {
            if (t.length <= MAX_CHARS) setCaption(t);
          }}
          maxLength={MAX_CHARS}
          multiline
          placeholder="Tap to type..."
          placeholderTextColor={placeholderColor}
          scrollEnabled={true}
          style={{
            color: textColor,
            fontSize: metrics.font.lg,
            fontWeight: "600",
            lineHeight: metrics.font.lg + metrics.space.xs,
            padding: 0,
            textAlignVertical: "center",
          }}
        />
      </View>

      {/* Bottom */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
        pointerEvents="box-none"
      >
        <Text
          style={{ color: placeholderColor, fontSize: metrics.font.xs, fontWeight: "500" }}
        >
          {charsLeft}
        </Text>
        <TouchableOpacity
          onPress={onPost}
          disabled={!canPost || posting}
          style={{
            backgroundColor: buttonBg,
            paddingHorizontal: metrics.space.xxl,
            paddingVertical: metrics.space.sm,
            borderRadius: metrics.radius.lg,
            shadowColor: buttonBg,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: canPost ? 0.2 : 0,
            shadowRadius: 8,
          }}
        >
          {posting ? (
            <ActivityIndicator color={cardColor} size="small" />
          ) : (
            <Text
              style={{
                color: buttonText,
                fontWeight: "700",
                fontSize: metrics.font.sm,
              }}
            >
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
function PostFace({
  post,
  metrics,
}: {
  post: Post;
  metrics: ResponsiveMetrics;
}) {
  const bgColor = post.bg_color || "#6C5CE7";
  const textColor = getContrastColor(bgColor);

  return (
    <View
      style={{
        width: metrics.cardSize,
        height: metrics.cardSize,
        backgroundColor: bgColor,
        borderRadius: metrics.radius.xl,
        padding: metrics.space.lg,
        justifyContent: "center",
        shadowColor: bgColor,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 8,
      }}
    >
      <Text
        style={{
          color: textColor,
          fontSize: metrics.font.xl,
          fontWeight: "600",
          lineHeight: metrics.font.xl + metrics.space.sm,
        }}
      >
        {post.caption}
      </Text>
    </View>
  );
}
