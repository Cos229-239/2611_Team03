// Unified bottom navigation bar wired to MOODI_THEME across all 5 core routes
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router, usePathname } from 'expo-router';
import { MOODI_THEME } from '../theme/moodiTheme';

export type NavTab =
  | 'home'
  | 'oasis'
  | 'sos'
  | 'focus'
  | 'settings'
  | 'procrastination'
  | 'choose-task'
  | 'progress';

interface BottomNavProps {
  activeTab?: NavTab;
}

const NAV_ITEMS: {
  key: 'home' | 'oasis' | 'sos' | 'focus' | 'settings';
  label: string;
  icon: string;
  route: string;
  matchPrefixes: string[];
}[] = [
  {
    key: 'home',
    label: 'Home',
    icon: '⌂',
    route: '/tasks/calendar-view',
    matchPrefixes: ['/tasks'],
  },
  {
    key: 'oasis',
    label: 'Oasis',
    icon: '◉',
    route: '/PetOasis',
    matchPrefixes: ['/PetOasis', '/(tabs)/PetOasis'],
  },
  {
    key: 'sos',
    label: 'Break It Down',
    icon: '⚡',
    route: '/procrastination',
    matchPrefixes: ['/procrastination'],
  },
  {
    key: 'focus',
    label: 'Focus',
    icon: '⏱',
    route: '/Moodi_focus_front_end/focus_mode_starter',
    matchPrefixes: ['/Moodi_focus_front_end'],
  },
  {
    key: 'settings',
    label: 'Settings',
    icon: '⚙',
    route: '/settings',
    matchPrefixes: ['/settings'],
  },
];

export default function BottomNav({ activeTab }: BottomNavProps) {
  const pathname = usePathname();

  const normalizedTab: 'home' | 'oasis' | 'sos' | 'focus' | 'settings' | undefined =
    activeTab === 'procrastination' || activeTab === 'choose-task' || activeTab === 'progress'
      ? 'sos'
      : activeTab;

  // Auto-detect active tab from the current URL if activeTab isn't explicitly passed
  const resolvedTab =
    normalizedTab ??
    NAV_ITEMS.find((item) =>
      item.matchPrefixes.some((prefix) => pathname?.startsWith(prefix))
    )?.key;

  return (
    <View style={styles.outerWrapper}>
      <View style={styles.bottomNav}>
        {NAV_ITEMS.map((item) => {
          const isActive = item.key === resolvedTab;
          const isAlreadyOnMainRoute = pathname === item.route;

          return (
            <Pressable
              key={item.key}
              style={isActive ? styles.activeNav : styles.navItem}
              onPress={() => {
                // If already on a sub-screen inside this tab, tapping the tab brings you back to its main screen
                if (!isAlreadyOnMainRoute) {
                  router.push(item.route as any);
                }
              }}
            >
              <Text style={isActive ? styles.activeNavIcon : styles.navIcon}>
                {item.icon}
              </Text>
              <Text
                numberOfLines={1}
                style={isActive ? styles.activeNavText : styles.navText}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrapper: {
    width: '100%',
    paddingHorizontal: 14,
    paddingBottom: 10,
    paddingTop: 4,
    alignItems: 'center',
  },
  bottomNav: {
    width: '100%',
    maxWidth: MOODI_THEME.layout.maxNavWidth,
    backgroundColor: MOODI_THEME.colors.navBar,
    borderRadius: MOODI_THEME.radius.nav,
    paddingVertical: 8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.navBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
  },
  navIcon: {
    color: MOODI_THEME.colors.navText,
    fontSize: 18,
  },
  navText: {
    color: MOODI_THEME.colors.navText,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },
  activeNav: {
    flex: 1.35,
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderRadius: MOODI_THEME.radius.navPill,
    borderWidth: 2,
    borderColor: MOODI_THEME.colors.navActiveBorder,
    paddingVertical: 7,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeNavIcon: {
    color: MOODI_THEME.colors.navIconActive,
    fontSize: 18,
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

