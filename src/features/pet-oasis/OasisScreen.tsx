// src/features/pet-oasis/OasisScreen.tsx  (route: src/app/(tabs)/PetOasis/index.tsx)
// Pet Oasis, built from the HUD mockup.
// Two arrangements of the SAME pieces, chosen by window shape:
//   portrait  (phones):           vitals / Mochi / mood / inventory, stacked
//   landscape (laptops, desktop): vitals across the top; mood | Mochi | inventory side by side
// No scrolling: everything fits above the tab bar; MochiStage shrinks or grows to fill the leftover height.

import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PetEvent } from '../../moodiBrain/stats';
import { getMochiMood, MochiMood } from '../../game/mochiBrain/mood';
import { colors, fonts, LAYOUT } from '../../shared/theme/theme';
import { Art } from '../../features/pet-oasis/components/Art';
import { HudFrame } from '../../features/pet-oasis/components/HudFrame';
import { SectionTab } from '../../features/pet-oasis/components/SectionTab';
import { VitalBar } from '../../features/pet-oasis/components/VitalBar';
import { RingGauge } from '../../features/pet-oasis/components/RingGauge';
import { MochiStage } from '../../features/pet-oasis/components/MochiStage';
import { InventoryItem, InventoryPanel } from '../../features/pet-oasis/components/InventoryPanel';
import { useSpotlight } from '../../shared/tutorial/SpotlightProvider';
import { OASIS_TUTORIAL } from '../../shared/tutorial/tutorialSteps';
import { hasSeenIntro, hasSeenTutorial, markTutorialSeen } from '../../shared/lib/onboarding';
import BottomNav from '../../components/BottomNav';
import { publishMoodiEvent } from '@/lib/notifications';
import { useAppState } from '@/moodiBrain/useAppState';
import { fetchPetState, savePetState } from '@/lib/petState';

const BACKDROP = require('../../../assets/images/pet-oasis/pet-oasis-backdrop.png');

// Text faces until the Mochi art per mood exists.
const MOCHI_PLACEHOLDER: Record<MochiMood, string> = {
  happy: '(^ â€¿ ^)', // require('../../assets/images/mochi/mochi-happy-1.png'),
  idle: '(â€¢ â€¿ â€¢)', // require('../../assets/images/mochi/mochi-idle-1.png'),
  sad: '(â€¢ ï¸µ â€¢)', // require('../../assets/images/mochi/mochi-sad-1.png'),
  sleeping: '(- â€¿ -) zZ', // require('../../assets/images/mochi/mochi-sleeping-1.png'),
  sick: '(â€¢ x â€¢)', // require('../../assets/images/mochi/mochi-sick-1.png'),
};

export default function OasisScreen() {
  const stats = useAppState((state) => state.petStats);
  const send = useAppState((state) => state.triggerPetEvent);
  const mood = getMochiMood(stats);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { registerTarget, start } = useSpotlight();
  const { tutorial } = useLocalSearchParams<{ tutorial?: string }>();
  const tutorialStarted = useRef(false);

  // On web, Expo pre-renders this screen on a server that doesn't know the window size.
  // Wait until we're in the browser before choosing a layout, so server and browser HTML match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const recordOasisActivity = (event: PetEvent, activity: string) => {
    send(event);
    void publishMoodiEvent({
      kind: 'pet',
      title: 'Mochi activity',
      body: activity,
      eventKey: `oasis:${event.type}:${Date.now()}`,
      shareWithParents: true,
    }).catch((error) => {
      console.warn('[MoodiNotifications] Oasis event failed', error);
    });
  };

  // Landscape when the window is wider than tall AND big enough to be a laptop/desktop/tablet.
  // The size checks keep a phone turned sideways in the compact portrait layout.
  const landscape = mounted && width > height && width >= LANDSCAPE_MIN_WIDTH && height >= LANDSCAPE_MIN_HEIGHT;

  // First-time order is enforced HERE, so it doesn't matter which path led to the Oasis:
  //   intro not seen yet       â†’ go to the intro (/onboarding) first
  //   intro seen, tutorial not â†’ run the spotlight tutorial (also runs when asked with ?tutorial=1)
  // Finishing OR skipping the tutorial marks it seen. The short delay lets the HUD lay out first; the
  // spotlight keeps re-measuring after that, so late layout changes are fine.
  useEffect(() => {
    if (!mounted || tutorialStarted.current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    Promise.all([hasSeenIntro(), hasSeenTutorial()])
      .catch(() => [true, true] as const) // storage unavailable: don't force anything
      .then(([introSeen, seen]) => {
        if (cancelled || tutorialStarted.current) return;
        if (!introSeen) {
          tutorialStarted.current = true; // don't re-check while we leave
          router.replace('/onboarding');
          return;
        }
        if (tutorial === '1' || !seen) {
          tutorialStarted.current = true;
          timer = setTimeout(() => start(OASIS_TUTORIAL, markTutorialSeen), 350);
        }
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [mounted, tutorial, start]);

  const items: InventoryItem[] = [
    {
      key: 'food',
      label: 'Food',
      icon: 'food',
      onPress: () => recordOasisActivity({ type: 'PET_FED_FOOD' }, 'You fed Mochi.'),
    },
    {
      key: 'snack',
      label: 'Snack',
      icon: 'snack',
      onPress: () => recordOasisActivity({ type: 'PET_FED_SNACKS' }, 'You gave Mochi a snack.'),
    },
    { key: 'clean', label: 'Clean Mochi', icon: 'brush', disabled: true },
  ];

  // ---- The pieces. Each is built once and placed by whichever layout is active. ----

  const vitals = (
    <View style={[styles.vitalsRow, landscape && styles.vitalsRowWide]}>
      <View style={landscape ? styles.cornerSlot : styles.half}>
        <VitalBar ref={registerTarget('meter-health')} label="HEALTH" value={stats.health} icon="heart" variant="gradient" />
      </View>
      <View style={landscape ? styles.cornerSlot : styles.half}>
        <VitalBar ref={registerTarget('meter-energy')} label="ENERGY" value={stats.energy} icon="energy" variant="segments" />
      </View>
    </View>
  );

  const mochi = (
    <MochiStage
      ref={registerTarget('mochi')}
      mood={mood}
      placeholder={MOCHI_PLACEHOLDER[mood]}
      maxWidth={landscape ? 520 : 300}
      maxMochi={landscape ? 300 : 200}
      height={landscape ? 300 : 220}
    />
  );

  const happiness = (
    <RingGauge
      ref={registerTarget('meter-happiness')}
      label="HAPPINESS"
      value={stats.happiness}
      icon="happyFace"
      size={landscape ? 120 : 88}
    />
  );

  const bond = (
    <VitalBar
      ref={registerTarget('meter-bond')}
      label="BOND"
      value={stats.bond}
      icon="bondHands"
      variant="chain"
      framedIcon={false}
      showValue={false}
    />
  );

  const inventory = (
    <InventoryPanel
      ref={registerTarget('action-bar')}
      targetRef={registerTarget}
      items={items}
      onSleep={() =>
        recordOasisActivity({ type: 'PET_RESTED' }, 'Mochi took a rest.')
      }
    />
  );

  // Server render and the browser's first render are both this plain background, so they match.
  if (!mounted) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <Image source={BACKDROP} resizeMode="cover" blurRadius={2.45} style={styles.fill} />
      <LinearGradient
        colors={['rgba(18,7,38,0.55)', 'rgba(18,7,38,0)', 'rgba(18,7,38,0.7)']}
        style={styles.fill}
        pointerEvents="none"
      />

      {/* No scrolling: the column fills the space above the tab bar, and MochiStage flexes to absorb what's left. */}
      <View style={[styles.column, landscape && styles.columnWide, { paddingTop: insets.top + (landscape ? 16 : 6), paddingBottom: LAYOUT.navBarSpace + insets.bottom }]}>
        <View style={styles.namePlate}>
          <Art name="sparkle" size={22} />
          
          <Text style={styles.name}>Mochi</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10}>
            <Art name="gear" size={20} />
          </Pressable>
        </View>

        <HudFrame tab="CORE VITALS" tabWidth={190} style={styles.mainFrame}>
          {vitals}

          {landscape ? (
            // LANDSCAPE: vitals in the top corners, Mochi in the open middle,
            // bottom row = Happiness (left) | Inventory + Sleep (center) | Bond (right)
            <>
              {mochi}
              <View style={styles.sectionGapWide}>
                <SectionTab title="DAILY MOOD" width={190} />
              </View>
              <View style={styles.bottomRowWide}>
                <View style={styles.sideSlot}>{happiness}</View>
                {inventory}
                <View style={styles.bondSlotWide}>{bond}</View>
              </View>
            </>
          ) : (
            // PORTRAIT: stacked
            <>
              {mochi}
              <View style={styles.sectionGap}>
                <SectionTab title="DAILY MOOD" width={190} />
              </View>
              <View style={styles.moodRow}>
                {happiness}
                <View style={styles.bondSlot}>{bond}</View>
              </View>
              <View style={styles.divider} />
              {inventory}
            </>
          )}
        </HudFrame>
      </View>
       <BottomNav />
    </View>
  );
}

const LANDSCAPE_MIN_WIDTH = 900;
const LANDSCAPE_MIN_HEIGHT = 500;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fill: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  // flex: 1 + no ScrollView = exactly one screen tall (the Tabs layout already excludes the tab bar)
  column: { flex: 1, width: '100%', maxWidth: LAYOUT.maxWidth, alignSelf: 'center', paddingHorizontal: 12, paddingBottom: 10, gap: 8 },
  columnWide: { maxWidth: LAYOUT.maxWidthWide, paddingHorizontal: 24, paddingBottom: 16, gap: 12 },
  namePlate: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: colors.frame,
    borderRadius: 12,
    backgroundColor: colors.panel,
  },
  name: {
    color: colors.title,
    fontFamily: fonts.display,
    fontSize: 26,
    fontWeight: '900',
    textShadowColor: 'rgba(255, 140, 220, 0.7)',
    textShadowRadius: 10,
  },
  mainFrame: { flex: 1, minHeight: 0 }, // allow MochiStage to shrink on short screens

  // shared
  vitalsRow: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },

  // portrait
  sectionGap: { marginTop: 4, marginBottom: 6, marginHorizontal: -12 }, // line runs edge to edge of the frame
  moodRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  bondSlot: { flex: 1 },
  divider: { height: 1.5, backgroundColor: colors.frame, marginVertical: 8, marginHorizontal: -12 },

  // landscape
  vitalsRowWide: { justifyContent: 'space-between' }, // health hugs the left edge, energy the right
  cornerSlot: { width: 320 },
  sectionGapWide: { marginTop: 4, marginBottom: 10, marginHorizontal: -12 },
  bottomRowWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  sideSlot: { width: 300, alignItems: 'center' },
  bondSlotWide: { width: 300 }, // no alignItems center here, or the bar shrinks to zero width
});

