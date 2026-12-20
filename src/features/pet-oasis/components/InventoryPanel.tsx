// src/features/pet-oasis/components/InventoryPanel.tsx
// "INVENTORY & INTERACTION": 1x3 item tiles (each with a count badge) + a Sleep button. X collapses the panel.

import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../shared/theme/theme';
import type { ArtKey } from '../art';
import type { ViewHandle } from '../../../shared/tutorial/SpotlightProvider';
import { Art } from './Art';

export type InventoryItem = {
  key: string;
  label: string; // for accessibility; the design shows icons only
  icon: ArtKey;
  onPress?: () => void;
  disabled?: boolean;
  /** How many you have. Shows a ×N badge; at 0 the tile is greyed out and can't be tapped. Omit for no badge. */
  count?: number;
};

type Props = {
  items: InventoryItem[];
  onSleep: () => void;
  sleepDisabled?: boolean; // e.g. while Mochi is already asleep
  sleepLabel?: string;
  /** Lets the tutorial highlight single items: ids 'item-<key>' (e.g. 'item-food') and 'sleep-button'. */
  targetRef?: (id: string) => (node: ViewHandle | null) => void;
};

const TILE = 60;

export const InventoryPanel = forwardRef<ViewHandle, Props>(function InventoryPanel(
  { items, onSleep, sleepDisabled = false, sleepLabel = 'SLEEP', targetRef },
  ref
) {
  const [open, setOpen] = useState(true);

  return (
    <View ref={ref} collapsable={false} style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>INVENTORY & INTERACTION</Text>
        <Pressable
          onPress={() => setOpen((o) => !o)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={open ? 'Collapse inventory' : 'Expand inventory'}
        >
          <Text style={styles.close}>{open ? '✕' : '▾'}</Text>
        </Pressable>
      </View>

      {open && (
        <>
          <View style={styles.tiles}>
            {items.map((item) => {
              const outOfStock = item.count !== undefined && item.count <= 0;
              const disabled = item.disabled || outOfStock;
              const a11yLabel = item.disabled
                ? `${item.label} (coming soon)`
                : item.count !== undefined
                  ? `${item.label}, ${item.count} left`
                  : item.label;
              return (
                <Pressable
                  key={item.key}
                  ref={targetRef?.(`item-${item.key}`)}
                  collapsable={false}
                  onPress={item.onPress}
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityLabel={a11yLabel}
                  accessibilityState={{ disabled }}
                  style={({ pressed }) => [
                    styles.tile,
                    pressed && !disabled && styles.tilePressed,
                    disabled && styles.tileDisabled,
                  ]}
                >
                  <Art name={item.icon} size={42} />
                  {disabled && <View style={styles.disabledVeil} pointerEvents="none" />}
                  {item.count !== undefined && !item.disabled && (
                    <View style={styles.badge} pointerEvents="none">
                      <Text style={styles.badgeText}>×{item.count}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          <Pressable
            ref={targetRef?.('sleep-button')}
            collapsable={false}
            onPress={onSleep}
            disabled={sleepDisabled}
            accessibilityRole="button"
            accessibilityLabel="Put Mochi to sleep"
            accessibilityState={{ disabled: sleepDisabled }}
            style={({ pressed }) => [
              styles.sleepBtn,
              pressed && !sleepDisabled && styles.sleepPressed,
              sleepDisabled && styles.tileDisabled,
            ]}
          >
            <Art name="sleepBubble" size={20} />
            <Text style={styles.sleepText}>{sleepLabel}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  panel: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 320,
    borderWidth: 1.5,
    borderColor: colors.frame,
    borderRadius: 14,
    backgroundColor: colors.panelDeep,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.frame,
    gap: 12,
  },
  title: { color: colors.label, fontFamily: fonts.hud, fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  close: { color: colors.label, fontSize: 13, fontWeight: '700' },
  tiles: { flexDirection: 'row', justifyContent: 'center', gap: 12, paddingVertical: 8 },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.frame,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tilePressed: { transform: [{ scale: 0.94 }], backgroundColor: 'rgba(139, 92, 246, 0.5)' },
  tileDisabled: { borderColor: colors.frameSoft, opacity: 0.45 },
  disabledVeil: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30, 30, 40, 0.55)' },
  badge: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
    backgroundColor: 'rgba(10, 6, 24, 0.85)',
    borderWidth: 1,
    borderColor: colors.frame,
  },
  badgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
  sleepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 10,
    marginBottom: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.frame,
    backgroundColor: colors.panel,
  },
  sleepPressed: { backgroundColor: 'rgba(139, 92, 246, 0.45)', transform: [{ scale: 0.98 }] },
  sleepText: { color: colors.label, fontFamily: fonts.hud, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
});
