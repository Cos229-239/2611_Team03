// Root entry point: starts on /MoodiWelcome for presentation unless returning from tutorial
import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function Index() {
  const { tutorial } = useLocalSearchParams<{ tutorial?: string }>();

  if (tutorial === '1') {
    return <Redirect href={{ pathname: '/(tabs)/PetOasis', params: { tutorial: '1' } }} />;
  }

  return <Redirect href="/MoodiWelcome" />;
}
