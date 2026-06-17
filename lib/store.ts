import { create } from "zustand";
import { supabase } from "./supabase";
import type { Friendship, Post, Profile } from "./types";
import type { Session } from "@supabase/supabase-js";

const PAGE_SIZE = 10;

// --- Auth Store ---
interface AuthState {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    username: string
  ) => Promise<{ error: string | null; hasSession: boolean }>;
  signOut: () => Promise<void>;
  fetchProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  loading: true,

  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (loading) => set({ loading }),

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error?.message ?? null };
  },

  signUp: async (email, password, username) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username },
      },
    });
    if (error) return { error: error.message, hasSession: false };
    // If email confirmation is enabled, session will be null
    return { error: null, hasSession: !!data.session };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    // Clear all stores on sign-out
    set({ session: null, profile: null });
    usePostsStore.getState().reset();
    useFriendsStore.getState().reset();
  },

  fetchProfile: async () => {
    const { session } = get();
    if (!session?.user) return;

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .single();

    if (data) set({ profile: data });
  },
}));

// --- Posts Store ---
interface PostsState {
  posts: Post[];
  loading: boolean;
  hasMore: boolean;
  reset: () => void;
  fetchPosts: (reset?: boolean) => Promise<void>;
  loadMore: () => Promise<void>;
  addPost: (caption: string, bgColor: string) => Promise<void>;
}

async function getFriendIds(userId: string): Promise<string[]> {
  const { data } = await supabase
    .from("friendships")
    .select("requester_id, addressee_id")
    .eq("status", "accepted")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

  if (!data) return [userId];
  const ids = data.map((f) =>
    f.requester_id === userId ? f.addressee_id : f.requester_id
  );
  ids.push(userId);
  return [...new Set(ids)];
}

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  loading: true,
  hasMore: true,

  reset: () => set({ posts: [], loading: true, hasMore: true }),

  fetchPosts: async (reset = true) => {
    if (reset) set({ loading: true });

    const { session } = useAuthStore.getState();
    const userId = session?.user?.id;
    if (!userId) {
      set({ posts: [], loading: false, hasMore: false });
      return;
    }

    const friendIds = await getFriendIds(userId);

    const { data } = await supabase
      .from("posts")
      .select("*, profiles:user_id(id, username, avatar_url)")
      .in("user_id", friendIds)
      .order("created_at", { ascending: false })
      .limit(PAGE_SIZE);

    set({
      posts: data ?? [],
      loading: false,
      hasMore: (data?.length ?? 0) >= PAGE_SIZE,
    });
  },

  loadMore: async () => {
    const { posts, hasMore, loading } = get();
    if (!hasMore || loading) return;

    const lastPost = posts[posts.length - 1];
    if (!lastPost) return;

    const { session } = useAuthStore.getState();
    const userId = session?.user?.id;
    if (!userId) return;

    const friendIds = await getFriendIds(userId);

    set({ loading: true });

    const { data } = await supabase
      .from("posts")
      .select("*, profiles:user_id(id, username, avatar_url)")
      .in("user_id", friendIds)
      .order("created_at", { ascending: false })
      .lt("created_at", lastPost.created_at)
      .limit(PAGE_SIZE);

    if (data && data.length > 0) {
      set((state) => ({
        posts: [...state.posts, ...data],
        hasMore: data.length >= PAGE_SIZE,
        loading: false,
      }));
    } else {
      set({ hasMore: false, loading: false });
    }
  },

  addPost: async (caption, bgColor) => {
    const { session } = useAuthStore.getState();
    if (!session?.user) return;

    const { error } = await supabase.from("posts").insert({
      user_id: session.user.id,
      caption,
      bg_color: bgColor,
    });

    if (!error) {
      get().fetchPosts(true);
    }
  },
}));

// --- Friends Store ---
interface FriendsState {
  friends: Friendship[];
  pendingIncoming: Friendship[];
  pendingOutgoing: Friendship[];
  searchResults: Profile[];
  searching: boolean;
  loadingFriends: boolean;
  loadingPending: boolean;
  reset: () => void;
  searchUsers: (query: string) => Promise<void>;
  clearSearch: () => void;
  fetchFriends: () => Promise<void>;
  fetchPendingIncoming: () => Promise<void>;
  fetchPendingOutgoing: () => Promise<void>;
  fetchAll: () => Promise<void>;
  sendRequest: (userId: string) => Promise<{ error: string | null }>;
  acceptRequest: (id: string) => Promise<{ error: string | null }>;
  rejectRequest: (id: string) => Promise<{ error: string | null }>;
  removeFriend: (id: string) => Promise<{ error: string | null }>;
  cancelRequest: (id: string) => Promise<{ error: string | null }>;
}

function friendshipIncludesUser(friendship: Friendship, userId: string) {
  return friendship.requester_id === userId || friendship.addressee_id === userId;
}

function mutationError(
  error: { message?: string } | null | undefined,
  data: unknown,
  fallback: string,
) {
  if (error) return error.message ?? fallback;
  if (!data) return fallback;
  return null;
}

export const useFriendsStore = create<FriendsState>((set, get) => ({
  friends: [],
  pendingIncoming: [],
  pendingOutgoing: [],
  searchResults: [],
  searching: false,
  loadingFriends: false,
  loadingPending: false,

  reset: () =>
    set({
      friends: [],
      pendingIncoming: [],
      pendingOutgoing: [],
      searchResults: [],
      searching: false,
      loadingFriends: false,
      loadingPending: false,
    }),

  searchUsers: async (query) => {
    if (!query.trim()) {
      set({ searchResults: [], searching: false });
      return;
    }
    set({ searching: true });
    const { session } = useAuthStore.getState();
    if (!session?.user) {
      set({ searchResults: [], searching: false });
      return;
    }

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", `%${query.trim()}%`)
      .neq("id", session.user.id)
      .limit(20);

    set({ searchResults: data ?? [], searching: false });
  },

  clearSearch: () => set({ searchResults: [], searching: false }),

  fetchFriends: async () => {
    set({ loadingFriends: true });
    const { session } = useAuthStore.getState();
    if (!session?.user) {
      set({ friends: [], loadingFriends: false });
      return;
    }

    const { data: asRequester } = await supabase
      .from("friendships")
      .select("*, profiles:addressee_id(id, username, avatar_url, created_at)")
      .eq("requester_id", session.user.id)
      .eq("status", "accepted");

    const { data: asAddressee } = await supabase
      .from("friendships")
      .select("*, profiles:requester_id(id, username, avatar_url, created_at)")
      .eq("addressee_id", session.user.id)
      .eq("status", "accepted");

    const all = [...((asRequester as Friendship[]) ?? []), ...((asAddressee as Friendship[]) ?? [])];
    all.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    set({ friends: all, loadingFriends: false });
  },

  fetchPendingIncoming: async () => {
    set({ loadingPending: true });
    const { session } = useAuthStore.getState();
    if (!session?.user) {
      set({ pendingIncoming: [], loadingPending: false });
      return;
    }

    const { data } = await supabase
      .from("friendships")
      .select("*, profiles:requester_id(id, username, avatar_url, created_at)")
      .eq("addressee_id", session.user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    set({ pendingIncoming: (data as Friendship[]) ?? [], loadingPending: false });
  },

  fetchPendingOutgoing: async () => {
    const { session } = useAuthStore.getState();
    if (!session?.user) {
      set({ pendingOutgoing: [] });
      return;
    }

    const { data } = await supabase
      .from("friendships")
      .select("*, profiles:addressee_id(id, username, avatar_url, created_at)")
      .eq("requester_id", session.user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    set({ pendingOutgoing: (data as Friendship[]) ?? [] });
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchFriends(),
      get().fetchPendingIncoming(),
      get().fetchPendingOutgoing(),
    ]);
  },

  sendRequest: async (userId) => {
    const { session } = useAuthStore.getState();
    if (!session?.user) return { error: "Not logged in" };
    if (session.user.id === userId) return { error: "Cannot add yourself" };

    const existingAccepted = get().friends.some((friendship) =>
      friendshipIncludesUser(friendship, userId)
    );
    if (existingAccepted) return { error: "Already friends" };

    const existingPending = [
      ...get().pendingIncoming,
      ...get().pendingOutgoing,
    ].some((friendship) => friendshipIncludesUser(friendship, userId));
    if (existingPending) return { error: "Friend request already pending" };

    const { error } = await supabase.from("friendships").insert({
      requester_id: session.user.id,
      addressee_id: userId,
    });

    if (!error) {
      await get().fetchPendingOutgoing();
    }

    return { error: error?.message ?? null };
  },

  acceptRequest: async (id) => {
    const { data, error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", id)
      .select("id")
      .single();

    const message = mutationError(error, data, "Failed to accept request");
    if (message) return { error: message };

    set((state) => ({
      pendingIncoming: state.pendingIncoming.filter((f) => f.id !== id),
    }));
    await get().fetchFriends();
    return { error: null };
  },

  rejectRequest: async (id) => {
    const { data, error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", id)
      .select("id")
      .single();

    const message = mutationError(error, data, "Failed to reject request");
    if (message) return { error: message };

    set((state) => ({
      pendingIncoming: state.pendingIncoming.filter((f) => f.id !== id),
    }));
    return { error: null };
  },

  removeFriend: async (id) => {
    const { data, error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", id)
      .select("id")
      .single();

    const message = mutationError(error, data, "Failed to remove friend");
    if (message) return { error: message };

    set((state) => ({
      friends: state.friends.filter((f) => f.id !== id),
    }));
    return { error: null };
  },

  cancelRequest: async (id) => {
    const { data, error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", id)
      .select("id")
      .single();

    const message = mutationError(error, data, "Failed to cancel request");
    if (message) return { error: message };

    set((state) => ({
      pendingOutgoing: state.pendingOutgoing.filter((f) => f.id !== id),
    }));
    return { error: null };
  },
}));
