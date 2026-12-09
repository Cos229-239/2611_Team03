import BottomNav from '@/components/BottomNav';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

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
      <Image
        source={require('@/assets/images/Mochi-moonlit-nook.png')}
        style={styles.image}
      />
      <View style={styles.headerWrapper}>
              <MoodiHeader 
                title="✧Moodi✧" 
                subtitle="Focus Mode"
                backTo="/" 
              />
            </View>

      <Text style={styles.timerDisplay} accessibilityLiveRegion="polite">
        {`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
      </Text>
      <View style={styles.timerControls}>
        <Pressable
          style={styles.control}
          onPress={addFiveMinutes}
          accessibilityRole="button"
          accessibilityLabel="Add five minutes"
        >
          <View style={styles.controlIcon}>
            <Text style={styles.controlIconText}>⏰</Text>
          </View>
          <Text style={styles.controlLabel}>+5 min</Text>
        </Pressable>

        <Pressable
          style={styles.control}
          onPress={() => setTimerRunning((running) => !running)}
          accessibilityRole="button"
          accessibilityLabel={timerRunning ? 'Pause timer' : 'Resume timer'}
        >
          <View style={styles.controlIcon}>
            <Text style={styles.controlIconText}>{timerRunning ? 'Ⅱ' : '▶'}</Text>
          </View>
          <Text style={styles.controlLabel}>{timerRunning ? 'Pause' : 'Resume'}</Text>
        </Pressable>

        <Pressable
          style={styles.control}
          onPress={endTimerEarly}
          accessibilityRole="button"
          accessibilityLabel="End focus mode early"
        >
          <View style={styles.controlIcon}>
            <Text style={styles.controlIconText}>⏹</Text>
          </View>
          <Text style={styles.controlLabel}>End early</Text>
        </Pressable>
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
  headerWrapper: {
    position: 'absolute',
    top: 40,
    left: 0,
    zIndex: 10,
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
    backgroundColor: MOODI_THEME.colors.cardBgHero,
    borderColor: MOODI_THEME.colors.gold,
    borderWidth: 1,
    borderRadius: MOODI_THEME.radius.pill,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginTop: 18,
    marginBottom: 100,
  },
  control: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 88,
  },
  controlIcon: {
    width: 56,
    height: 56,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.primary,
    borderColor: MOODI_THEME.colors.primaryBorder,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlIconText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 30,
    lineHeight: 36,
    textAlign: 'center',
  },
  controlLabel: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: MOODI_THEME.typography.label,
    fontWeight: '600',
    marginTop: 5,
    textAlign: 'center',
  },
});
