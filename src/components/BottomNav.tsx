// Unified bottom navigation bar using Sheree's royal-plum pill styling and Antjuan's 4 core routes
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MOODI_THEME } from '../theme/moodiTheme';

export type NavTab = 'home' | 'oasis' | 'sos' | 'focus' | 'settings';

interface BottomNavProps {
  activeTab?: NavTab;
}

const NAV_ITEMS: {
  key: NavTab;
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
    route: '/(tabs)/PetOasis',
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
    label: 'Focus Mode',
    icon: '⏱',
    route: '/Moodi_focus_front_end',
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

  // Auto-detect active tab from the current URL if activeTab isn't explicitly passed
  const resolvedTab: NavTab | undefined =
    activeTab ??
    NAV_ITEMS.find((item) =>
      item.matchPrefixes.some((prefix) => pathname?.startsWith(prefix))
    )?.key;

  return (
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
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    backgroundColor: MOODI_THEME.colors.navBar,
    borderRadius: MOODI_THEME.radius.nav,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginHorizontal: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  navIcon: {
    color: MOODI_THEME.colors.navTextActive,
    fontSize: 20,
  },
  navText: {
    color: MOODI_THEME.colors.navText,
    fontSize: MOODI_THEME.typography.navLabel,
    marginTop: 3,
    textAlign: 'center',
  },
  activeNav: {
    flex: 1.3,
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderRadius: MOODI_THEME.radius.navPill,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeNavIcon: {
    color: MOODI_THEME.colors.navTextActive,
    fontSize: 19,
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
