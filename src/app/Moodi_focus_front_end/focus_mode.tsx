import BottomNav from '@/components/BottomNav';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BackgroundImage = require('@/assets/images/Mochi-moonlit-nook.png');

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
    <SafeAreaView style={styles.container}>
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <MoodiHeader
        title="Focus Mode"
        backTo="/Moodi_focus_front_end/focus_mode_starter"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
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
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: MOODI_THEME.colors.bgDeep,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: MOODI_THEME.colors.bgDeep,
  },
  scrollView: {
    width: '100%',
    flex: 1,
  },
  contentWrapper: {
    flexGrow: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
    paddingBottom: 24,
  },
  timerDisplay: {
    color: MOODI_THEME.colors.textPrimary,
    fontFamily: 'Nunito_700Bold',
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 300,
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
