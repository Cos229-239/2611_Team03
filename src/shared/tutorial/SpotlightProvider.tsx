// src/shared/tutorial/SpotlightProvider.tsx
// The engine behind the Pet Oasis tutorial.
//
// How it works:
// 1. Anything that can be highlighted registers itself by id:  <View ref={registerTarget('meter-health')} collapsable={false}>
// 2. Something calls start(steps, onDone). Each step lists the target ids to light up (the first one is the one
//    Moodi's bubble points at).
// 3. While a step is showing, the provider RE-MEASURES its targets every few hundred milliseconds, relative to
//    its own container. So highlights stay correct even when the layout settles late, the window is resized,
//    or the screen switches between portrait and landscape.
//
// Wrap the screen (or its layout) in <SpotlightProvider>. The overlay covers exactly the area the provider fills.

import { ComponentRef, createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SpotlightOverlay } from './SpotlightOverlay';

// The type React Native gives a View's ref. Works on both older and newer RN versions.
export type ViewHandle = ComponentRef<typeof View>;

export type Rect = { x: number; y: number; width: number; height: number };

export type MoodiPose = 'sit' | 'jump' | 'wave' | 'stand';

export type TutorialStep = {
  id: string;
  /** Target ids to light up. The FIRST is the one the bubble points at. Empty = centered bubble. */
  targets?: string[];
  /** Dim the rest of the screen? Default true. */
  dim?: boolean;
  /** "This is Mochi's <stat>" headline, e.g. 'Health'. */
  stat?: string;
  /** Shown under "Gained through:" */
  gainedThrough?: string;
  /** Free text instead of the stat layout (used for the closing line). */
  text?: string;
  /** Bold ending after `text`, e.g. 'Mochi.' */
  emphasis?: string;
  /** Moodi art beside the bubble, and which side of the bubble it sits on. */
  moodi?: MoodiPose;
  moodiSide?: 'left' | 'right';
};

export type Measured = {
  size: { w: number; h: number }; // the overlay area
  holes: Rect[]; // every target that could be measured, in overlay coordinates
  primary: Rect | null; // the first target (what the bubble points at), if measured
};

type SpotlightContextValue = {
  registerTarget: (id: string) => (node: ViewHandle | null) => void;
  start: (steps: TutorialStep[], onDone?: () => void) => void;
  isActive: boolean;
};

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

const REMEASURE_MS = 300;

export function SpotlightProvider({ children }: { children: ReactNode }) {
  const containerRef = useRef<ViewHandle | null>(null);
  const targets = useRef(new Map<string, ViewHandle>());
  const onDoneRef = useRef<(() => void) | undefined>(undefined);
  const warned = useRef(new Set<string>());
  const lastKey = useRef('');

  const [steps, setSteps] = useState<TutorialStep[]>([]);
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState<Measured | null>(null);

  const registerTarget = useCallback(
    (id: string) => (node: ViewHandle | null) => {
      if (node) targets.current.set(id, node);
      else targets.current.delete(id);
    },
    []
  );

  const current = steps[index];

  // Measure the overlay area, then every target of the current step relative to it.
  const measure = useCallback(() => {
    const step = steps[index];
    const container = containerRef.current;
    if (!step || !container) return;

    container.measureInWindow((ox, oy, cw, ch) => {
      const ids = step.targets ?? [];
      const results: (Rect | null)[] = ids.map(() => null);
      let pending = ids.length;

      const finish = () => {
        const next: Measured = {
          size: { w: cw, h: ch },
          holes: results.filter((r): r is Rect => r !== null && r.width > 0 && r.height > 0),
          primary: results[0] ?? null,
        };
        // Only re-render when something actually moved.
        const key = JSON.stringify(next);
        if (key !== lastKey.current) {
          lastKey.current = key;
          setMeasured(next);
        }
      };

      if (pending === 0) return finish();
      ids.forEach((id, i) => {
        const node = targets.current.get(id);
        if (!node) {
          if (!warned.current.has(id)) {
            warned.current.add(id);
            console.warn(`[Spotlight] no target registered with id "${id}"`);
          }
          if (--pending === 0) finish();
          return;
        }
        node.measureInWindow((x, y, width, height) => {
          results[i] = { x: x - ox, y: y - oy, width, height };
          if (--pending === 0) finish();
        });
      });
    });
  }, [steps, index]);

  // Keep measuring while a step is showing.
  useEffect(() => {
    if (!current) return;
    measure();
    const timer = setInterval(measure, REMEASURE_MS);
    return () => clearInterval(timer);
  }, [current, measure]);

  const start = useCallback((newSteps: TutorialStep[], onDone?: () => void) => {
    onDoneRef.current = onDone;
    warned.current.clear();
    lastKey.current = '';
    setMeasured(null);
    setIndex(0);
    setSteps(newSteps);
  }, []);

  const end = useCallback(() => {
    setSteps([]);
    setMeasured(null);
    onDoneRef.current?.();
  }, []);

  const next = useCallback(() => {
    if (index + 1 >= steps.length) {
      end();
      return;
    }
    lastKey.current = '';
    setMeasured(null);
    setIndex(index + 1);
  }, [index, steps.length, end]);

  return (
    <SpotlightContext.Provider value={{ registerTarget, start, isActive: steps.length > 0 }}>
      <View ref={containerRef} collapsable={false} style={{ flex: 1 }}>
        {children}
        {current && measured && (
          <SpotlightOverlay
            step={current}
            measured={measured}
            stepIndex={index}
            stepCount={steps.length}
            onNext={next}
            onSkip={end}
          />
        )}
      </View>
    </SpotlightContext.Provider>
  );
}

export function useSpotlight(): SpotlightContextValue {
  const ctx = useContext(SpotlightContext);
  if (!ctx) throw new Error('useSpotlight must be used inside <SpotlightProvider>');
  return ctx;
}
