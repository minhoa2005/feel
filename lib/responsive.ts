import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

const BASE_WIDTH = 390;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function round(value: number) {
  return Math.round(value);
}

export function useResponsiveMetrics() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const shortestSide = Math.min(width, height);
    const scale = clamp(shortestSide / BASE_WIDTH, 0.86, 1.12);
    const pagePadding = round(clamp(20 * scale, 16, 28));
    const contentMaxWidth = round(clamp(430 * scale, 360, 480));
    const contentWidth = round(Math.min(width - pagePadding * 2, contentMaxWidth));
    const cardSize = round(
      clamp(
        Math.min(width - pagePadding * 2, height * 0.42, 420),
        244,
        420,
      ),
    );

    return {
      width,
      height,
      scale,
      pagePadding,
      contentWidth,
      contentMaxWidth,
      topBarHeight: round(clamp(66 * scale, 58, 74)),
      iconButton: round(clamp(40 * scale, 36, 44)),
      avatar: round(clamp(42 * scale, 36, 46)),
      profileAvatar: round(clamp(72 * scale, 60, 82)),
      cardSize,
      space: {
        xxs: round(clamp(4 * scale, 3, 5)),
        xs: round(clamp(8 * scale, 6, 10)),
        sm: round(clamp(12 * scale, 9, 14)),
        md: round(clamp(16 * scale, 12, 18)),
        lg: round(clamp(20 * scale, 16, 24)),
        xl: round(clamp(24 * scale, 18, 28)),
        xxl: round(clamp(32 * scale, 24, 40)),
      },
      radius: {
        sm: round(clamp(10 * scale, 9, 12)),
        md: round(clamp(14 * scale, 12, 16)),
        lg: round(clamp(16 * scale, 14, 18)),
        xl: round(clamp(24 * scale, 20, 26)),
      },
      font: {
        xxs: round(clamp(11 * scale, 10, 12)),
        xs: round(clamp(12 * scale, 11, 13)),
        sm: round(clamp(14 * scale, 13, 15)),
        md: round(clamp(16 * scale, 14, 17)),
        lg: round(clamp(18 * scale, 16, 20)),
        xl: round(clamp(24 * scale, 21, 26)),
        title: round(clamp(32 * scale, 28, 34)),
      },
    };
  }, [height, width]);
}

export type ResponsiveMetrics = ReturnType<typeof useResponsiveMetrics>;
