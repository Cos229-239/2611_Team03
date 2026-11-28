// Root navigation stack configuring app screens and slide-up Add Task modal
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      {/* Keep status bar icons light against the dark purple theme */}
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#120726' },
        }}
      >
        {/* App Entry Screen */}
        <Stack.Screen name="index" />

        {/* Calendar & Task Dashboard */}
        <Stack.Screen name="calendar-view" />

        {/* Modal screen for creating a Child Mission or Parent Task */}
        <Stack.Screen
          name="add-task"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
    </>
  );
}