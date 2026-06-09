import { Text, View } from "react-native";

interface AvatarProps {
  username: string;
  size?: number;
}

export function Avatar({ username, size = 40 }: AvatarProps) {
  const initial = username?.charAt(0)?.toUpperCase() ?? "?";

  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 2 }}
      className="bg-primary items-center justify-center"
    >
      <Text
        style={{ fontSize: size * 0.4 }}
        className="text-white font-bold"
      >
        {initial}
      </Text>
    </View>
  );
}
