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

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  loading: true,
  hasMore: true,

  reset: () => set({ posts: [], loading: true, hasMore: true }),

  fetchPosts: async (reset = true) => {
    if (reset) set({ loading: true });

    const { data } = await supabase
      .from("posts")
      .select("*, profiles:user_id(id, username, avatar_url)")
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

    set({ loading: true });

    const { data } = await supabase
      .from("posts")
      .select("*, profiles:user_id(id, username, avatar_url)")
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
  pending: Friendship[];
  searchResults: Profile[];
  searching: boolean;
  loadingPending: boolean;
  reset: () => void;
  searchUsers: (query: string) => Promise<void>;
  clearSearch: () => void;
  fetchPending: () => Promise<void>;
  sendRequest: (userId: string) => Promise<{ error: string | null }>;
  acceptRequest: (id: string) => Promise<void>;
  rejectRequest: (id: string) => Promise<void>;
}

export const useFriendsStore = create<FriendsState>((set, get) => ({
  pending: [],
  searchResults: [],
  searching: false,
  loadingPending: false,

  reset: () => set({ pending: [], searchResults: [], searching: false, loadingPending: false }),

  searchUsers: async (query) => {
    if (!query.trim()) {
      set({ searchResults: [], searching: false });
      return;
    }
    set({ searching: true });
    const { session } = useAuthStore.getState();
    if (!session?.user) return;

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", `%${query.trim()}%`)
      .neq("id", session.user.id)
      .limit(20);

    set({ searchResults: data ?? [], searching: false });
  },

  clearSearch: () => set({ searchResults: [], searching: false }),

  fetchPending: async () => {
    set({ loadingPending: true });
    const { session } = useAuthStore.getState();
    if (!session?.user) return;

    const { data } = await supabase
      .from("friendships")
      .select("*, profiles:requester_id(id, username, avatar_url, created_at)")
      .eq("addressee_id", session.user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    set({ pending: (data as Friendship[]) ?? [], loadingPending: false });
  },

  sendRequest: async (userId) => {
    const { session } = useAuthStore.getState();
    if (!session?.user) return { error: "Not logged in" };

    const { error } = await supabase.from("friendships").insert({
      requester_id: session.user.id,
      addressee_id: userId,
    });

    return { error: error?.message ?? null };
  },

  acceptRequest: async (id) => {
    await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", id);

    set((state) => ({
      pending: state.pending.filter((f) => f.id !== id),
    }));
  },

  rejectRequest: async (id) => {
    await supabase.from("friendships").delete().eq("id", id);

    set((state) => ({
      pending: state.pending.filter((f) => f.id !== id),
    }));
  },
}));
