import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

/** Measures the available width so SVG charts can be drawn at real pixel size. */
export function useChartWidth(initial = 300) {
  const [width, setWidth] = useState(initial);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0) setWidth(w);
  }, []);
  return { width, onLayout };
}
