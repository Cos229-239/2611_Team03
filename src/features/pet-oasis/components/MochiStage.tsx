// src/components/hud/MochiStage.tsx
// Mochi in the center: glow, two side arcs, and a platform underneath.
// It FLEXES: it takes whatever height is left on screen and sizes its drawing to fit.
// That is what lets the whole Oasis fit without scrolling on any phone.

import { forwardRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { colors } from '../../../shared/theme/theme';
import type { ViewHandle } from '../../../shared/tutorial/SpotlightProvider';
import { Art } from './Art';
import type { MochiMood } from '../../../game/mochiBrain/mood';
import { MOCHI_BY_MOOD } from '../art';


type Props = {
  placeholder: string;
  mood: MochiMood;         
  maxWidth?: number; // drawing width cap (portrait ~300, landscape wider)
  maxMochi?: number; // Mochi art size cap
  height?: number; // preferred stage height; shrinks below this on short screens
};

// Point on a circle. 0deg = 12 o'clock, increasing clockwise.
function polar(cx: number, cy: number, r: number, deg: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arcPath(cx: number, cy: number, r: number, fromDeg: number, toDeg: number) {
  const s = polar(cx, cy, r, fromDeg);
  const e = polar(cx, cy, r, toDeg);
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

export const MochiStage = forwardRef<ViewHandle, Props>(function MochiStage(
  { placeholder, mood, maxWidth = 300, maxMochi = 200, height: preferred = 220 },
  ref
) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
  const w = Math.round(e.nativeEvent.layout.width);
  const h = Math.round(e.nativeEvent.layout.height);
  // Only update when the size really changed, so React doesn't re-render forever.
  setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
};

  // Drawing area: as wide as the box allows (up to maxWidth), as tall as the box.
  const w = Math.min(box.w, maxWidth);
  const h = box.h;
  const cx = w / 2;
  const cy = h * 0.46;
  const r = Math.min(w, h) * 0.44;
  const mochiSize = Math.min(h * 0.62, w * 0.6, maxMochi);
  const glow = mochiSize * 0.85;

  return (
    <View ref={ref} collapsable={false} style={[styles.wrap, { flexBasis: preferred }]} onLayout={onLayout}>
      {h > 0 && (
        <View style={[styles.stage, { width: w, height: h }]}>
          <Svg width={w} height={h} style={styles.drawing}>
            <Path d={arcPath(cx, cy, r, 222, 318)} stroke={colors.mint} strokeWidth={2.5} strokeLinecap="round" fill="none" opacity={0.8} />
            <Path d={arcPath(cx, cy, r, 42, 138)} stroke={colors.mint} strokeWidth={2.5} strokeLinecap="round" fill="none" opacity={0.8} />
            <Ellipse cx={cx} cy={h * 0.86} rx={w * 0.34} ry={Math.max(8, h * 0.06)} stroke={colors.accent} strokeWidth={2} fill={colors.accent} fillOpacity={0.12} />
            <Ellipse cx={cx} cy={h * 0.86} rx={w * 0.22} ry={Math.max(5, h * 0.035)} stroke={colors.accent} strokeWidth={1.2} fill="none" opacity={0.7} />
          </Svg>
          <View style={[styles.glow, { width: glow, height: glow, borderRadius: glow / 2, top: cy - glow / 2 }]} />
          {/* Mochi sits in normal layout, centered on the arcs' center line */}
          <View style={[styles.mochiBox, { height: cy * 2 }]}>
            <Art name="mochi" size={mochiSize} source={MOCHI_BY_MOOD[mood]} fallbackText={placeholder} />
          </View>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  // Starts at its preferred height, never grows past it, shrinks (down to 90) if the screen is short.
wrap: { flexGrow: 1, flexShrink: 1, minHeight: 90, alignItems: 'center' },
  // Absolute: the drawing sits ON the measured box and can't change its size.
  stage: { position: 'absolute', top: 0, alignItems: 'center' },
  drawing: { position: 'absolute', top: 0, left: 0 },
  glow: { position: 'absolute', alignSelf: 'center', backgroundColor: 'rgba(179, 136, 255, 0.22)' },
  mochiBox: { width: '100%', alignItems: 'center', justifyContent: 'center' },
});
