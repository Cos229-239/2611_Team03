// src/features/onboarding/OnboardingScreen.tsx
// Moodi + Mochi intro (2 pages), shown before the Pet Oasis tutorial.
//
// Two sets of art, picked by the shape of the space:
//   LANDSCAPE (laptop/desktop): wide art, characters on the LEFT, text panel in the empty RIGHT side.
//   PORTRAIT  (phone/tablet):   tall art, Moodi on top, Mochi below. The text sits in the empty band
//                               BETWEEN them and the main button sits in the empty space BELOW Mochi.
// Portrait positions are fractions of the IMAGE height (measured from the art), so they stay lined up
// with the characters on any phone shape.
// "Skip intro" is pinned top-right on every page. The team's BottomNav sits at the bottom.

import { useState } from 'react';
import { Image, ImageSourcePropType, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MOODI_THEME } from '../../theme/moodiTheme';
import { markIntroSeen, markTutorialSeen } from '../../shared/lib/onboarding';
// ⚠️ Match these two paths to where Button and BottomNav live in dev (copy the import line another screen uses):
import Button from '../../components/button';

// ---- Art sizes ----
const LAND = { w: 1344, h: 756 }; // landscape images
const PORT = { w: 440, h: 956 }; // portrait images
const ART_EDGE_COLOR = '#171436'; // matches the images' dark edges, so letterboxing is seamless

type Page = {
  landscape: ImageSourcePropType;
  portrait: ImageSourcePropType;
  // Portrait layout, as fractions of the portrait image's height (measured from the art):
  textBand: readonly [number, number]; // empty band between Moodi (top) and Mochi (bottom)
  buttonTop: number; // where the empty space below Mochi starts
  kicker: string;
  title: string;
  body: string;
  primary: string;
};

const PAGES: readonly Page[] = [
  {
    landscape: require('../../../assets/images/onboarding/onboarding-landscape-1.png'),
    portrait: require('../../../assets/images/onboarding/onboarding-portrait-1.png'),
    textBand: [0.43, 0.63],
    buttonTop: 0.83,
    kicker: 'MEET YOUR COACH',
    title: "Hi, I'm Moodi!",
    body: "I'm your personal coach, here to help you set goals, keep your commitments, and take care of Mochi.",
    primary: 'Next',
  },
  {
    landscape: require('../../../assets/images/onboarding/onboarding-landscape-2.png'),
    portrait: require('../../../assets/images/onboarding/onboarding-portrait-2.png'),
    textBand: [0.45, 0.66],
    buttonTop: 0.8,
    kicker: 'MEET YOUR COMPANION',
    title: 'This is Mochi.',
    body: "Mochi is your pet companion. How Mochi feels depends on how you show up. Let's get you two acquainted.",
    primary: "Let's go!",
  },
];

// Landscape art when the space is wider than tall AND wide enough for art + panel side by side.
const LANDSCAPE_MIN_WIDTH = 700;
// Portrait art fills the screen (cropping a little) on phone-shaped screens. On wider portrait screens
// (tablets) it's fit to the height instead, so the art never gets cropped away from the text.
const PORTRAIT_COVER_MAX_ASPECT = 0.62;
const BUTTON_ZONE = 90; // height her Button needs (80) + a little breathing room
const COMPACT_TEXT_BAND = 140; // below this gap height (px), the kicker line is hidden

type Rect = { left: number; top: number; width: number; height: number };

function landscapeRect(w: number, h: number): Rect {
  const height = Math.max(w / (LAND.w / LAND.h), h); // cover...
  const width = height * (LAND.w / LAND.h);
  return { left: 0, top: (h - height) / 2, width, height }; // ...anchored LEFT so the characters stay
}

function portraitRect(w: number, h: number): Rect {
  const scale = w / h <= PORTRAIT_COVER_MAX_ASPECT ? Math.max(w / PORT.w, h / PORT.h) : h / PORT.h;
  const width = PORT.w * scale;
  const height = PORT.h * scale;
  return { left: (w - width) / 2, top: (h - height) / 2, width, height }; // centered
}

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    const h = Math.round(e.nativeEvent.layout.height);
    setBox((b) => (b.w === w && b.h === h ? b : { w, h })); // only update on a real size change
  };

  const current = PAGES[page];
  const isLast = page === PAGES.length - 1;
  const landscape = box.w > box.h && box.w >= LANDSCAPE_MIN_WIDTH;

  const next = async () => {
    if (!isLast) {
      setPage(page + 1);
      return;
    }
    await markIntroSeen(); // the Oasis checks this, so the intro always comes before the tutorial
    // Hand off to the entry gate, which forwards to the Pet Oasis with the spotlight tutorial on.
    router.replace({ pathname: '/', params: { tutorial: '1' } });
  };

  const skip = async () => {
    await markIntroSeen();
    await markTutorialSeen(); // skipping the intro skips the spotlight tutorial too
    router.replace({ pathname: '/', params: { tutorial: '1' } });
  };

  const dots = (
    <View style={styles.dots}>
      {PAGES.map((_, i) => (
        <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
      ))}
    </View>
  );

  const copy = (big: boolean, showKicker = true) => (
    <>
      {showKicker && <Text style={styles.kicker}>{current.kicker}</Text>}
      <Text style={[styles.title, big && styles.titleBig]}>{current.title}</Text>
      <Text style={[styles.body, !big && styles.bodyCompact]}>{current.body}</Text>
    </>
  );

  let content = null;
  if (box.w > 0) {
    if (landscape) {
      const r = landscapeRect(box.w, box.h);
      content = (
        <>
          <Image source={current.landscape} resizeMode="cover" style={[styles.abs, r]} />
          <View style={styles.landscapeRight}>
            <View style={styles.panel}>
              {copy(true)}
              {dots}
              <Button label={current.primary} theme="primary" onPress={next} />
            </View>
          </View>
        </>
      );
    } else {
      const r = portraitRect(box.w, box.h);
      const toY = (f: number) => r.top + f * r.height; // image fraction → screen y
      const textTop = toY(current.textBand[0]);
      const textBottom = toY(current.textBand[1]);
      // Button goes just below Mochi, but never past the bottom of the screen.
      const buttonTop = Math.min(toY(current.buttonTop), box.h - BUTTON_ZONE - insets.bottom);
      const sideInset = Math.max(r.left, 0) + 20;
      // Short phones (e.g. iPhone SE) leave a smaller gap between Moodi and Mochi: drop the kicker line to fit.
      const roomy = textBottom - textTop >= COMPACT_TEXT_BAND;

      content = (
        <>
          <Image source={current.portrait} resizeMode="cover" style={[styles.abs, r]} />
          <View style={[styles.abs, styles.textBand, { top: textTop, height: textBottom - textTop, left: sideInset, right: sideInset }]}>
            {copy(false, roomy)}
          </View>
          <View style={[styles.abs, styles.buttonZone, { top: buttonTop, left: 0, right: 0 }]}>
            {dots}
            <Button label={current.primary} theme="primary" onPress={next} />
          </View>
        </>
      );
    }
  }

  return (
    <View style={styles.root}>
      {/* Measured stage: everything inside is sized from this measurement.
          Before the first measurement (and during web server rendering) it's just the background color. */}
      <View style={styles.stage} onLayout={onLayout}>
        {content}

        {/* Skip, pinned top-right on every page. Her Button is a fixed 320×80, too big for a corner,
            so this is a compact version built from the same theme tokens (gold border, ghost fill). */}
        {box.w > 0 && (
          <Pressable
            onPress={skip}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Skip intro"
            style={({ pressed }) => [styles.skip, { top: insets.top + 12 }, pressed && styles.skipPressed]}
          >
            <Text style={styles.skipText}>Skip intro</Text>
          </Pressable>
        )}
      </View>

      {/* Team nav bar. It uses width: '100%' plus 14px side margins, which would run 28px off the right edge;
          this wrapper is 28px narrower so it lands exactly in place. */}
      <View style={{ marginRight: 28 }}>
      </View>
    </View>
  );
}

const C = MOODI_THEME.colors;
const T = MOODI_THEME.typography;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ART_EDGE_COLOR },
  stage: { flex: 1, overflow: 'hidden' },
  abs: { position: 'absolute' },

  // ---- landscape ----
  landscapeRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: '46%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
    gap: 10,
    padding: MOODI_THEME.spacing.heroPadding,
    borderRadius: MOODI_THEME.radius.hero,
    backgroundColor: 'rgba(69, 16, 109, 0.45)', // cardBgHero, translucent so the art's glow shows through
    borderWidth: 1.5,
    borderColor: C.cardBorderHero,
  },

  // ---- portrait ----
  textBand: { justifyContent: 'center', alignItems: 'center', gap: 6 },
  buttonZone: { alignItems: 'center', gap: 4 },

  // ---- shared text ----
  kicker: { color: C.textLabel, fontSize: T.caption, fontWeight: '800', letterSpacing: 2 },
  title: { color: C.gold, fontSize: T.screenTitle, fontWeight: '900', textAlign: 'center' },
  titleBig: { fontSize: T.heroTitle },
  body: { color: C.textSecondary, fontSize: T.body + 1, lineHeight: 22, textAlign: 'center' },
  bodyCompact: { fontSize: T.body, lineHeight: 20, maxWidth: 340 },

  dots: { flexDirection: 'row', gap: 8, marginVertical: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotActive: { width: 22, backgroundColor: C.gold },

  // ---- skip ----
  skip: {
    position: 'absolute',
    right: 14,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    borderWidth: 2,
    borderColor: C.gold,
    backgroundColor: C.ghostBg,
  },
  skipPressed: { opacity: 0.7 },
  skipText: { color: C.textPrimary, fontSize: T.label, fontWeight: '700' },
});
