import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Alert,
  Easing,
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import BottomNav from '@/components/BottomNav';
import { MOODI_THEME } from '../../theme/moodiTheme';
import {
  BreakdownProgress,
  BreakdownStep,
  useAppState,
} from '../../moodiBrain/useAppState';
import { compressPhotoUri } from '../../moodiBrain/compressPhoto';
// Pulled in Deijon's snack sprite so the reward icons stay uniform across our screens
const SNACK_ITEM_IMG = require('../../../assets/images/pet-oasis/hud/snack-item.png');

const defaultTask = 'Clean My Desk';
const defaultCategory = 'Home / Cleaning';
const deskReferencePhoto = {
  uri: 'https://images.unsplash.com/photo-1566699270403-3f7e3f340664?auto=format&fit=crop&w=1400&q=85',
};
const stepsByCategory: Record<string, string[]> = {
  'School / Homework': [
    'Open the assignment or study notes',
    'Work on one small section',
    'Review what you finished',
  ],
  'Work Tasks': [
    'Choose one work priority',
    'Start the first small action',
    'Check off what is done',
  ],
  'Home / Cleaning': [
    'Clear the clutter',
    'Put items in place',
    'Create a clean space',
  ],
  'Self-Care': [
    'Choose one thing you need',
    'Take one gentle action',
    'Pause and check in with yourself',
  ],
  'Organize My Space': [
    'Pick one small area',
    'Sort a few items',
    'Put items where they belong',
  ],
  'Finish a Project': [
    'Choose the next small milestone',
    'Gather what you need',
    'Work on it for ten minutes',
  ],
  'Routines & Habits': [
    'Choose a tiny version of the habit',
    'Pick a time to start',
    'Try it once today',
  ],
  'Other / Custom': [
    'Choose the first small action',
    'Work on it for five minutes',
    'Check in and adjust if needed',
  ],
};

function createSteps(category: string, task: string): BreakdownStep[] {
  const taskSteps =
    task === defaultTask
      ? ['Clear the clutter', 'Put items in place', 'Create a clean space']
      : stepsByCategory[category] ?? stepsByCategory[defaultCategory];

  return taskSteps.map((label, index) => ({
    id: `step-${index + 1}`,
    label,
    description: label,
    icon: 'checkbox-marked-circle-outline',
    complete: false,
  }));
}

function getEncouragement(task: string, category: string) {
  const categoryMessages: Record<string, string> = {
    'School / Homework': 'You can start with one small piece of your schoolwork.',
    'Work Tasks': 'One work priority at a time is enough to get moving.',
    'Home / Cleaning': 'A few items at a time can make your space feel better.',
    'Self-Care': 'Taking care of you counts. Start gently.',
    'Organize My Space': 'Choose one little area and make it your starting point.',
    'Finish a Project': 'You do not need the whole plan—just the next small step.',
    'Routines & Habits': 'A tiny repeatable step is a great place to begin.',
    'Other / Custom': 'Your task matters. Start with the easiest next step.',
  };

  return `${task}: ${categoryMessages[category] ?? categoryMessages[defaultCategory]}`;
}

export default function ProcrastinationScreen() {
  const params = useLocalSearchParams<{
    task?: string | string[];
    category?: string | string[];
    sessionId?: string | string[];
    taskId?: string | string[];
    beforePhotoUri?: string | string[];
  }>();
  const [generatedSessionId] = useState(
    () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const taskName =
    typeof params.task === 'string' && params.task.trim()
      ? params.task.trim()
      : defaultTask;
  const categoryName =
    typeof params.category === 'string' && params.category.trim()
      ? params.category.trim()
      : defaultCategory;
  const sessionId =
    typeof params.sessionId === 'string' && params.sessionId
      ? params.sessionId
      : generatedSessionId;
  const taskId =
    typeof params.taskId === 'string' ? params.taskId : '';
  const initialBeforePhotoUri =
    typeof params.beforePhotoUri === 'string' ? params.beforePhotoUri : null;
  return (
    <ProcrastinationContent
      key={`${categoryName}:${taskName}:${sessionId}:${taskId}`}
      taskName={taskName}
      categoryName={categoryName}
      sessionId={sessionId}
      taskId={taskId}
      initialBeforePhotoUri={initialBeforePhotoUri}
    />
  );
}

function ProcrastinationContent({
  taskName,
  categoryName,
  sessionId,
  taskId,
  initialBeforePhotoUri,
}: {
  taskName: string;
  categoryName: string;
  sessionId: string;
  taskId: string;
  initialBeforePhotoUri: string | null;
}) {
  const storedSession = useAppState((state) =>
    sessionId ? state.breakdownProgress[sessionId] : undefined
  );
  const saveBreakdownProgress = useAppState(
    (state) => state.saveBreakdownProgress
  );
  const setActiveBreakDownTask = useAppState(
    (state) => state.setActiveBreakDownTask
  );
  const [steps, setSteps] = useState<BreakdownStep[]>(
    () => storedSession?.steps ?? createSteps(categoryName, taskName)
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [beforePhotoUri, setBeforePhotoUri] = useState<string | null>(
    () =>
      storedSession?.beforePhotoUri ??
      initialBeforePhotoUri
  );
  const [photoExpanded, setPhotoExpanded] = useState(false);
  const [referencePhotoExpanded, setReferencePhotoExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [reduceMotion, setReduceMotion] = useState(false);
  const heroFloat = useRef(new Animated.Value(0)).current;
  const { width } = useWindowDimensions();
  const wideLayout = width >= 820;

  useEffect(() => {
    let isMounted = true;
    const motionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (isMounted) {
          setReduceMotion(enabled);
        }
      },
      (error) => {
        console.warn('Unable to read the reduced-motion preference.', error);
      }
    );

    return () => {
      isMounted = false;
      motionSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      heroFloat.stopAnimation();
      heroFloat.setValue(0);
      return;
    }

    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(heroFloat, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    floatAnimation.start();

    return () => floatAnimation.stop();
  }, [heroFloat, reduceMotion]);

  const heroIllustrationOffset = heroFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -8],
  });

  const completedCount = steps.filter((step) => step.complete).length;
  const totalCount = steps.length;
  const progressPercent =
    totalCount === 0 ? 0 : (completedCount / totalCount) * 100;
  const encouragement = getEncouragement(taskName, categoryName);

  useEffect(() => {
    setActiveBreakDownTask(taskName);
  }, [setActiveBreakDownTask, taskName]);

  useEffect(() => {
    if (!sessionId) return;

    const progress: BreakdownProgress = {
      taskName,
      categoryName,
      steps,
      progressPercent,
      beforePhotoUri,
      afterPhotoUri: storedSession?.afterPhotoUri ?? null,
      earnedRewardPoints: storedSession?.earnedRewardPoints ?? 0,
      taskCompleted: storedSession?.taskCompleted ?? false,
      completionDate: storedSession?.completionDate ?? null,
      linkedTaskId: taskId || storedSession?.linkedTaskId || null,
    };
    saveBreakdownProgress(sessionId, progress);
  }, [
    beforePhotoUri,
    categoryName,
    progressPercent,
    saveBreakdownProgress,
    sessionId,
    steps,
    storedSession?.afterPhotoUri,
    storedSession?.completionDate,
    storedSession?.earnedRewardPoints,
    storedSession?.linkedTaskId,
    storedSession?.taskCompleted,
    taskId,
    taskName,
  ]);

  const openCamera = async () => {
    if (!permission?.granted) {
      try {
        const result = await requestPermission();
        if (!result.granted) {
          Alert.alert(
            'Camera permission needed',
            'Allow camera access to take a progress photo.'
          );
          return;
        }
      } catch (error) {
        Alert.alert(
          'Camera permission error',
          error instanceof Error ? error.message : 'Please try again.'
        );
        return;
      }
    }

    setCameraReady(false);
    setCameraOpen(true);
  };

  const handleCameraButtonPress = async (button: 'Snap Photo' | 'Cancel') => {
    if (button === 'Cancel') {
      setCameraOpen(false);
      setCameraReady(false);
      return;
    }

    if (!cameraReady) {
      Alert.alert(
        'Camera is starting',
        'Wait for the camera preview, then try again.'
      );
      return;
    }

    try {
      const camera = cameraRef.current;
      if (!camera) {
        Alert.alert('Camera unavailable', 'Close the camera and try again.');
        return;
      }

      const photo = await camera.takePictureAsync();
      if (!photo) {
        Alert.alert('Photo not captured', 'Please try taking the photo again.');
        return;
      }

      const compressedUri = await compressPhotoUri(photo.uri);
      setBeforePhotoUri(compressedUri);
      setCameraOpen(false);
      setCameraReady(false);
    } catch (error) {
      Alert.alert(
        'Unable to take photo',
        error instanceof Error ? error.message : 'Please try again.'
      );
    }
  };

  const toggleStep = (id: string) => {
    setSteps((currentSteps) =>
      currentSteps.map((step) =>
        step.id === id ? { ...step, complete: !step.complete } : step
      )
    );
  };

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.topRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Menu"
              onPress={() => setMenuOpen(true)}
              style={styles.circleButton}
            >
              <Text style={styles.circleIcon}>☰</Text>
            </Pressable>

            <Text style={styles.logo}>♡ Moodi</Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => setNotificationsOpen(true)}
              style={styles.circleButton}
            >
              <Text style={styles.circleIcon}>🔔</Text>
            </Pressable>
          </View>

          <View style={styles.heroCard}>
            <LinearGradient
              colors={['#402073', '#2d1557', '#241148']}
              style={styles.heroGradient}
            >
              <Text style={styles.cloudLeft}>☁</Text>
              <Text style={styles.cloudRight}>☁</Text>

              <LinearGradient
                colors={['#f5eaff', '#dfc4ff']}
                style={styles.titleBanner}
              >
                <Text style={styles.titleEyebrow}>A LITTLE SUPPORT FOR</Text>
                <Text style={styles.heroTitle}>Procrastination</Text>
              </LinearGradient>

              <Animated.Image
                source={require('../../../assets/images/procrastination/overwhelmed.png')}
                style={[
                  styles.heroIllustration,
                  { transform: [{ translateY: heroIllustrationOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Original Procrastination illustration"
              />

              <View style={styles.heroSubtitleCard}>
                <Text style={styles.heroSubtitleTitle}>Start small.</Text>
                <Text style={styles.heroSubtitle}>
                  You don’t have to do it all at once.
                </Text>
              </View>
            </LinearGradient>
          </View>

          <Pressable
            accessibilityRole="button"
            style={styles.taskCard}
            onPress={() =>
              router.push({
                pathname: '/procrastination/choose-task',
                params: {
                  task: taskName,
                  category: categoryName,
                  ...(taskId ? { taskId } : {}),
                  ...(sessionId ? { sessionId } : {}),
                  ...(beforePhotoUri ? { beforePhotoUri } : {}),
                },
              })
            }
          >
            <View>
              <Text style={styles.smallLabel}>MY TASK</Text>
              <Text style={styles.taskTitle}>{taskName}</Text>
            </View>
            <Text style={styles.chevron}>⌄</Text>
          </Pressable>

          {taskName === defaultTask && (
            <View style={styles.clutterCard}>
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconCircle}>
                  <Text style={styles.sectionIcon}>⌂</Text>
                </View>
                <View style={styles.clutterHeading}>
                  <Text style={styles.sectionTitle}>Current Clutter</Text>
                  <Text style={styles.sectionSubtitle}>
                    Reference image only — not your before photo.
                  </Text>
                </View>
              </View>
              <View style={styles.photoFrame}>
                <Image
                  source={deskReferencePhoto}
                  style={styles.photoPreviewImage}
                  resizeMode="cover"
                  accessibilityLabel="Reference image of a cluttered desk, not a user photo"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Expand desk reference photo"
                  onPress={() => setReferencePhotoExpanded(true)}
                  style={styles.expandButton}
                >
                  <Text style={styles.expandIcon}>⤢</Text>
                </Pressable>
                <View style={styles.photoCaption}>
                  <Text style={styles.photoCaptionText}>
                    Reference image — not your photo
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.modeCard}>
            <Text style={styles.modeIcon}>📖</Text>
            <Text style={styles.modeText}>
              {`Mochi is here to help with ${categoryName}. Take it one step at a time.`}
            </Text>
          </View>

          <View style={styles.clutterCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconCircle}>
                <Text style={styles.sectionIcon}>✦</Text>
              </View>
              <View style={styles.clutterHeading}>
                <Text style={styles.sectionTitle}>Moodi Check-In</Text>
                <Text style={styles.sectionSubtitle}>
                  A before photo is optional. Start whenever you’re ready.
                </Text>
              </View>
            </View>

            {cameraOpen ? (
              <View style={styles.cameraPreviewContainer}>
                <CameraView
                  ref={cameraRef}
                  style={styles.cameraPreview}
                  facing="back"
                  onCameraReady={() => setCameraReady(true)}
                  onMountError={(error) => {
                    setCameraOpen(false);
                    setCameraReady(false);
                    Alert.alert('Camera unavailable', error.message);
                  }}
                />
                <Text style={styles.cameraPreviewText}>
                  Line up your workspace, then snap a photo.
                </Text>
              </View>
            ) : (
              beforePhotoUri ? (
                <View style={styles.photoFrame}>
                  <Image
                    source={{ uri: beforePhotoUri }}
                    style={styles.photoPreviewImage}
                    resizeMode="cover"
                    accessibilityLabel="Your before photo"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Expand your before photo"
                    onPress={() => setPhotoExpanded(true)}
                    style={styles.expandButton}
                  >
                    <Text style={styles.expandIcon}>⤢</Text>
                  </Pressable>
                  <View style={styles.photoCaption}>
                    <Text style={styles.photoCaptionText}>Before photo</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderIcon}>⌾</Text>
                  <Text style={styles.photoPlaceholderTitle}>
                    Your starting point is up to you
                  </Text>
                  <Text style={styles.photoPlaceholderText}>
                    Take a before photo, or skip straight to your first step.
                  </Text>
                </View>
              )
            )}
          </View>

          {cameraOpen ? (
            <View style={styles.cameraButtonRow}>
              {(['Snap Photo', 'Cancel'] as const).map((button) => (
                <Pressable
                  key={button}
                  accessibilityRole="button"
                  style={[
                    styles.cameraButton,
                    button === 'Snap Photo' && styles.snapButton,
                  ]}
                  onPress={() => handleCameraButtonPress(button)}
                >
                  <Text
                    style={[
                      styles.cameraButtonText,
                      button === 'Snap Photo' && styles.snapButtonText,
                    ]}
                  >
                    {button === 'Snap Photo' ? '⌾  Snap Photo' : button}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.photoAction,
                  pressed && styles.pressed,
                ]}
                onPress={openCamera}
              >
                <Text style={styles.actionIcon}>📷</Text>
                <Text style={styles.actionText}>Take Before Photo</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.breakDownAction,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: '/procrastination/choose-task',
                    params: {
                      task: taskName,
                      category: categoryName,
                      ...(taskId ? { taskId } : {}),
                      ...(sessionId ? { sessionId } : {}),
                      ...(beforePhotoUri ? { beforePhotoUri } : {}),
                    },
                  })
                }
              >
                <Text style={styles.actionIcon}>✦</Text>
                <Text style={styles.actionText}>Help Me Start</Text>
              </Pressable>
            </View>
          )}

          <View style={[styles.lowerGrid, wideLayout && styles.lowerGridWide]}>
            <View
              style={[styles.sectionCard, wideLayout && styles.wideColumn]}
            >
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconCircle}>
                  <Text style={styles.sectionIcon}>✓</Text>
                </View>
                <Text style={styles.sectionTitle}>Small Steps</Text>
              </View>

              {steps.map((step) => (
                <Pressable
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: step.complete }}
                  style={[
                    styles.stepButton,
                    step.complete && styles.stepComplete,
                  ]}
                  onPress={() => toggleStep(step.id)}
                >
                  <View
                    style={[
                      styles.stepCheckCircle,
                      step.complete && styles.stepCheckCircleComplete,
                    ]}
                  >
                    <Text style={styles.stepCheck}>
                      {step.complete ? '✓' : ''}
                    </Text>
                  </View>
                  <Text style={styles.stepText}>{step.label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={wideLayout && styles.wideColumn}>
              <View style={styles.rewardCard}>
                <View style={styles.rewardHeader}>
                  <Text style={styles.rewardTitle}>🎁 Reward Progress</Text>
                  <Text style={styles.rewardCount}>
                    {completedCount}/{totalCount}
                  </Text>
                </View>

                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{
                    min: 0,
                    max: totalCount,
                    now: completedCount,
                  }}
                  style={styles.rewardTrack}
                >
                  <View
                    style={[
                      styles.rewardFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>

                <View style={styles.rewardBottom}>
                  <View style={styles.rewardInfo}>
                    <Text style={styles.rewardSmall}>Complete 1 real step</Text>
                    <Text style={styles.rewardSmall}>= +1 reward point</Text>
                  </View>

                  <View style={styles.snackBox}>
                    {/* Hey Sheree, I swapped the berry emojis for Deijon's snack sprite so all our screens stay uniform.
                        If it looks good on your end, just remove this comment and your old line below! */}
                    {/* <Text style={styles.snackEmoji}>🫐🍓</Text> */}
                    <Image source={SNACK_ITEM_IMG} style={{ width: 28, height: 28, marginBottom: 4 }} resizeMode="contain" />
                    <Text style={styles.snackLabel}>Next Snack</Text>
                    <Text style={styles.snackName}>Berry Bites</Text>
                  </View>
                </View>
              </View>

              <View style={styles.motivationCard}>
                <Text style={styles.motivationHeart}>♡</Text>
                <Text style={styles.motivationText}>
                  {encouragement}
                </Text>
              </View>
            </View>
          </View>

        </View>
      </ScrollView>

      <BottomNav activeTab="procrastination" />

      {menuOpen && (
        <View style={styles.menuOverlay}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Quick Navigation</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                onPress={() => setMenuOpen(false)}
                style={styles.menuClose}
              >
                <Text style={styles.menuCloseText}>×</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push('/tasks/calendar-view');
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Home</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push('/(tabs)/PetOasis');
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Oasis</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.replace({
                  pathname: '/procrastination/choose-task',
                  params: {
                    task: taskName,
                    category: categoryName,
                    ...(taskId ? { taskId } : {}),
                    ...(sessionId ? { sessionId } : {}),
                    ...(beforePhotoUri ? { beforePhotoUri } : {}),
                  },
                });
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Choose Your Task</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuOpen(false);
                router.push({
                  pathname: '/procrastination/progress',
                  params: {
                    task: taskName,
                    category: categoryName,
                    ...(taskId ? { taskId } : {}),
                    ...(sessionId ? { sessionId } : {}),
                    ...(beforePhotoUri ? { beforePhotoUri } : {}),
                  },
                });
              }}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Break It Down / Progress</Text>
            </Pressable>
          </View>
        </View>
      )}
      {notificationsOpen && (
        <View style={styles.menuOverlay}>
          <View style={styles.menuCard}>
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>Notifications</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dismiss notifications"
                onPress={() => setNotificationsOpen(false)}
                style={styles.menuClose}
              >
                <Text style={styles.menuCloseText}>×</Text>
              </Pressable>
            </View>
            <Text style={styles.menuItemText}>You are all caught up.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setNotificationsOpen(false)}
              style={styles.menuItem}
            >
              <Text style={styles.menuItemText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      )}

      {photoExpanded && beforePhotoUri && !cameraOpen && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={{ uri: beforePhotoUri }}
            style={styles.fullscreenPhotoImage}
            resizeMode="contain"
            accessibilityLabel="Expanded before photo"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close expanded photo"
            onPress={() => setPhotoExpanded(false)}
            style={styles.fullscreenClose}
          >
            <Text style={styles.fullscreenCloseText}>Close  ×</Text>
          </Pressable>
        </View>
      )}
      {referencePhotoExpanded && !cameraOpen && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={deskReferencePhoto}
            style={styles.fullscreenPhotoImage}
            resizeMode="contain"
            accessibilityLabel="Expanded desk reference image, not a user photo"
          />
          <Text style={styles.fullscreenDisclaimer}>
            Reference image — not your photo
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close desk reference photo"
            onPress={() => setReferencePhotoExpanded(false)}
            style={styles.fullscreenClose}
          >
            <Text style={styles.fullscreenCloseText}>Close  ×</Text>
          </Pressable>
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 26,
  },
  content: {
    width: '100%',
    maxWidth: 980,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#5E168D',
    borderWidth: 2,
    borderColor: MOODI_THEME.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleIcon: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
  },
  logo: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 27,
    fontWeight: 'bold',
  },
  heroCard: {
    borderRadius: 30,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 180, 255, 0.72)',
    overflow: 'hidden',
    shadowColor: '#d49aff',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },
  heroGradient: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 18,
    alignItems: 'center',
    position: 'relative',
  },
  cloudLeft: {
    position: 'absolute',
    top: 16,
    left: 18,
    color: 'rgba(255,255,255,0.12)',
    fontSize: 46,
  },
  cloudRight: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    color: 'rgba(255,255,255,0.11)',
    fontSize: 56,
  },
  titleBanner: {
    width: '100%',
    maxWidth: 540,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.72)',
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#f1c8ff',
    shadowOpacity: 0.35,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
  },
  titleEyebrow: {
    color: '#75439C',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
  },
  heroTitle: {
    color: '#40166D',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 1,
  },
  heroIllustration: {
    width: '100%',
    maxWidth: 420,
    height: 500,
    marginTop: 4,
    shadowColor: '#d49aff',
    shadowOpacity: 0.36,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  heroSubtitleCard: {
    width: '100%',
    maxWidth: 470,
    marginTop: 6,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(242, 207, 255, 0.68)',
    backgroundColor: 'rgba(114, 66, 160, 0.34)',
    shadowColor: '#e4aaff',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  heroSubtitleTitle: {
    color: '#FFE6A6',
    fontSize: 23,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  heroSubtitle: {
    color: '#f3e7ff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 3,
  },
  taskCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  smallLabel: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  taskTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 23,
    fontWeight: 'bold',
    marginTop: 2,
  },
  chevron: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 30,
  },
  modeCard: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.18)',
  },
  modeIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  modeText: {
    flex: 1,
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
  },
  clutterCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 26,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    shadowColor: '#b777ff',
    shadowOpacity: 0.17,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
    backgroundColor: 'rgba(190, 145, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIcon: {
    color: '#e8d5ff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  clutterHeading: {
    flex: 1,
  },
  sectionTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: 'bold',
  },
  sectionSubtitle: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  photoFrame: {
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#281745',
    borderWidth: 1,
    borderColor: 'rgba(231, 211, 255, 0.45)',
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    minHeight: 150,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(231, 211, 255, 0.45)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  photoPlaceholderIcon: {
    color: '#E8D5FF',
    fontSize: 35,
    marginBottom: 5,
  },
  photoPlaceholderTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  photoPlaceholderText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
  expandButton: {
    position: 'absolute',
    top: 11,
    right: 11,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.65)',
  },
  expandIcon: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 27,
  },
  photoCaption: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderRadius: 14,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  photoCaptionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  cameraPreviewContainer: {
    height: 260,
  },
  cameraPreview: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  cameraPreviewText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  actionButton: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#c69aff',
    shadowOpacity: 0.22,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  photoAction: {
    backgroundColor: '#6f43b3',
    borderColor: '#d7b4ff',
  },
  breakDownAction: {
    backgroundColor: '#a44dd0',
    borderColor: '#f1c8ff',
  },
  actionIcon: {
    color: '#FFFFFF',
    fontSize: 17,
    marginRight: 6,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.98 }],
  },
  cameraButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  cameraButton: {
    flex: 1,
    minHeight: 54,
    backgroundColor: '#f1e4ff',
    borderColor: '#d7b4ff',
    borderWidth: 1,
    borderRadius: 17,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snapButton: {
    backgroundColor: MOODI_THEME.colors.gold,
    borderColor: '#fff0a8',
  },
  cameraButtonText: {
    color: '#321143',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  snapButtonText: {
    color: MOODI_THEME.colors.goldText,
  },
  lowerGrid: {
    marginBottom: 5,
  },
  lowerGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  wideColumn: {
    flex: 1,
  },
  sectionCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  stepButton: {
    backgroundColor: 'rgba(232, 199, 246, 0.96)',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 13,
    marginBottom: 9,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  stepComplete: {
    backgroundColor: '#c9f2ba',
  },
  stepCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#75439C',
    marginRight: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCheckCircleComplete: {
    backgroundColor: '#409468',
    borderColor: '#409468',
  },
  stepCheck: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  stepText: {
    color: '#321143',
    fontSize: 15,
    fontWeight: '600',
  },
  rewardCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    padding: 17,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  rewardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rewardTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 19,
    fontWeight: 'bold',
  },
  rewardCount: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: 'bold',
  },
  rewardTrack: {
    height: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(216,184,231,0.7)',
    marginTop: 13,
    overflow: 'hidden',
  },
  rewardFill: {
    height: '100%',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 12,
  },
  rewardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    alignItems: 'center',
  },
  rewardInfo: {
    flex: 1,
  },
  rewardSmall: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
  },
  snackBox: {
    alignItems: 'center',
    marginLeft: 12,
  },
  snackEmoji: {
    fontSize: 29,
  },
  snackLabel: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
  },
  snackName: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  motivationCard: {
    backgroundColor: '#f3e5ff',
    borderRadius: 22,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#dcbaff',
    shadowColor: '#c68cff',
    shadowOpacity: 0.18,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  motivationHeart: {
    color: '#a42fc7',
    fontSize: 35,
    marginRight: 12,
  },
  motivationText: {
    flex: 1,
    color: '#54146b',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  fullscreenPhoto: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    backgroundColor: 'rgba(12, 5, 24, 0.98)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  fullscreenPhotoImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenDisclaimer: {
    position: 'absolute',
    bottom: 22,
    color: '#FFFFFF',
    backgroundColor: 'rgba(35, 14, 58, 0.82)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  menuOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 15,
    backgroundColor: 'rgba(12, 5, 24, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  menuCard: {
    width: '100%',
    maxWidth: 360,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    backgroundColor: MOODI_THEME.colors.cardBg,
    shadowColor: '#B777FF',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  menuTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  menuClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  menuCloseText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 25,
    lineHeight: 28,
  },
  menuItem: {
    marginTop: 9,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.3)',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
  },
  menuItemText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  fullscreenClose: {
    position: 'absolute',
    top: 20,
    right: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  fullscreenCloseText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

