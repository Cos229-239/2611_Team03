import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import BottomNav from '@/components/BottomNav';
import {
  BreakdownProgress,
  BreakdownStep,
  useAppState,
} from '../../moodiBrain/useAppState';
import { compressPhotoUri } from '../../moodiBrain/compressPhoto';
import { MOODI_THEME } from '../../theme/moodiTheme';

const defaultTask = 'Clean My Desk';
const defaultCategory = 'Home / Cleaning';
const deskReferencePhoto = {
  uri: 'https://images.unsplash.com/photo-1566699270403-3f7e3f340664?auto=format&fit=crop&w=1400&q=85',
};

const cleaningSteps: BreakdownStep[] = [
  {
    id: 'remove-trash',
    label: 'Remove trash',
    description: 'Papers, wrappers, and unnecessary items.',
    icon: 'delete-outline',
    complete: false,
  },
  {
    id: 'put-books-away',
    label: 'Put books away',
    description: 'Books, notebooks, and supplies.',
    icon: 'book-open-variant',
    complete: false,
  },
  {
    id: 'organize-papers',
    label: 'Organize loose papers',
    description: 'Sort and file important documents.',
    icon: 'file-document-multiple-outline',
    complete: false,
  },
  {
    id: 'remove-cups',
    label: 'Remove cups and unnecessary items',
    description: 'Clear cups and anything you no longer need.',
    icon: 'cup-outline',
    complete: false,
  },
  {
    id: 'wipe-desk',
    label: 'Wipe and organize the desk',
    description: 'Wipe the surface and put essentials in order.',
    icon: 'broom',
    complete: false,
  },
];

const progressStages: {
  percentage: number;
  label: string;
  imageSource: ImageSourcePropType;
}[] = [
  {
    percentage: 0,
    label: 'Original cluttered desk',
    imageSource: deskReferencePhoto,
  },
  {
    percentage: 20,
    label: 'Trash removed',
    imageSource: require('../../../assets/images/procrastination/desk-progress-20-trash-removed.jpg'),
  },
  {
    percentage: 40,
    label: 'Books put away',
    imageSource: require('../../../assets/images/procrastination/desk-progress-40-books-put-away.jpg'),
  },
  {
    percentage: 60,
    label: 'Loose papers organized',
    imageSource: require('../../../assets/images/procrastination/desk-progress-60-papers-organized.jpg'),
  },
  {
    percentage: 80,
    label: 'Cups and extra items removed',
    imageSource: require('../../../assets/images/procrastination/desk-progress-80-items-removed.jpg'),
  },
  {
    percentage: 100,
    label: 'Clean and organized desk',
    imageSource: require('../../../assets/images/procrastination/desk-progress-100-clean-desk.jpg'),
  },
];

function getStringParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export default function ProgressScreen() {
  const params = useLocalSearchParams<{
    task?: string | string[];
    category?: string | string[];
    sessionId?: string | string[];
    taskId?: string | string[];
    beforePhotoUri?: string | string[];
  }>();
  const routeTask = getStringParam(params.task);
  const routeCategory = getStringParam(params.category);
  const taskName = routeTask || defaultTask;
  const categoryName = routeCategory || defaultCategory;
  const routeSessionId = getStringParam(params.sessionId);
  const routeTaskId = getStringParam(params.taskId) || null;
  const sessionId =
    routeSessionId ||
    `${categoryName}:${taskName}`;
  const beforePhotoParam = getStringParam(params.beforePhotoUri) || null;

  return (
    <BreakdownContent
      key={sessionId}
      sessionId={sessionId}
      taskName={taskName}
      categoryName={categoryName}
      taskId={routeTaskId}
      beforePhotoParam={beforePhotoParam}
    />
  );
}

function BreakdownContent({
  sessionId,
  taskName,
  categoryName,
  taskId,
  beforePhotoParam,
}: {
  sessionId: string;
  taskName: string;
  categoryName: string;
  taskId: string | null;
  beforePhotoParam: string | null;
}) {
  const storedSession = useAppState(
    (state) => state.breakdownProgress[sessionId]
  );
  const saveBreakdownProgress = useAppState(
    (state) => state.saveBreakdownProgress
  );
  const treatsBalance = useAppState((state) => state.petSync.treatsBalance);
  const feedPet = useAppState((state) => state.feedPet);
  const saveProgressPhoto = useAppState(
    (state) => state.saveProgressPhoto
  );
  const setActiveBreakDownTask = useAppState(
    (state) => state.setActiveBreakDownTask
  );
  const linkedTask = useAppState((state) =>
    taskId
      ? state.tasks.find((task) => task.id === taskId)
      : state.tasks.find(
          (task) =>
            task.title.trim().toLowerCase() ===
            taskName.trim().toLowerCase()
        )
  );
  const { width } = useWindowDimensions();
  const wideLayout = width >= 820;
  const [steps, setSteps] = useState<BreakdownStep[]>(
    () => storedSession?.steps ?? cleaningSteps
  );
  const [beforePhotoUri, setBeforePhotoUri] = useState<string | null>(
    () => storedSession?.beforePhotoUri ?? beforePhotoParam
  );
  const [afterPhotoUri, setAfterPhotoUri] = useState<string | null>(
    () => storedSession?.afterPhotoUri ?? null
  );
  const [taskCompleted, setTaskCompleted] = useState(
    () => storedSession?.taskCompleted ?? false
  );
  const [earnedRewardPoints, setEarnedRewardPoints] = useState(
    () => storedSession?.earnedRewardPoints ?? 0
  );
  const [completionDate, setCompletionDate] = useState<string | null>(
    () => storedSession?.completionDate ?? null
  );
  const [taskPendingReview, setTaskPendingReview] = useState(
    () => linkedTask?.progress === 'pending-review'
  );
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState<{
    source: ImageSourcePropType;
    label: string;
  } | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const cameraRef = useRef<CameraView>(null);
  const bounce = useRef(new Animated.Value(0)).current;
  const sparkleOpacity = useRef(new Animated.Value(0.55)).current;
  const lastCompletedCount = useRef(
    steps.filter((step) => step.complete).length
  );
  const [permission, requestPermission] = useCameraPermissions();

  const completedCount = steps.filter((step) => step.complete).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const canCompleteTask =
    completedCount === steps.length &&
    Boolean(afterPhotoUri) &&
    !taskCompleted &&
    !taskPendingReview &&
    Boolean(linkedTask);
  const encouragementMessages = [
    'A fresh start is enough for now. You can do this one small step at a time.',
    'Nice start! Every item you move is real progress.',
    'Look at you go—Mochi is cheering you on!',
    'You’re making space for what matters. Keep going at your own pace.',
    'So close! Your desk is getting clearer with every step.',
    'Look how far you’ve come! Your space is ready for its final photo.',
  ];
  const encouragement =
    encouragementMessages[Math.min(completedCount, encouragementMessages.length - 1)];

  useEffect(() => {
    setActiveBreakDownTask(taskName);
  }, [setActiveBreakDownTask, taskName]);

  useEffect(() => {
    setTaskPendingReview(linkedTask?.progress === 'pending-review');
  }, [linkedTask?.progress]);

  useEffect(() => {
    let isMounted = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotion
    );

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) {
          setReduceMotion(enabled);
        }
      })
      .catch((error: unknown) => {
        console.error('Could not read the reduced-motion preference.', error);
      });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const progress: BreakdownProgress = {
      taskName,
      categoryName,
      steps,
      progressPercent,
      beforePhotoUri,
      afterPhotoUri,
      earnedRewardPoints,
      taskCompleted,
      completionDate,
      linkedTaskId: storedSession?.linkedTaskId ?? null,
    };
    saveBreakdownProgress(sessionId, progress);
  }, [
    afterPhotoUri,
    beforePhotoUri,
    categoryName,
    completionDate,
    earnedRewardPoints,
    progressPercent,
    saveBreakdownProgress,
    sessionId,
    steps,
    storedSession?.linkedTaskId,
    taskCompleted,
    taskName,
  ]);

  useEffect(() => {
    if (reduceMotion) {
      bounce.setValue(0);
      sparkleOpacity.setValue(0.65);
      return;
    }

    const sparkleAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleOpacity, {
          toValue: 0.95,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(sparkleOpacity, {
          toValue: 0.3,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    sparkleAnimation.start();
    return () => sparkleAnimation.stop();
  }, [bounce, reduceMotion, sparkleOpacity]);

  useEffect(() => {
    if (
      reduceMotion ||
      completedCount <= lastCompletedCount.current
    ) {
      lastCompletedCount.current = completedCount;
      return;
    }

    lastCompletedCount.current = completedCount;
    Animated.sequence([
      Animated.timing(bounce, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(bounce, {
        toValue: 0,
        duration: 260,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [bounce, completedCount, reduceMotion]);

  const toggleStep = (stepId: string) => {
    if (taskCompleted) {
      return;
    }

    setSteps((currentSteps) =>
      currentSteps.map((step) =>
        step.id === stepId ? { ...step, complete: !step.complete } : step
      )
    );
  };

  const openAfterCamera = async () => {
    if (taskCompleted) {
      return;
    }

    if (!permission?.granted) {
      try {
        const result = await requestPermission();
        if (!result.granted) {
          Alert.alert(
            'Camera permission needed',
            'Allow camera access to take an after photo.'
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
      setAfterPhotoUri(compressedUri);
      setCameraOpen(false);
      setCameraReady(false);
    } catch (error) {
      Alert.alert(
        'Unable to take photo',
        error instanceof Error ? error.message : 'Please try again.'
      );
    }
  };

  const completeTask = () => {
    if (!canCompleteTask || !afterPhotoUri) {
      return;
    }

    const state = useAppState.getState();
    const linkedTask = taskId
      ? state.tasks.find((task) => task.id === taskId)
      : state.tasks.find(
          (task) =>
            task.title.trim().toLowerCase() ===
            taskName.trim().toLowerCase()
        );

    if (!linkedTask) {
      Alert.alert(
        'Task not found',
        'Start this breakdown from a task on your mission board.'
      );
      return;
    }

    const currentProgress: BreakdownProgress = {
      taskName,
      categoryName,
      steps,
      progressPercent,
      beforePhotoUri,
      afterPhotoUri,
      earnedRewardPoints,
      taskCompleted,
      completionDate,
      linkedTaskId: linkedTask.id,
    };
    saveBreakdownProgress(sessionId, currentProgress);

    if (linkedTask.requiresReview && linkedTask.assignedTo !== 'parent-1') {
      saveProgressPhoto('after', afterPhotoUri);
      setTaskPendingReview(true);
      return;
    }

    const completedAt = new Date().toISOString();
    const completed = useAppState
      .getState()
      .completeBreakdownSession(sessionId, linkedTask.id, completedAt);

    if (!completed) {
      Alert.alert(
        'Task could not be completed',
        'Check that all steps and your after photo are saved, then try again.'
      );
      return;
    }

    const savedProgress =
      useAppState.getState().breakdownProgress[sessionId];
    setEarnedRewardPoints(savedProgress.earnedRewardPoints);
    setCompletionDate(savedProgress.completionDate);
    setTaskCompleted(savedProgress.taskCompleted);
  };

  const returnToChooseTask = () => {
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
  };

  const bounceOffset = bounce.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -13],
  });

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              onPress={returnToChooseTask}
              style={styles.backButton}
            >
              <Text style={styles.backButtonText}>‹ Back</Text>
            </Pressable>
            <Text style={styles.logo}>♡ Moodi</Text>
            <View style={styles.headerSpacer} />
          </View>

          <LinearGradient
            colors={['#F6E8FF', '#E3C7FA']}
            style={styles.titleCard}
          >
            <Text style={styles.titleEyebrow}>ONE STEP AT A TIME</Text>
            <Text style={styles.title}>Break It Down</Text>
          </LinearGradient>

          <View style={styles.heroCard}>
            <Animated.Text
              style={[styles.heroSparkle, styles.heroSparkleLeft, { opacity: sparkleOpacity }]}
            >
              ✦
            </Animated.Text>
            <Animated.Text
              style={[styles.heroSparkle, styles.heroSparkleRight, { opacity: sparkleOpacity }]}
            >
              ✧
            </Animated.Text>
            <View style={styles.heroRow}>
              <Image
                source={require('../../../assets/images/procrastination/choose-task.png')}
                style={styles.moodiImage}
                resizeMode="contain"
                accessibilityLabel="Moodi"
              />
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>
                  Look how far you’ve come! Let’s clear your space one small
                  step at a time.
                </Text>
              </View>
              <Animated.Image
                source={require('../../../assets/images/procrastination/axolotl.png')}
                style={[
                  styles.mochiImage,
                  { transform: [{ translateY: bounceOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Mochi the axolotl"
              />
            </View>
          </View>

          <View style={styles.taskCard}>
            <View style={styles.taskIcon}>
              <MaterialCommunityIcons
                name="clipboard-check-outline"
                size={25}
                color="#FFD0E7"
              />
            </View>
            <View style={styles.taskTextContainer}>
              <Text style={styles.taskEyebrow}>{categoryName}</Text>
              <Text style={styles.taskName}>{taskName}</Text>
            </View>
          </View>

          <View style={styles.photoComparisonCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconWell}>
                <MaterialCommunityIcons
                  name="camera-outline"
                  size={21}
                  color={MOODI_THEME.colors.gold}
                />
              </View>
              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>After Photo</Text>
                <Text style={styles.sectionSubtitle}>
                  Capture your desk after completing the cleaning steps.
                </Text>
              </View>
            </View>

            <View style={[styles.userPhotoCard, styles.afterPhotoCard]}>
              <Text style={styles.photoLabel}>After</Text>
              <View style={styles.userPhotoFrame}>
                {cameraOpen ? (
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
                ) : afterPhotoUri ? (
                  <>
                    <Image
                      source={{ uri: afterPhotoUri }}
                      style={styles.userPhoto}
                      resizeMode="cover"
                      accessibilityLabel="Your actual after photo"
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Expand your after photo"
                      onPress={() =>
                        setExpandedPhoto({
                          source: { uri: afterPhotoUri },
                          label: 'Your after photo',
                        })
                      }
                      style={styles.expandButton}
                    >
                      <MaterialCommunityIcons
                        name="fullscreen"
                        size={21}
                        color="#FFFFFF"
                      />
                    </Pressable>
                  </>
                ) : (
                  <View style={styles.photoEmpty}>
                    <MaterialCommunityIcons
                      name="image-plus-outline"
                      size={30}
                      color="#C8B2DB"
                    />
                    <Text style={styles.photoEmptyText}>
                      Your after photo will appear here
                    </Text>
                  </View>
                )}
              </View>
              <Text style={styles.photoNote}>
                {afterPhotoUri
                  ? 'Your actual photo'
                  : 'Capture after the cleaning steps'}
              </Text>
              {!cameraOpen && !taskCompleted && (
                <Pressable
                  accessibilityRole="button"
                  onPress={openAfterCamera}
                  style={({ pressed }) => [
                    styles.afterPhotoButton,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={afterPhotoUri ? 'camera-retake-outline' : 'camera'}
                    size={18}
                    color="#FFFFFF"
                  />
                  <Text style={styles.afterPhotoButtonText}>
                    {afterPhotoUri ? 'Retake After Photo' : 'Take After Photo'}
                  </Text>
                </Pressable>
              )}
            </View>

            {cameraOpen && (
              <View style={styles.cameraActions}>
                {(['Snap Photo', 'Cancel'] as const).map((button) => (
                  <Pressable
                    key={button}
                    accessibilityRole="button"
                    onPress={() => handleCameraButtonPress(button)}
                    style={[
                      styles.cameraActionButton,
                      button === 'Snap Photo' && styles.snapButton,
                    ]}
                  >
                    <Text
                      style={[
                        styles.cameraActionText,
                        button === 'Snap Photo' && styles.snapButtonText,
                      ]}
                    >
                      {button === 'Snap Photo' ? '⌾  Snap Photo' : button}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          <View style={[styles.mainGrid, wideLayout && styles.mainGridWide]}>
            <View style={[styles.checklistCard, wideLayout && styles.checklistWide]}>
              <View style={styles.sectionHeadingRow}>
                <View style={styles.sectionIconWell}>
                  <MaterialCommunityIcons
                    name="format-list-checks"
                    size={21}
                    color={MOODI_THEME.colors.gold}
                  />
                </View>
                <View style={styles.sectionHeadingText}>
                  <Text style={styles.sectionTitle}>Cleaning Checklist</Text>
                  <Text style={styles.sectionSubtitle}>
                    Check off each small step when it’s done.
                  </Text>
                </View>
              </View>

              {steps.map((step) => (
                <Pressable
                  key={step.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{
                    checked: step.complete,
                    disabled: taskCompleted,
                  }}
                  disabled={taskCompleted}
                  onPress={() => toggleStep(step.id)}
                  style={[
                    styles.stepCard,
                    step.complete && styles.stepCardComplete,
                  ]}
                >
                  <View
                    style={[
                      styles.stepIconWell,
                      step.complete && styles.stepIconWellComplete,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={
                        step.icon as React.ComponentProps<
                          typeof MaterialCommunityIcons
                        >['name']
                      }
                      size={22}
                      color={step.complete ? '#28754E' : '#9A65C0'}
                    />
                  </View>
                  <View style={styles.stepDescription}>
                    <Text
                      style={[
                        styles.stepTitle,
                        step.complete && styles.stepTitleComplete,
                      ]}
                    >
                      {step.label}
                    </Text>
                    <Text
                      style={[
                        styles.stepDetail,
                        step.complete && styles.stepDetailComplete,
                      ]}
                    >
                      {step.description}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      step.complete && styles.checkboxComplete,
                    ]}
                  >
                    {step.complete && (
                      <MaterialCommunityIcons
                        name="check"
                        size={17}
                        color="#FFFFFF"
                      />
                    )}
                  </View>
                </Pressable>
              ))}
            </View>

            <View style={[styles.progressColumn, wideLayout && styles.progressWide]}>
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <Text style={styles.sectionTitle}>Your Progress</Text>
                  <Text style={styles.progressPercent}>{progressPercent}%</Text>
                </View>
                <Text style={styles.progressCount}>
                  {completedCount} of {steps.length} steps complete
                </Text>
                <View
                  accessibilityRole="progressbar"
                  accessibilityValue={{
                    min: 0,
                    max: 100,
                    now: progressPercent,
                  }}
                  style={styles.progressTrack}
                >
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>

                <View style={styles.rewardRow}>
                  <View style={styles.rewardIconWell}>
                    <MaterialCommunityIcons
                      name="gift-outline"
                      size={22}
                      color={MOODI_THEME.colors.gold}
                    />
                  </View>
                  <View style={styles.rewardDescription}>
                    <Text style={styles.rewardTitle}>Task reward</Text>
                    <Text style={styles.rewardText}>
                      {earnedRewardPoints} Mochi treat
                      {earnedRewardPoints === 1 ? '' : 's'} earned
                    </Text>
                  </View>
                </View>
                <Text style={styles.walletText}>
                  Treats in Mochi’s pouch: {treatsBalance}
                </Text>
                {treatsBalance > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => feedPet(1, 'PET_FED_SNACKS')}
                    style={({ pressed }) => [
                      styles.feedButton,
                      pressed && styles.buttonPressed,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="food-apple-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.feedButtonText}>Give Mochi a snack</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.mochiMessageCard}>
                <View style={styles.mochiImageWrap}>
                  <Animated.Image
                    source={require('../../../assets/images/procrastination/axolotl.png')}
                    style={[
                      styles.mochiRewardImage,
                      { transform: [{ translateY: bounceOffset }] },
                    ]}
                    resizeMode="contain"
                    accessibilityLabel="Mochi celebrates each completed step"
                  />
                  <Animated.Text
                    style={[
                      styles.rewardSparkle,
                      styles.rewardSparkleLeft,
                      { opacity: sparkleOpacity },
                    ]}
                  >
                    ✦
                  </Animated.Text>
                  <Animated.Text
                    style={[
                      styles.rewardSparkle,
                      styles.rewardSparkleRight,
                      { opacity: sparkleOpacity },
                    ]}
                  >
                    ✧
                  </Animated.Text>
                </View>
                <Text style={styles.mochiMessage}>{encouragement}</Text>
              </View>
            </View>
          </View>

          {progressPercent === 100 && (
            <View style={styles.stepsCompleteBanner}>
              <Text style={styles.stepsCompleteText}>
                ✨ Your cleaning steps are complete! ✨
              </Text>
              {!taskCompleted && (
                <Text style={styles.stepsCompleteHint}>
                  Take an after photo to finish and collect your reward.
                </Text>
              )}
            </View>
          )}

          <View style={styles.previewCard}>
            <View style={styles.sectionHeadingRow}>
              <View style={styles.sectionIconWell}>
                <MaterialCommunityIcons
                  name="image-multiple-outline"
                  size={21}
                  color={MOODI_THEME.colors.gold}
                />
              </View>
              <View style={styles.sectionHeadingText}>
                <Text style={styles.sectionTitle}>Cleaning Progress Preview</Text>
                <Text style={styles.sectionSubtitle}>
                  Illustrative photos of similar desks, not your actual desk.
                </Text>
              </View>
            </View>

            <View style={styles.stageGrid}>
              {progressStages.map((stage) => {
                const isCurrentStage = stage.percentage === progressPercent;
                const photoLabel = `${stage.label} reference photo`;
                return (
                  <View
                    key={stage.percentage}
                    style={[
                      styles.stageCard,
                      wideLayout && styles.stageCardWide,
                      isCurrentStage && styles.stageCardCurrent,
                    ]}
                  >
                    <View style={styles.stageTitleRow}>
                      <Text style={styles.stagePercent}>{stage.percentage}%</Text>
                      {isCurrentStage && (
                        <View style={styles.currentStageBadge}>
                          <Text style={styles.currentStageText}>Current</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.stageLabel}>{stage.label}</Text>
                    <View style={styles.stageImageFrame}>
                      <Image
                        source={stage.imageSource}
                        style={styles.stageImage}
                        resizeMode="cover"
                        accessibilityLabel={photoLabel}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Expand ${stage.label} reference photo`}
                        onPress={() =>
                          setExpandedPhoto({
                            source: stage.imageSource,
                            label: photoLabel,
                          })
                        }
                        style={styles.expandButton}
                      >
                        <MaterialCommunityIcons
                          name="fullscreen"
                          size={18}
                          color="#FFFFFF"
                        />
                      </Pressable>
                    </View>
                    <Text style={styles.stageDisclaimer}>
                      Illustrative reference, not your actual desk
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {taskCompleted && (
            <View style={styles.completionCard}>
              <Text style={styles.completionSparkle}>✦  ✧  ✦</Text>
              <Text style={styles.completionMessage}>
                You did it! Small steps make big changes.
              </Text>
              <Text style={styles.completionDetails}>
                Mochi earned {earnedRewardPoints} treat
                {earnedRewardPoints === 1 ? '' : 's'} for {taskName}.
              </Text>
              {completionDate && (
                <Text style={styles.completionDate}>
                  Completed {new Date(completionDate).toLocaleDateString()}
                </Text>
              )}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canCompleteTask }}
            disabled={!canCompleteTask}
            onPress={completeTask}
            style={({ pressed }) => [
              styles.completeButton,
              !canCompleteTask && styles.completeButtonDisabled,
              pressed && canCompleteTask && styles.buttonPressed,
            ]}
          >
            <MaterialCommunityIcons
              name={
                taskCompleted
                  ? 'check-circle'
                  : taskPendingReview
                    ? 'clock-outline'
                    : 'trophy-outline'
              }
              size={21}
              color={
                taskCompleted || taskPendingReview
                  ? '#1C6A46'
                  : MOODI_THEME.colors.goldText
              }
            />
            <Text
              style={[
                styles.completeButtonText,
                (taskCompleted || taskPendingReview) &&
                  styles.completeButtonTextDone,
              ]}
            >
              {taskCompleted
                ? 'Task Complete'
                : taskPendingReview
                  ? 'Awaiting Parent Review'
                  : 'Complete Task'}
            </Text>
          </Pressable>
          {!taskCompleted && !taskPendingReview && (
            <Text style={styles.completeHint}>
              Finish all five steps and take your after photo to complete.
            </Text>
          )}

        </View>
      </ScrollView>

      <BottomNav activeTab="progress" />

      {expandedPhoto && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={expandedPhoto.source}
            style={styles.fullscreenImage}
            resizeMode="contain"
            accessibilityLabel={expandedPhoto.label}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close full-screen photo"
            onPress={() => setExpandedPhoto(null)}
            style={styles.fullscreenClose}
          >
            <MaterialCommunityIcons
              name="close"
              size={22}
              color="#FFFFFF"
            />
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
    paddingTop: 10,
    paddingBottom: 28,
  },
  content: {
    width: '100%',
    maxWidth: 1120,
  },
  topBar: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    minWidth: 70,
    minHeight: 38,
    justifyContent: 'center',
  },
  backButtonText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  logo: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  headerSpacer: {
    width: 70,
  },
  titleCard: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 650,
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 18,
    marginBottom: 16,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.82)',
    shadowColor: '#e7b6ff',
    shadowOpacity: 0.38,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  titleEyebrow: {
    color: '#82549D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    color: '#401052',
    fontSize: 29,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#c69aff',
    shadowOpacity: 0.2,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  heroRow: {
    minHeight: 158,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moodiImage: {
    width: '25%',
    height: 150,
  },
  speechBubble: {
    flex: 1,
    minHeight: 100,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 15,
    marginHorizontal: 5,
    backgroundColor: '#F6E9FF',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: '#D6B2F2',
    shadowColor: '#E8B7FF',
    shadowOpacity: 0.22,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 2 },
  },
  speechText: {
    color: '#501B70',
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  mochiImage: {
    width: '20%',
    height: 105,
  },
  heroSparkle: {
    position: 'absolute',
    zIndex: 2,
    color: MOODI_THEME.colors.gold,
    fontSize: 20,
  },
  heroSparkleLeft: {
    left: '24%',
    top: 10,
  },
  heroSparkleRight: {
    right: '22%',
    bottom: 8,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 14,
    borderRadius: 20,
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  taskIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 157, 206, 0.15)',
    marginRight: 12,
  },
  taskTextContainer: {
    flex: 1,
  },
  taskEyebrow: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  taskName: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 21,
    fontWeight: '900',
    marginTop: 2,
  },
  photoComparisonCard: {
    padding: 16,
    marginBottom: 16,
    borderRadius: 24,
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    shadowColor: '#b777ff',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 13,
  },
  sectionIconWell: {
    width: 39,
    height: 39,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(201, 167, 255, 0.14)',
    marginRight: 10,
  },
  sectionHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 19,
    fontWeight: '900',
  },
  sectionSubtitle: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  userPhotoCard: {
    flex: 1,
    minWidth: 0,
    marginBottom: 14,
  },
  afterPhotoCard: {
    flex: 0,
    width: '100%',
  },
  photoLabel: {
    color: '#F6E9FF',
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 7,
  },
  userPhotoFrame: {
    height: 205,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#291844',
    borderWidth: 1,
    borderColor: 'rgba(216, 185, 255, 0.55)',
  },
  userPhoto: {
    width: '100%',
    height: '100%',
  },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  photoEmptyText: {
    color: '#D5C2E5',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 7,
  },
  photoNote: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    marginTop: 6,
  },
  expandButton: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31, 12, 49, 0.82)',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  afterPhotoButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#A936C6',
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#E6B9FF',
    paddingHorizontal: 13,
    marginTop: 9,
  },
  afterPhotoButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  cameraPreview: {
    width: '100%',
    height: '100%',
  },
  cameraActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  cameraActionButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1E4FF',
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#D7B4FF',
    marginHorizontal: 4,
  },
  snapButton: {
    backgroundColor: MOODI_THEME.colors.gold,
    borderColor: '#FFF1A2',
  },
  cameraActionText: {
    color: '#321143',
    fontSize: 14,
    fontWeight: '900',
  },
  snapButtonText: {
    color: MOODI_THEME.colors.goldText,
  },
  mainGrid: {
    flexDirection: 'column',
  },
  mainGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checklistCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 15,
    marginBottom: 15,
  },
  checklistWide: {
    flex: 1.25,
    marginRight: 14,
  },
  stepCard: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F2E6FA',
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#D4B5E5',
    paddingVertical: 10,
    paddingHorizontal: 11,
    marginBottom: 9,
  },
  stepCardComplete: {
    backgroundColor: '#D8F3E3',
    borderColor: '#82C9A1',
  },
  stepIconWell: {
    width: 41,
    height: 41,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(170, 114, 204, 0.13)',
    marginRight: 10,
  },
  stepIconWellComplete: {
    backgroundColor: 'rgba(47, 134, 87, 0.13)',
  },
  stepDescription: {
    flex: 1,
    minWidth: 0,
  },
  stepTitle: {
    color: '#44135D',
    fontSize: 14,
    fontWeight: '900',
  },
  stepTitleComplete: {
    color: '#245B3E',
  },
  stepDetail: {
    color: '#70527E',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  stepDetailComplete: {
    color: '#416A54',
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#A87BC2',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  checkboxComplete: {
    backgroundColor: '#32915D',
    borderColor: '#32915D',
  },
  progressColumn: {
    flex: 1,
  },
  progressWide: {
    flex: 0.9,
  },
  progressCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 16,
    marginBottom: 14,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressPercent: {
    color: MOODI_THEME.colors.gold,
    fontSize: 25,
    fontWeight: '900',
  },
  progressCount: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  progressTrack: {
    height: 16,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(216,184,231,0.62)',
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
    backgroundColor: MOODI_THEME.colors.gold,
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  rewardIconWell: {
    width: 39,
    height: 39,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 211, 61, 0.14)',
    marginRight: 10,
  },
  rewardDescription: {
    flex: 1,
  },
  rewardTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  rewardText: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  walletText: {
    color: '#EBDDF7',
    fontSize: 12,
    marginTop: 12,
  },
  feedButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#A936C6',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E6B9FF',
    marginTop: 10,
  },
  feedButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 7,
  },
  mochiMessageCard: {
    minHeight: 118,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6E9FF',
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: '#D7B5F1',
    padding: 12,
    marginBottom: 14,
  },
  mochiImageWrap: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  mochiRewardImage: {
    width: 78,
    height: 74,
  },
  rewardSparkle: {
    position: 'absolute',
    color: '#C57B1A',
    fontSize: 17,
  },
  rewardSparkleLeft: {
    left: -1,
    top: 4,
  },
  rewardSparkleRight: {
    right: -1,
    bottom: 5,
  },
  mochiMessage: {
    flex: 1,
    color: '#54146B',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  stepsCompleteBanner: {
    alignItems: 'center',
    padding: 14,
    marginBottom: 15,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 211, 61, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 211, 61, 0.6)',
  },
  stepsCompleteText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  stepsCompleteHint: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  previewCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    padding: 15,
    marginBottom: 16,
  },
  stageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  stageCard: {
    width: '48.5%',
    backgroundColor: 'rgba(255,255,255,0.045)',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(201,167,255,0.25)',
    padding: 9,
    marginBottom: 10,
  },
  stageCardWide: {
    width: '31.8%',
  },
  stageCardCurrent: {
    borderColor: MOODI_THEME.colors.gold,
    borderWidth: 1.5,
    shadowColor: MOODI_THEME.colors.gold,
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 3,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  stagePercent: {
    color: MOODI_THEME.colors.gold,
    fontSize: 15,
    fontWeight: '900',
  },
  currentStageBadge: {
    backgroundColor: 'rgba(255,211,61,0.17)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  currentStageText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 9,
    fontWeight: '800',
  },
  stageLabel: {
    minHeight: 32,
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    marginBottom: 7,
  },
  stageImageFrame: {
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#2A193F',
  },
  stageImage: {
    width: '100%',
    height: '100%',
  },
  stageDisclaimer: {
    color: '#D9C6E9',
    fontSize: 9,
    marginTop: 5,
  },
  completionCard: {
    alignItems: 'center',
    padding: 17,
    marginBottom: 13,
    borderRadius: 22,
    backgroundColor: '#E2F6E9',
    borderWidth: 2,
    borderColor: '#8DD5A7',
    shadowColor: '#8DD5A7',
    shadowOpacity: 0.32,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  completionSparkle: {
    color: '#B27615',
    fontSize: 20,
    fontWeight: '900',
  },
  completionMessage: {
    color: '#225A3C',
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 4,
  },
  completionDetails: {
    color: '#3D7657',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 5,
  },
  completionDate: {
    color: '#527663',
    fontSize: 11,
    marginTop: 4,
  },
  completeButton: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FFF1A2',
    marginBottom: 5,
    shadowColor: '#FFD33D',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  completeButtonDisabled: {
    backgroundColor: '#756986',
    borderColor: '#A99AB5',
    shadowOpacity: 0,
    elevation: 0,
  },
  completeButtonText: {
    color: MOODI_THEME.colors.goldText,
    fontSize: 16,
    fontWeight: '900',
    marginLeft: 8,
  },
  completeButtonTextDone: {
    color: '#1C6A46',
  },
  completeHint: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginBottom: 13,
  },
  buttonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  fullscreenPhoto: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    backgroundColor: 'rgba(12, 5, 24, 0.98)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  fullscreenImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenClose: {
    position: 'absolute',
    top: 20,
    right: 18,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
});
