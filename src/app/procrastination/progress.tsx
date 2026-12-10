import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useAppState } from '../../moodiBrain/useAppState';
import { compressPhotoUri, pickWebPhotoFile } from '../../moodiBrain/compressPhoto';
import MoodiHeader from '../../components/ui/MoodiHeader';
import MoodiCard from '../../components/ui/MoodiCard';
import MoodiButton from '../../components/ui/MoodiButton';
import { MOODI_THEME } from '../../theme/moodiTheme';

export default function ProgressScreen() {
  const { task } = useLocalSearchParams<{ task?: string }>();
  const {
    activeBreakDownTask,
    setActiveBreakDownTask,
    breakDownSteps,
    saveBreakDownPhoto,
    toggleBreakDownStep,
    addBreakDownStep,
    removeBreakDownStep,
    resetBreakDownSteps,
  } = useAppState();

  useEffect(() => {
    if (typeof task === 'string' && task.trim() && task !== activeBreakDownTask) {
      setActiveBreakDownTask(task);
    }
  }, [task, activeBreakDownTask, setActiveBreakDownTask]);

  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [activePromptId, setActivePromptId] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraMessage, setCameraMessage] = useState('');

  const [secondsLeft, setSecondsLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timerRunning, secondsLeft]);

  const startTimer = () => {
    setSecondsLeft(120);
    setTimerRunning(true);
  };

  const openPromptCamera = async (id: string) => {
    setCameraMessage('');
    try {
      const access = permission?.granted ? permission : await requestPermission();
      if (!access?.granted) {
        setCameraMessage('Allow camera access to snap your Break It Down step photo.');
        return;
      }
      setCameraReady(true);
      setActivePromptId(id);
    } catch {
      setCameraMessage('Camera is unavailable right now. Try opening Moodi in Edge or Chrome.');
    }
  };

  const capturePromptPhoto = async () => {
    if (!activePromptId || !cameraReady || !cameraRef.current) return;
    setCameraReady(false);
    try {
      const picture = await cameraRef.current.takePictureAsync({ quality: 0.45, base64: true });
      const photoUri = picture?.uri || (picture?.base64 ? `data:image/jpeg;base64,${picture.base64}` : '');
      if (!photoUri) throw new Error('No photo captured');
      const compactUri = await compressPhotoUri(photoUri);
      saveBreakDownPhoto(activePromptId, compactUri);
      setActivePromptId(null);
      setCameraMessage('');
    } catch {
      setCameraMessage('Could not capture photo. Try again.');
      setCameraReady(true);
    }
  };

  const completedCount = breakDownSteps.filter((s) => s.complete).length;
  const photosTakenCount = breakDownSteps.filter((s) => Boolean(s.photoUri)).length;
  const progressPercent = (completedCount / breakDownSteps.length) * 100;

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <MoodiHeader
          title="Break It Down"
          subtitle="Photo prompts become your Before checklist"
          backTo="/procrastination/choose-task"
          rightSlot={
            photosTakenCount > 0 ? (
              <Pressable onPress={resetBreakDownSteps} style={styles.resetPill}>
                <Text style={styles.resetPillText}>Reset</Text>
              </Pressable>
            ) : null
          }
        />

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <MoodiCard variant="highlight" style={styles.taskBanner}>
            <Text style={styles.taskBannerLabel}>OVERWHELMED BY THIS TASK?</Text>
            <Text style={styles.taskBannerTitle}>{activeBreakDownTask}</Text>
            <Text style={styles.taskBannerSub}>
              Snap a quick photo for each prompt below. Your photos become your Before view and your step-by-step checklist.
            </Text>
          </MoodiCard>

          {activePromptId ? (
            <MoodiCard variant="hero" style={styles.cameraCard}>
              <Text style={styles.cameraPromptTitle}>
                {breakDownSteps.find((s) => s.id === activePromptId)?.prompt}
              </Text>
              <CameraView
                ref={cameraRef}
                style={styles.cameraPreview}
                onCameraReady={() => setCameraReady(true)}
                onMountError={() => setCameraMessage('Could not open camera. Check permissions.')}
              />
              <View style={styles.cameraActions}>
                <MoodiButton
                  label="Cancel"
                  variant="ghost"
                  onPress={() => {
                    setActivePromptId(null);
                    setCameraMessage('');
                  }}
                  style={styles.cameraActionBtn}
                />
                <MoodiButton
                  label="Snap Step Photo"
                  variant="gold"
                  disabled={!cameraReady}
                  onPress={capturePromptPhoto}
                  style={styles.cameraActionBtn}
                />
                <MoodiButton
                  label="Upload Photo"
                  variant="primary"
                  onPress={async () => {
                    if (!activePromptId) return;
                    const uploaded = await pickWebPhotoFile();
                    if (uploaded) {
                      saveBreakDownPhoto(activePromptId, uploaded);
                      setActivePromptId(null);
                      setCameraMessage('');
                    }
                  }}
                  style={styles.cameraActionBtn}
                />
              </View>
            </MoodiCard>
          ) : null}

          {cameraMessage ? (
            <Text style={styles.cameraMessage}>{cameraMessage}</Text>
          ) : null}

          {breakDownSteps.map((step, index) => (
            <MoodiCard
              key={step.id}
              variant={step.complete ? 'soft' : 'default'}
              style={[styles.stepCard, step.complete && styles.stepCardComplete]}
            >
              <View style={styles.stepHeader}>
                {/* Remove option on added steps */}
                <Pressable
                  onPress={() => toggleBreakDownStep(step.id)}
                  style={styles.checkToggle}
                >
                  <Text style={styles.checkIcon}>{step.complete ? '✅' : '⬜'}</Text>
                  <View style={styles.stepTitleWrap}>
                    <Text style={styles.stepBadge}>
                      STEP {index + 1} • {step.title.toUpperCase()}
                    </Text>
                    <Text style={[styles.stepPrompt, step.complete && styles.stepPromptDone]}>
                      {step.prompt}
                    </Text>
                  </View>
                </Pressable>
                {index >= 3 ? (
                  <Pressable onPress={() => removeBreakDownStep(step.id)} style={styles.removeStepBtn}>
                    <Text style={styles.removeStepText}>✕</Text>
                  </Pressable>
                ) : null}
              </View>

              {step.photoUri ? (
                <Image
                  source={{ uri: step.photoUri }}
                  accessibilityLabel={`${step.title} before photo`}
                  style={styles.stepPhoto}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.stepFooter}>
                <MoodiButton
                  label={step.photoUri ? 'Retake Step Photo' : 'Take Step Photo'}
                  variant={step.photoUri ? 'ghost' : 'primary'}
                  disabled={activePromptId !== null}
                  onPress={() => openPromptCamera(step.id)}
                  style={styles.stepPhotoBtn}
                  textStyle={styles.stepPhotoBtnText}
                />

                <Pressable
                  onPress={() => toggleBreakDownStep(step.id)}
                  style={[styles.donePill, step.complete && styles.donePillActive]}
                >
                  <Text style={[styles.donePillText, step.complete && styles.donePillTextActive]}>
                    {step.complete ? 'Done (+1 Treat)' : 'Mark Step Done'}
                  </Text>
                </Pressable>
                {index >= 3 ? (
                  <Pressable onPress={() => removeBreakDownStep(step.id)} style={styles.removeStepBtn}>
                    <Text style={styles.removeStepText}>✕</Text>
                  </Pressable>
                ) : null}
              </View>
            </MoodiCard>
          ))}
          <Pressable
            onPress={addBreakDownStep}
            style={styles.addStepCardBtn}
          >
            <Text style={styles.addStepPlus}>+</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.addStepTitle}>Add Another Photo Step</Text>
              <Text style={styles.addStepSub}>
                Get a new guided prompt to bridge to the next part of your task
              </Text>
            </View>
          </Pressable>

          <MoodiCard variant="soft" style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressTitle}>
                Checklist Progress: {completedCount}/{breakDownSteps.length}
              </Text>
              <Text style={styles.progressMeta}>
                {photosTakenCount}/{breakDownSteps.length} Before Photos
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            </View>
          </MoodiCard>

          <MoodiButton
            label={
              timerRunning
                ? `Timer: ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
                : 'Start 2-Minute Focus Timer'
            }
            variant="ghost"
            onPress={startTimer}
          />

          <MoodiButton
            label="Continue to Proof Check-In →"
            variant="gold"
            onPress={() => router.push('/procrastination')}
          />
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: {
    width: '100%',
    maxWidth: MOODI_THEME.layout.maxContentWidth,
    alignSelf: 'center',
    padding: MOODI_THEME.spacing.screenPadding,
    paddingBottom: 40,
    gap: MOODI_THEME.spacing.gap,
  },
  resetPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  resetPillText: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: MOODI_THEME.typography.caption,
    fontWeight: '700',
  },
  taskBanner: {
    gap: 6,
  },
  taskBannerLabel: {
    color: MOODI_THEME.colors.gold,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  taskBannerTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.cardTitle,
    fontWeight: '800',
  },
  taskBannerSub: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: MOODI_THEME.typography.caption,
    lineHeight: 18,
  },
  cameraCard: {
    gap: 12,
  },
  cameraPromptTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.body,
    fontWeight: '700',
  },
  cameraPreview: {
    width: '100%',
    height: 240,
    borderRadius: MOODI_THEME.radius.cardCompact,
    overflow: 'hidden',
  },
  cameraActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cameraActionBtn: {
    flex: 1,
  },
  cameraMessage: {
    color: MOODI_THEME.colors.gold,
    fontSize: MOODI_THEME.typography.caption,
    textAlign: 'center',
  },
  stepCard: {
    gap: 12,
  },
  stepCardComplete: {
    borderColor: MOODI_THEME.colors.success,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  checkIcon: {
    fontSize: 22,
  },
  stepTitleWrap: {
    flex: 1,
    gap: 3,
  },
  stepBadge: {
    color: MOODI_THEME.colors.gold,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  stepPrompt: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.body,
    fontWeight: '700',
  },
  stepPromptDone: {
    textDecorationLine: 'line-through',
    color: MOODI_THEME.colors.textMuted,
  },
  stepPhoto: {
    width: '100%',
    height: 160,
    borderRadius: MOODI_THEME.radius.cardCompact,
    backgroundColor: MOODI_THEME.colors.surfaceDark,
  },
  stepFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepPhotoBtn: {
    flex: 1,
    minHeight: 42,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: MOODI_THEME.radius.buttonCompact,
  },
  stepPhotoBtnText: {
    fontSize: MOODI_THEME.typography.label,
  },
  donePill: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  donePillActive: {
    backgroundColor: MOODI_THEME.colors.success,
    borderColor: MOODI_THEME.colors.success,
  },
  donePillText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.caption,
    fontWeight: '800',
  },
  donePillTextActive: {
    color: MOODI_THEME.colors.successText,
  },
  removeStepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  removeStepText: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: MOODI_THEME.typography.caption,
    fontWeight: '800',
  },
  addStepCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: MOODI_THEME.spacing.cardPadding,
    borderRadius: MOODI_THEME.radius.card,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: MOODI_THEME.colors.gold,
  },
  addStepPlus: {
    width: 36,
    height: 36,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.gold,
    color: MOODI_THEME.colors.goldText,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 34,
  },
  addStepTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.body,
    fontWeight: '800',
  },
  addStepSub: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: MOODI_THEME.typography.caption,
    marginTop: 2,
  },
  progressCard: {
    gap: 10,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.label,
    fontWeight: '700',
  },
  progressMeta: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: MOODI_THEME.typography.caption,
    fontWeight: '700',
  },
  progressTrack: {
    height: 12,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.surfaceDark,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: MOODI_THEME.radius.pill,
  },
});

