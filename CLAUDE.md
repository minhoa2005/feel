# Feel — Social Feeling Card App

Mobile social media app where users post short feelings (text + mood emoji) and discover others' posts by swiping through a card stack.

## Stack
- React Native Expo SDK 56 (managed workflow)
- Expo Router v4 (file-based routing)
- Supabase (Auth + Postgres)
- Zustand (state management)
- NativeWind v4 (Tailwind CSS for RN)
- react-native-reanimated v3 + react-native-gesture-handler (swipe gestures)

## Commands
- `npx expo start` — dev server

## App Structure
```
app/
├── _layout.tsx              # Root layout (auth gate, GestureHandlerRootView)
├── user/
│   ├── _layout.tsx          # User stack
│   ├── home.tsx             # Home: blank card to post → swipeable feed
│   └── profile.tsx          # Profile: edit username, post history, delete
└── (auth)/
    ├── _layout.tsx          # Auth stack
    ├── login.tsx
    └── register.tsx
```

## Routes
- `/user/home` — main feed
- `/user/profile` — profile
- `/(auth)/login` — login
- `/(auth)/register` — register
