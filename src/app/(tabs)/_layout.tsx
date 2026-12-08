import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: '#1c143a', borderTopColor: 'rgba(185,163,255,0.4)' },
        tabBarActiveTintColor: '#ddd0ff',
        tabBarInactiveTintColor: 'rgba(221,208,255,0.5)',
      }}
    >
      {/* Add today / tasks / progress here, in order, once those files exist */}
      <Tabs.Screen name="index" options={{ title: 'Pet' }} />
    </Tabs>
  );
}