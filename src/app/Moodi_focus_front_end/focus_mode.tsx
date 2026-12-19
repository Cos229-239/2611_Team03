import BottomNav from '@/components/BottomNav';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { useAudioPlayer } from 'expo-audio';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { publishMoodiEvent } from '@/lib/notifications';

const BackgroundImage = require('@/assets/images/Mochi-moonlit-nook.png');
const ChimeSound = require('@/assets/sounds/chime.mp3');

interface ChimeHandle {
  play: () => void;
}

const ClientAudioPlayer = forwardRef<ChimeHandle>((_, ref) => {
  const player = useAudioPlayer(ChimeSound);

  useImperativeHandle(ref, () => ({
    play: () => {
      player.seekTo(0);
      player.play();
    },
  }));

  return null;
});

const ChimePlayer = forwardRef<ChimeHandle>((_, ref) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return <ClientAudioPlayer ref={ref} />;
});

export default function Index() {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  const chimeRef = useRef<ChimeHandle>(null);
  const wasActive = useRef(false);
  const focusSessionIdRef = useRef<string | null>(null);

  const publishFocusEvent = (
    event: 'started' | 'paused' | 'resumed' | 'completed' | 'ended',
    sessionId: string
  ) => {
    void publishMoodiEvent({
      kind: 'focus',
      title:
        event === 'completed'
          ? 'Focus session complete'
          : event === 'ended'
            ? 'Focus session ended'
            : `Focus session ${event}`,
      body:
        event === 'completed'
          ? 'You finished your focus timer.'
          : event === 'ended'
            ? 'Your focus timer ended early.'
            : `You ${event} a focus timer.`,
      eventKey: `focus:${sessionId}:${event}:${Date.now()}`,
      sessionId,
    }).catch((error) => {
      console.warn('[MoodiNotifications] focus event failed', error);
    });
  };

  const playChime = () => {
    chimeRef.current?.play();
  };

  useEffect(() => {
    if (!timerRunning) return;

    if (secondsLeft <= 0) {
      setTimerRunning(false);
      if (wasActive.current) {
        playChime();
        wasActive.current = false;
        if (focusSessionIdRef.current) {
          publishFocusEvent('completed', focusSessionIdRef.current);
          focusSessionIdRef.current = null;
        }
      }
      return;
    }

    wasActive.current = true;
    const timer = setTimeout(() => {
      setSecondsLeft((seconds) => seconds - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [timerRunning, secondsLeft]);

  const addFiveMinutes = () => {
    if (secondsLeft <= 0) {
      const sessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      focusSessionIdRef.current = sessionId;
      publishFocusEvent('started', sessionId);
    }
    setSecondsLeft((seconds) => seconds + 5 * 60);
    if (secondsLeft <= 0) {
      setTimerRunning(true);
    }
  };

  const endTimerEarly = () => {
    if (secondsLeft > 0) {
      playChime();
      if (focusSessionIdRef.current) {
        publishFocusEvent('ended', focusSessionIdRef.current);
      }
    }
    focusSessionIdRef.current = null;
    wasActive.current = false;
    setTimerRunning(false);
    setSecondsLeft(0);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ChimePlayer ref={chimeRef} />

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
        <View style={styles.timerCircle}>
          <Text style={styles.timerDisplay} accessibilityLiveRegion="polite">
            {`${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`}
          </Text>
        </View>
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
            onPress={() => {
              const nextRunning = !timerRunning;
              setTimerRunning(nextRunning);
              if (focusSessionIdRef.current && secondsLeft > 0) {
                publishFocusEvent(
                  nextRunning ? 'resumed' : 'paused',
                  focusSessionIdRef.current
                );
              }
            }}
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
  timerCircle: {
    width: 190,
    height: 190,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.cardBgHero,
    borderColor: MOODI_THEME.colors.gold,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 220,
  },
  timerDisplay: {
    color: MOODI_THEME.colors.textPrimary,
    fontFamily: 'Nunito_700Bold',
    fontSize: 48,
    fontWeight: 'bold',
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
