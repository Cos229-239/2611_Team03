// Reusable bottom navigation bar matching the procrastination screen design
import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';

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
    backgroundColor: '#2A093F',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 6,
    marginHorizontal: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
  },
  navIcon: {
    color: '#FFFFFF',
    fontSize: 22,
  },
  navText: {
    color: '#E3CFEA',
    fontSize: 10,
    marginTop: 3,
    textAlign: 'center',
  },
  activeNav: {
    flex: 1.35,
    backgroundColor: '#A935DD',
    borderRadius: 20,
    paddingVertical: 9,
    alignItems: 'center',
  },
  activeNavIcon: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  activeNavText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
    marginTop: 2,
    textAlign: 'center',
  },
});
