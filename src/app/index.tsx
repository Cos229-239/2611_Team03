// Root entry point: starts on /MoodiWelcome for presentation unless returning from tutorial
import React, {useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Redirect, useLocalSearchParams } from 'expo-router';

const ACCOUNT_CREATED_KEY = '@moodi_account_created_v1';

export default function Index() {
  const { tutorial } = useLocalSearchParams<{ tutorial?: string }>();
  const [targetRoute, setTargetRoute] = useState<'/MoodiWelcome' | '/MoodiLogin' | null>(null);

  useEffect(() => {
    if(tutorial === '1') return;

    let isMounted = true;

    const checkAccountStatus = async () => {
      try{
        const hasAccount = await AsyncStorage.getItem(ACCOUNT_CREATED_KEY);
        if(isMounted){
          setTargetRoute(hasAccount === 'true' ? '/MoodiLogin' : '/MoodiWelcome');
        }
      } catch {
        if(isMounted) setTargetRoute('/MoodiWelcome');
      }
    }

    checkAccountStatus();

    return () => {
      isMounted = false;
    }
  }, [tutorial]);

  if (tutorial === '1') {
    return <Redirect href={{ pathname: '/(tabs)/PetOasis', params: { tutorial: '1' } }} />;
  }

  return <Redirect href="/MoodiWelcome" />;
}