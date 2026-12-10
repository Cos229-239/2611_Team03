// src/shared/components/BottomNav.tsx
// The team's bottom nav bar (design by <teammate>), plugged in as the custom tab bar for (tabs)/_layout.tsx.
// Expo Router passes in which tab is active and how to navigate, so no screen has to render this itself.

import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';

// The props Expo Router hands to a custom tab bar (state, descriptors, navigateToTab, insets).
type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Icon per route file name in src/app/(tabs)/. Add a line when a new tab is added.
const ICONS: Record<string, string> = {
  today: '⌂',
  tasks: '☑',
  progress: '▥',
  index: '◉', // Pet Oasis
};

export default function BottomNav({ state, descriptors, navigateToTab, insets }: TabBarProps) {

  return (
    <View style={[styles.wrap, { paddingBottom: insets.bottom + 10 }]}>
      <View style={styles.bottomNav}>
        {state.routes.map((route, i) => {
          const isActive = state.index === i;
          const label = descriptors[route.key].options.title ?? route.name;
          const icon = ICONS[route.name] ?? '•';

          return (
            <Pressable
              key={route.key}
              onPress={() => {
                if (!isActive) navigateToTab(route.key);
              }}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: isActive }}
              style={isActive ? styles.activeNav : styles.navItem}
            >
              <Text style={isActive ? styles.activeNavIcon : styles.navIcon}>{icon}</Text>
              <Text style={isActive ? styles.activeNavText : styles.navText}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Fills the strip behind the rounded bar so it never shows white.
  wrap: { backgroundColor: '#120726', paddingTop: 6 },
  bottomNav: {
    backgroundColor: '#2A093F',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 6,
    marginHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    // Was width: '100%', which overflows when combined with marginHorizontal. Capped and centered for desktop.
    maxWidth: 520,
    width: '92%',
    alignSelf: 'center',
  },
  navItem: { flex: 1, alignItems: 'center' },
  navIcon: { color: '#FFFFFF', fontSize: 22 },
  navText: { color: '#E3CFEA', fontSize: 10, marginTop: 3, textAlign: 'center' },
  activeNav: {
    flex: 1.35,
    backgroundColor: '#A935DD',
    borderRadius: 20,
    paddingVertical: 9,
    alignItems: 'center',
  },
  activeNavIcon: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  activeNavText: { color: '#FFFFFF', fontSize: 10, fontWeight: 'bold', marginTop: 2, textAlign: 'center' },
});
