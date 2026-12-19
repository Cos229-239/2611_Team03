// src/components/hud/RingGauge.tsx
// Circular progress ring around an icon, with label and value underneath (Happiness).

import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { colors, fonts } from '../../../shared/theme/theme';
import type { ArtKey } from '../art';
import type { ViewHandle } from '../../../shared/tutorial/SpotlightProvider';
import { Art } from './Art';

type Props = { label: string; value: number; max?: number; icon: ArtKey; size?: number };

const STROKE = 8;

export const RingGauge = forwardRef<ViewHandle, Props>(function RingGauge(
  { label, value, max = 100, icon, size = 88 },
  ref
) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = (size - STROKE) / 2;
  const c = size / 2;
  const circumference = 2 * Math.PI * r;

  return (
    <View ref={ref} collapsable={false} style={styles.wrap}>
      {/* This box centers the icon in normal layout. Only the ring drawing is absolutely positioned.
          The whole SVG is rotated -90deg so progress starts at 12 o'clock (works on iOS, Android AND web). */}
      <View style={[styles.ringBox, { width: size, height: size }]}>
        <Svg width={size} height={size} style={[styles.ring, { transform: [{ rotate: '-90deg' }] }]}>
          <Defs>
            <SvgGradient id="ringFill" x1="1" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.mint} />
              <Stop offset="1" stopColor={colors.accent} />
            </SvgGradient>
          </Defs>
          <Circle cx={c} cy={c} r={r} stroke={colors.frameSoft} strokeWidth={STROKE} fill="none" />
          <Circle
            cx={c}
            cy={c}
            r={r}
            stroke="url(#ringFill)"
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - pct)}
          />
          <Circle cx={c} cy={c} r={r - STROKE} stroke={colors.frame} strokeWidth={1.5} fill={colors.panelDeep} />
        </Svg>
        <Art name={icon} size={size * 0.55} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{`${Math.round(value)}/${max}`}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  ringBox: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: 0, left: 0 },
  label: { marginTop: 4, color: colors.label, fontFamily: fonts.hud, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  value: { color: colors.value, fontFamily: fonts.hud, fontSize: 9, fontWeight: '700' },
});
