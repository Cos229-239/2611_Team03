// src/components/hud/VitalBar.tsx
// Icon + label + bar. Three bar styles from the design:
//   'gradient' (health), 'segments' (energy), 'chain' (bond)

import { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts } from '../../../shared/theme/theme';
import type { ArtKey } from '../art';
import type { ViewHandle } from '../../../shared/tutorial/SpotlightProvider';
import { Art } from './Art';

type Variant = 'gradient' | 'segments' | 'chain';

type Props = {
  label: string;
  value: number;
  max?: number;
  icon: ArtKey;
  variant: Variant;
  framedIcon?: boolean; // circle ring around the icon (health/energy). Bond has none.
  showValue?: boolean; // "100/100" next to the label
};

const SEGMENTS = 10;
const CHAIN_LINKS = 6;

export const VitalBar = forwardRef<ViewHandle, Props>(function VitalBar(
  { label, value, max = 100, icon, variant, framedIcon = true, showValue = true },
  ref
) {
  const pct = Math.max(0, Math.min(1, value / max));

  return (
    <View ref={ref} collapsable={false} style={styles.row}>
      {framedIcon ? (
        <View style={styles.iconRing}>
          <Art name={icon} size={26} />
        </View>
      ) : (
        <View style={styles.iconBare}>
          <Art name={icon} size={34} />
        </View>
      )}

      <View style={styles.body}>
        <View style={[styles.labelRow, !showValue && styles.labelCentered]}>
          <Text style={styles.label}>{label}</Text>
          {showValue && <Text style={styles.value}>{`${Math.round(value)}/${max}`}</Text>}
        </View>
        <Bar variant={variant} pct={pct} />
      </View>
    </View>
  );
});

function Bar({ variant, pct }: { variant: Variant; pct: number }) {
  if (variant === 'gradient') {
    return (
      <View style={styles.track}>
        <LinearGradient
          colors={[colors.accent, colors.mint]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${pct * 100}%` }]}
        />
      </View>
    );
  }

  if (variant === 'segments') {
    const lit = Math.round(pct * SEGMENTS);
    return (
      <View style={[styles.track, styles.segTrack]}>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <View
            key={i}
            style={[
              styles.segment,
              { backgroundColor: i < lit ? lerpColor(colors.accent, colors.mint, i / (SEGMENTS - 1)) : 'transparent' },
            ]}
          />
        ))}
      </View>
    );
  }

  // chain
  const lit = Math.round(pct * CHAIN_LINKS);
  return (
    <View style={[styles.track, styles.chainTrack]}>
      {Array.from({ length: CHAIN_LINKS }, (_, i) => (
        <View
          key={i}
          style={[styles.link, i > 0 && styles.linkOverlap, { borderColor: i < lit ? colors.mint : colors.frameSoft }]}
        />
      ))}
    </View>
  );
}

// Blend two #rrggbb colors. t = 0 gives a, t = 1 gives b.
function lerpColor(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mixed = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

const ICON = 42;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconRing: {
    width: ICON,
    height: ICON,
    borderRadius: ICON / 2,
    borderWidth: 2,
    borderColor: colors.frame,
    backgroundColor: colors.panelDeep,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -5, // tucks the bar's left edge under the ring, like the design
    zIndex: 1,
  },
  iconBare: { marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 3 },
  labelRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, paddingLeft: 8 },
  labelCentered: { justifyContent: 'center', paddingLeft: 0 },
  label: { color: colors.label, fontFamily: fonts.hud, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  value: { color: colors.value, fontFamily: fonts.hud, fontSize: 8, fontWeight: '700' },
  track: {
    height: 16,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.frame,
    backgroundColor: colors.track,
    padding: 2,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
  segTrack: { flexDirection: 'row', gap: 2 },
  segment: { flex: 1, borderRadius: 2, transform: [{ skewX: '-20deg' }] },
  chainTrack: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  link: { width: 20, height: 10, borderRadius: 5, borderWidth: 2 },
  linkOverlap: { marginLeft: -5 },
});
