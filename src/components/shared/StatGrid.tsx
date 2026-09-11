import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/constants/spacing';
import { useResponsive } from '@/hooks/useResponsive';

/**
 * Responsive column count for any mobile stat grid (R: "Mobile Stats -
 * Responsive Layout Fix"). Chunked-row rendering (see StatGrid below) means
 * this is the ONLY place column math lives - no per-screen percentage
 * widths that can overflow once gaps are added.
 */
export function useStatGridColumns(options?: { narrow?: number; phone?: number; tablet?: number; largeTablet?: number }): number {
  const { width, isTablet, isLargeTablet } = useResponsive();
  const narrow = options?.narrow ?? 2;
  const phone = options?.phone ?? 3;
  const tablet = options?.tablet ?? 4;
  const largeTablet = options?.largeTablet ?? 6;

  if (isLargeTablet) return largeTablet;
  if (isTablet) return tablet;
  // Extremely narrow safety floor - collapse to a single column rather than
  // ever letting cards get too cramped to read.
  if (width < 300) return 1;
  if (width < 360) return narrow;
  return phone;
}

/**
 * Shared stat-card grid: chunks items into fixed-column rows and lets
 * flexbox (flex: 1 + gap) divide each row's width exactly, so cards can
 * never overflow regardless of screen width or gap size - unlike percentage
 * widths (e.g. "31.6%"), which don't account for the gap between items and
 * can overflow narrow screens by a few pixels.
 */
export function StatGrid<T>({
  items,
  columns,
  keyExtractor,
  renderItem,
}: {
  items: T[];
  columns: number;
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
}) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += columns) {
    rows.push(items.slice(i, i + columns));
  }

  return (
    <View style={styles.grid}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((item, i) => {
            const index = rowIndex * columns + i;
            return (
              <View key={keyExtractor(item, index)} style={styles.cell}>
                {renderItem(item, index)}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
});
