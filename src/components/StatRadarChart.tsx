import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';

import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_KEYS, STAT_META } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { PlayerStats } from '@/types/system';

interface StatRadarChartProps {
  stats: PlayerStats;
  size?: number;
}

const LEVELS = [0.25, 0.5, 0.75, 1];

function polarToCartesian(cx: number, cy: number, radius: number, index: number, total: number) {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

export function StatRadarChart({ stats, size = 236 }: StatRadarChartProps) {
  const { theme } = useSystemStore();
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = size * 0.32;
  const labelRadius = size * 0.44;
  const total = STAT_KEYS.length;

  const maxStat = useMemo(() => Math.max(5, ...STAT_KEYS.map((k) => stats[k])), [stats]);

  const dataPoints = useMemo(
    () =>
      STAT_KEYS.map((key, i) => {
        const normalized = Math.min(1, Math.max(0.08, stats[key] / maxStat));
        return { key, value: stats[key], ...polarToCartesian(cx, cy, maxRadius * normalized, i, total) };
      }),
    [cx, cy, maxRadius, maxStat, stats, total],
  );

  const dataPolygon = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const gridColor =
    theme.mode === 'light' ? 'rgba(38, 42, 52, 0.09)' : 'rgba(255, 255, 255, 0.09)';

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {LEVELS.map((lvl) => {
          const pts = STAT_KEYS.map((_, i) => {
            const p = polarToCartesian(cx, cy, maxRadius * lvl, i, total);
            return `${p.x},${p.y}`;
          }).join(' ');
          return <Polygon key={lvl} points={pts} fill="none" stroke={gridColor} strokeWidth={1} />;
        })}

        {STAT_KEYS.map((key, i) => {
          const outer = polarToCartesian(cx, cy, maxRadius, i, total);
          return <Line key={key} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke={gridColor} strokeWidth={1} />;
        })}

        <Polygon points={dataPolygon} fill={theme.cyanSoft} stroke={theme.cyan} strokeWidth={2} />

        {dataPoints.map((p) => (
          <Circle
            key={p.key}
            cx={p.x}
            cy={p.y}
            r={3.8}
            fill={STAT_META[p.key].color}
            stroke={theme.card}
            strokeWidth={1.5}
          />
        ))}
      </Svg>

      {STAT_KEYS.map((key, i) => {
        const pos = polarToCartesian(cx, cy, labelRadius, i, total);
        return (
          <View
            key={key}
            pointerEvents="none"
            style={[styles.labelWrap, { left: pos.x - 28, top: pos.y - 16 }]}
          >
            <Text style={[styles.labelKey, { color: STAT_META[key].color }]}>
              {LIFE_PILLARS[key].shortLabel}
            </Text>
            <Text style={[styles.labelVal, { color: theme.textPrimary }]}>{stats[key]}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center', position: 'relative' },
  labelWrap: { position: 'absolute', width: 56, alignItems: 'center' },
  labelKey: { fontSize: 11, fontFamily: FONTS.bold },
  labelVal: { fontSize: 12.5, fontFamily: FONTS.extrabold },
});
