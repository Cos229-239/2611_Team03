// Reusable bottom navigation bar wired to MOODI_THEME tokens
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { MOODI_THEME } from '../theme/moodiTheme';

type NavTab = 'home' | 'explore' | 'procrastination' | 'choose-task' | 'progress';

interface BottomNavProps {
  activeTab?: NavTab;
}

const NAV_ITEMS: { key: NavTab; label: string; icon: string; route: string }[] = [
  { key: 'home', label: 'Home', icon: '⌂', route: '/tasks/calendar-view' },
  { key: 'explore', label: 'Oasis', icon: '◉', route: '/(tabs)/PetOasis' },
  { key: 'procrastination', label: 'Procrastination', icon: '✓', route: '/procrastination' },
  { key: 'choose-task', label: 'Choose Task', icon: '☑', route: '/procrastination/choose-task' },
  { key: 'progress', label: 'Progress', icon: '▥', route: '/procrastination/progress' },
];

export default function BottomNav({ activeTab }: BottomNavProps) {
  return (
    <View style={styles.bottomNav}>
      {NAV_ITEMS.map((item) => {
        const isActive = item.key === activeTab;

        if (isActive) {
          return (
            <View key={item.key} style={styles.activeNav}>
              <Text style={styles.activeNavIcon}>{item.icon}</Text>
              <Text style={styles.activeNavText}>{item.label}</Text>
            </View>
          );
        }

        return (
          <Pressable
            key={item.key}
            style={styles.navItem}
            onPress={() => router.push(item.route as any)}
          >
            <Text style={styles.navIcon}>{item.icon}</Text>
            <Text style={styles.navText}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    backgroundColor: MOODI_THEME.colors.navBar,
    borderRadius: MOODI_THEME.radius.nav,
    paddingVertical: 12,
    paddingHorizontal: 6,
    marginHorizontal: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
  },
  navIcon: {
    color: MOODI_THEME.colors.navTextActive,
    fontSize: 22,
  },
  navText: {
    color: MOODI_THEME.colors.navText,
    fontSize: MOODI_THEME.typography.navLabel,
    marginTop: 3,
    textAlign: 'center',
  },
  activeNav: {
    flex: 1.35,
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderRadius: MOODI_THEME.radius.navPill,
    paddingVertical: 9,
    alignItems: 'center',
  },
  activeNavIcon: {
    color: MOODI_THEME.colors.navTextActive,
    fontSize: 20,
    fontWeight: 'bold',
  },
  activeNavText: {
    color: MOODI_THEME.colors.navTextActive,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: 'bold',
    marginTop: 2,
    textAlign: 'center',
  },
});
