import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

/**
 * Responsive layout metrics tuned for Nothing Phone (3a) (~412–416dp wide, 20:9)
 * while scaling gracefully across compact (360dp) Android phones through tablets.
 */
export function useResponsiveLayout() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const isCompact = width < 380;
    const isWide = width >= 540;
    const horizontalPadding = isCompact ? 14 : isWide ? 24 : 16;
    const contentMaxWidth = 560;
    const usableWidth = Math.min(width, contentMaxWidth) - horizontalPadding * 2;

    return {
      width,
      height,
      isCompact,
      isWide,
      horizontalPadding,
      contentMaxWidth,
      usableWidth,
    };
  }, [height, width]);
}
