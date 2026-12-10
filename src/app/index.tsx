// Root entry point: sends first-time users to /MoodiWelcome and returning users straight to Pet Oasis
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { MOODI_THEME } from '../theme/moodiTheme';

const FIRST_LAUNCH_KEY = '@moodi_has_launched_v1';

export default function Index() {
  const { tutorial } = useLocalSearchParams<{ tutorial?: string }>();
  const [targetRoute, setTargetRoute] = useState<'/MoodiWelcome' | '/(tabs)/PetOasis' | null>(null);

  useEffect(() => {
    let isMounted = true;

    const resolveInitialRoute = async () => {
      try {
        await AsyncStorage.removeItem(FIRST_LAUNCH_KEY);
        // If returning from onboarding tutorial, go straight to Pet Oasis
        if (tutorial === '1') {
          await AsyncStorage.setItem(FIRST_LAUNCH_KEY, 'true');
          if (isMounted) setTargetRoute('/(tabs)/PetOasis');
          return;
        }

        const hasLaunched = await AsyncStorage.getItem(FIRST_LAUNCH_KEY);
        if (hasLaunched === 'true') {
          if (isMounted) setTargetRoute('/(tabs)/PetOasis');
        } else {
          await AsyncStorage.setItem(FIRST_LAUNCH_KEY, 'true');
          if (isMounted) setTargetRoute('/MoodiWelcome');
        }
      } catch {
        // Fallback to Pet Oasis if storage is unavailable
        if (isMounted) setTargetRoute('/(tabs)/PetOasis');
      }
    };

    resolveInitialRoute();
    return () => {
      isMounted = false;
    };
  }, [tutorial]);

  if (!targetRoute) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: MOODI_THEME.colors.bgGradient[0],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={MOODI_THEME.colors.gold} size="large" />
      </View>
    );
  }

  if (targetRoute === '/(tabs)/PetOasis' && tutorial === '1') {
    return <Redirect href={{ pathname: './(tabs)/PetOasis', params: { tutorial: '1' } }} />;
  }

  return <Redirect href={targetRoute} />;
}
