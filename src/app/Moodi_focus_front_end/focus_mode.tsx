import BottomNav from '@/components/BottomNav';
import Button from '@/components/button';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from "react-native";

export default function Index() {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);

  useEffect(() => {
    if (!timerRunning) return;

    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }

    
    const timer = setTimeout(() => {
      setSecondsLeft((seconds) => seconds - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timerRunning, secondsLeft]);

  const addFiveMinutes = () => {
    setSecondsLeft((seconds) => seconds + 5 * 60);
    if (secondsLeft <= 0) {
      setTimerRunning(true);
    }
  };

  const endTimerEarly = () => {
    setTimerRunning(false);
    setSecondsLeft(0);
  };

  return (
    
    <View style={styles.container}>
      <View style={styles.headerWrapper}>
        <MoodiHeader 
          title="" 
          backTo="/" 
        />
      </View>
      <Image
        source={require('@/assets/images/Mochi-moonlit-nook.png')}
        style={styles.image}
      />
      <Text style={styles.header}>✧Moodi✧</Text>
      <Text style={styles.text}>Focus Mode</Text>

      <Text style={styles.timerDisplay} accessibilityLiveRegion="polite">
        {`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
      </Text>
      <View style={styles.timerControls}>
        <Button
          label="⏰ +5 min"
          theme="primary"
          onPress={addFiveMinutes}
        />
        <Button
          label={timerRunning ? 'Ⅱ Pause' : '▶ Resume'}
          theme="primary"
          onPress={() => setTimerRunning((running) => !running)}
        />
        <Button
          label="⏹ End early"
          theme="primary"
          onPress={endTimerEarly}
        />
        
      </View>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: MOODI_THEME.colors.bgDeep,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    color: MOODI_THEME.colors.textLabel,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.cardTitle,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: 'center',
  },
  text: {
    color: MOODI_THEME.colors.textPrimary,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.screenTitle,
    fontWeight: "bold",
    marginBottom: 40,
    textAlign: 'center',
  },
  timerDisplay: {
    color: MOODI_THEME.colors.textPrimary, 
    fontFamily: 'Nunito_700Bold',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 40,
    textAlign: 'center',
  },
 timerControls: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#391C5B',
    borderColor: '#FFD700',
    borderWidth: 1,
    borderRadius: 60,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginTop: 18,
    marginBottom: 100,
  },
   headerWrapper: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    zIndex: 10,
    },
});
