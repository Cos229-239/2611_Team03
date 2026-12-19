import { Stack } from 'expo-router';
import { SpotlightProvider } from '../../../shared/tutorial/SpotlightProvider';

export default function RootLayout() {
  return (
    <SpotlightProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SpotlightProvider>
  );
}