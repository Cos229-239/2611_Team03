// src/shared/tutorial/SpotlightOverlay.tsx
// Draws one tutorial step:
//  - the screen dimmed, with a rounded "glass" hole over EVERY target of the step (an SVG mask, so any number of holes)
//  - Moodi's angled HUD bubble next to the main target, with Moodi's pose beside it
//  - Skip (or Finish on the last step) pinned top-right, and progress dots at the bottom
// Taps on the app underneath are blocked: the user moves through with NEXT / DONE.

import { useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Mask, Polygon, Rect as SvgRect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MOODI_THEME } from '../../theme/moodiTheme';
import { colors, fonts } from '../theme/theme';
import { MOODI_POSES } from './moodiPoses';
import type { Measured, Rect, TutorialStep } from './SpotlightProvider';

const PAD = 6; // breathing room around each highlighted target
const HOLE_RADIUS = 18;
const DIM = 'rgba(8, 4, 22, 0.8)';
const GAP = 14; // space between the main target and the bubble
const BUBBLE_MAX_W = 380;
const CHAMFER = 14; // size of the bubble's cut corners
const MOODI_SIZE = 76;
const DOTS_RESERVE = 56; // keep the bubble clear of the progress dots

type Props = {
  step: TutorialStep;
  measured: Measured;
  stepIndex: number;
  stepCount: number;
  onNext: () => void;
  onSkip: () => void;
};

const pad = (r: Rect): Rect => ({ x: r.x - PAD, y: r.y - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });

export function SpotlightOverlay({ step, measured, stepIndex, stepCount, onNext, onSkip }: Props) {
  const insets = useSafeAreaInsets();
  const [bubble, setBubble] = useState({ w: 0, h: 0 });
  const { w: W, h: H } = measured.size;
  const isLast = stepIndex === stepCount - 1;
  const dim = step.dim !== false;
  const holes = measured.holes.map(pad);

  const onBubbleLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    const h = Math.round(e.nativeEvent.layout.height);
    setBubble((b) => (b.w === w && b.h === h ? b : { w, h }));
  };

  // ---- Bubble placement: below the main target if it fits, otherwise above; centered on it horizontally ----
  const bubbleW = Math.min(W - 32, BUBBLE_MAX_W);
  const topLimit = insets.top + 56; // clear of Skip
  const bottomLimit = H - DOTS_RESERVE - insets.bottom;
  let top: number;
  let left: number;
  if (measured.primary) {
    const p = pad(measured.primary);
    const below = p.y + p.height + GAP;
    top = below + bubble.h <= bottomLimit ? below : p.y - GAP - bubble.h;
    left = p.x + p.width / 2 - bubbleW / 2;
  } else {
    top = H * 0.5 - bubble.h / 2;
    left = W / 2 - bubbleW / 2;
  }
  top = Math.max(topLimit, Math.min(top, bottomLimit - bubble.h));
  left = Math.max(16, Math.min(left, W - bubbleW - 16));

  const pose = step.moodi ? MOODI_POSES[step.moodi] : undefined;
  const side = step.moodiSide ?? 'left';

  return (
    // Fills the provider's area and blocks taps on the app underneath.
    <View style={StyleSheet.absoluteFill}>
      {dim && (
        <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
          <Defs>
            <Mask id="spotlight-holes" x="0" y="0" width={W} height={H} maskUnits="userSpaceOnUse">
              <SvgRect x="0" y="0" width={W} height={H} fill="white" />
              {holes.map((r, i) => (
                <SvgRect key={i} x={r.x} y={r.y} width={r.width} height={r.height} rx={HOLE_RADIUS} fill="black" />
              ))}
            </Mask>
          </Defs>
          <SvgRect x="0" y="0" width={W} height={H} fill={DIM} mask="url(#spotlight-holes)" />
          {/* soft glass outline on each highlight */}
          {holes.map((r, i) => (
            <SvgRect
              key={`o${i}`}
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              rx={HOLE_RADIUS}
              fill="rgba(255,255,255,0.05)"
              stroke={i === 0 ? 'rgba(201,167,255,0.75)' : 'rgba(201,167,255,0.4)'}
              strokeWidth={1.5}
            />
          ))}
        </Svg>
      )}

      {/* Moodi's bubble. Hidden for the one frame before its size is known, so it never jumps. */}
      <View
        onLayout={onBubbleLayout}
        style={[styles.bubble, { width: bubbleW, top, left, opacity: bubble.h > 0 ? 1 : 0 }]}
      >
        {bubble.w > 0 && (
          <Svg width={bubble.w} height={bubble.h} style={StyleSheet.absoluteFill}>
            <Polygon
              points={chamfer(bubble.w, bubble.h)}
              fill="rgba(40, 22, 80, 0.94)"
              stroke={MOODI_THEME.colors.cardBorderHero}
              strokeWidth={1.5}
            />
          </Svg>
        )}

        {!pose && <Text style={styles.speaker}>MOODI</Text>}
        {step.stat ? (
          <>
            <Text style={styles.headline}>
              This is <Text style={styles.mochiName}>Mochi’s</Text> <Text style={styles.stat}>{step.stat}</Text>
            </Text>
            <Text style={styles.sub}>Gained through:</Text>
            <Text style={styles.reasons}>{step.gainedThrough}</Text>
          </>
        ) : (
          <Text style={styles.body}>
            {step.text}
            {step.emphasis ? <Text style={styles.mochiName}>{` ${step.emphasis}`}</Text> : null}
          </Text>
        )}

        <Pressable onPress={onNext} hitSlop={10} style={({ pressed }) => [styles.next, pressed && styles.pressed]}>
          <Text style={styles.nextText}>{isLast ? 'DONE »' : 'NEXT »'}</Text>
        </Pressable>

        {pose && (
          <Image
            source={pose}
            resizeMode="contain"
            style={[
              styles.moodi,
              side === 'left'
                ? { left: -MOODI_SIZE * 0.45, bottom: -MOODI_SIZE * 0.3 }
                : { right: -MOODI_SIZE * 0.35, top: -MOODI_SIZE * 0.5 },
            ]}
          />
        )}
      </View>

      {/* Skip, or Finish on the last step */}
      <Pressable
        onPress={isLast ? onNext : onSkip}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={isLast ? 'Finish tutorial' : 'Skip tutorial'}
        style={({ pressed }) => [styles.skip, { top: insets.top + 10 }, pressed && styles.pressed]}
      >
        <Text style={styles.skipText}>{isLast ? 'Finish »' : 'Skip »'}</Text>
      </Pressable>

      {/* Progress dots */}
      <View style={[styles.dots, { bottom: insets.bottom + 18 }]} pointerEvents="none">
        {Array.from({ length: stepCount }, (_, i) => (
          <View key={i} style={[styles.dot, i <= stepIndex && styles.dotDone]} />
        ))}
      </View>
    </View>
  );
}

// An octagon with the corners cut off: the HUD-panel look from the mockups.
function chamfer(w: number, h: number) {
  const c = CHAMFER;
  return `${c},0.75 ${w - c},0.75 ${w - 0.75},${c} ${w - 0.75},${h - c} ${w - c},${h - 0.75} ${c},${h - 0.75} 0.75,${h - c} 0.75,${c}`;
}

const T = MOODI_THEME.typography;

const styles = StyleSheet.create({
  bubble: {
    position: 'absolute',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 4,
  },
  speaker: { color: colors.label, fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 2 },
  headline: { color: '#ffffff', fontSize: T.label + 2, textAlign: 'center' },
  mochiName: { color: colors.title, fontFamily: fonts.display, fontWeight: '900' },
  stat: { color: colors.label, fontStyle: 'italic', textDecorationLine: 'underline' },
  sub: { color: MOODI_THEME.colors.textSecondary, fontSize: T.caption + 1, marginTop: 2 },
  reasons: { color: '#ffffff', fontSize: T.caption + 1, lineHeight: 18, textAlign: 'center' },
  body: { color: '#ffffff', fontSize: T.label + 1, lineHeight: 21, textAlign: 'center' },

  next: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 5,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.cardBorderHero,
    backgroundColor: 'rgba(20, 14, 44, 0.9)',
  },
  nextText: { color: MOODI_THEME.colors.textPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },

  moodi: { position: 'absolute', width: MOODI_SIZE, height: MOODI_SIZE },

  skip: {
    position: 'absolute',
    right: 14,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.cardBorderHero,
    backgroundColor: 'rgba(53, 16, 82, 0.9)',
  },
  skipText: { color: MOODI_THEME.colors.textPrimary, fontSize: T.label, fontWeight: '700' },
  pressed: { opacity: 0.7 },

  dots: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(201,167,255,0.3)' },
  dotDone: { backgroundColor: colors.label },
});
