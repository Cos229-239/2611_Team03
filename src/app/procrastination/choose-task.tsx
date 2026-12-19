import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import BottomNav from '@/components/BottomNav';
import NotificationBell from '@/components/notifications/NotificationBell';
import { MOODI_THEME } from '../../theme/moodiTheme';
import { useAppState } from '../../moodiBrain/useAppState';

type Category = {
  id: string;
  label: string;
  tasks: string[];
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  iconColor: string;
};

const categories: Category[] = [
  {
    id: 'school',
    label: 'School / Homework',
    tasks: ['Assignments', 'Study', 'Projects'],
    icon: 'school-outline',
    iconColor: '#93D9FF',
  },
  {
    id: 'work',
    label: 'Work Tasks',
    tasks: ['Job', 'To-Do List', 'Deadlines'],
    icon: 'briefcase-outline',
    iconColor: '#FFD970',
  },
  {
    id: 'home',
    label: 'Home / Cleaning',
    tasks: ['Chores', 'Organize', 'Declutter'],
    icon: 'broom',
    iconColor: '#FF9AC7',
  },
  {
    id: 'self-care',
    label: 'Self-Care',
    tasks: ['Rest', 'Health', 'Mindset'],
    icon: 'heart-pulse',
    iconColor: '#FF8EA8',
  },
  {
    id: 'organize',
    label: 'Organize My Space',
    tasks: ['Closet', 'Room', 'Work Area'],
    icon: 'archive-outline',
    iconColor: '#B9A5FF',
  },
  {
    id: 'project',
    label: 'Finish a Project',
    tasks: ['Plan', 'Build', 'Complete'],
    icon: 'lightbulb-on-outline',
    iconColor: '#FFE47D',
  },
  {
    id: 'routines',
    label: 'Routines & Habits',
    tasks: ['Daily Tasks', 'Habits', 'Consistency'],
    icon: 'calendar-check-outline',
    iconColor: '#9AE8C1',
  },
  {
    id: 'custom',
    label: 'Other / Custom',
    tasks: ['Create Your Own Task'],
    icon: 'dots-horizontal-circle-outline',
    iconColor: '#FFB0E8',
  },
];

const clutterPhoto = {
  uri: 'https://images.unsplash.com/photo-1566699270403-3f7e3f340664?auto=format&fit=crop&w=1400&q=85',
};
const nativeDriver = Platform.OS !== 'web';

type CategoryCardProps = {
  category: Category;
  selected: boolean;
  wideLayout: boolean;
  reduceMotion: boolean;
  onPress: () => void;
};

function CategoryCard({
  category,
  selected,
  wideLayout,
  reduceMotion,
  onPress,
}: CategoryCardProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const gradientColors = selected
    ? (['#70459F', '#39205F'] as const)
    : (['#563581', '#302050'] as const);

  const animateScale = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }

    Animated.spring(scale, {
      toValue,
      useNativeDriver: nativeDriver,
      speed: 28,
      bounciness: 3,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.categoryCardWrap,
        { width: wideLayout ? '23.5%' : '48.5%' },
        { transform: [{ scale }] },
        selected && styles.categoryCardGlow,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        onPressIn={() => animateScale(0.97)}
        onPressOut={() => animateScale(1)}
        style={[
          styles.categoryCard,
          selected && styles.categoryCardSelected,
        ]}
      >
        <LinearGradient colors={gradientColors} style={styles.categoryGradient}>
          <View style={styles.categoryCardTop}>
            <View style={styles.categoryIconWell}>
              <MaterialCommunityIcons
                name={category.icon}
                size={30}
                color={category.iconColor}
              />
            </View>
            <View style={styles.arrowButton}>
              <MaterialCommunityIcons
                name={selected ? 'check' : 'arrow-right'}
                size={18}
                color={MOODI_THEME.colors.gold}
              />
            </View>
          </View>

          <Text style={styles.categoryName}>{category.label}</Text>
          <Text style={styles.categoryExamples}>
            {category.tasks.join(' · ')}
          </Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export default function ChooseTaskScreen() {
  const params = useLocalSearchParams<{
    task?: string | string[];
    category?: string | string[];
    sessionId?: string | string[];
    taskId?: string | string[];
    beforePhotoUri?: string | string[];
  }>();
  const currentRole = useAppState((state) => state.currentRole);
  const selectedDate = useAppState((state) => state.selectedDate);
  const addTask = useAppState((state) => state.addTask);
  const setActiveBreakDownTask = useAppState(
    (state) => state.setActiveBreakDownTask
  );
  const initialTask =
    typeof params.task === 'string' ? params.task : '';
  const initialCategory = categories.find(
    (category) =>
      category.label ===
      (typeof params.category === 'string' ? params.category : '')
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    initialCategory?.id ?? null
  );
  const [selectedTask, setSelectedTask] = useState(() =>
    initialCategory?.tasks.includes(initialTask)
      ? initialTask
      : initialCategory?.id === 'custom'
        ? ''
        : initialCategory?.tasks[0] ?? ''
  );
  const [customTask, setCustomTask] = useState(() =>
    initialCategory?.id === 'custom' ? initialTask : ''
  );
  const [photoExpanded, setPhotoExpanded] = useState(false);
  const [headerNotice, setHeaderNotice] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const { width } = useWindowDimensions();
  const wideCards = width >= 860;
  const wideFeature = width >= 700;

  const moodiFloat = useRef(new Animated.Value(0)).current;
  const mochiFloat = useRef(new Animated.Value(0)).current;
  const cloudDrift = useRef(new Animated.Value(0)).current;
  const sparkleOne = useRef(new Animated.Value(0.5)).current;
  const sparkleTwo = useRef(new Animated.Value(0.75)).current;

  const selectedCategory = categories.find(
    (category) => category.id === selectedCategoryId
  );
  const isCustomTask = selectedCategory?.id === 'custom';
  const taskToStart = isCustomTask ? customTask.trim() : selectedTask;
  const canStartTask = Boolean(selectedCategory && taskToStart);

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
    if (reduceMotion) {
      moodiFloat.setValue(0);
      mochiFloat.setValue(0);
      cloudDrift.setValue(0);
      sparkleOne.setValue(0.65);
      sparkleTwo.setValue(0.65);
      return;
    }

    const floatMoodi = Animated.loop(
      Animated.sequence([
        Animated.timing(moodiFloat, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(moodiFloat, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ])
    );
    const floatMochi = Animated.loop(
      Animated.sequence([
        Animated.delay(650),
        Animated.timing(mochiFloat, {
          toValue: 1,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(mochiFloat, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ])
    );
    const moveCloud = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudDrift, {
          toValue: 1,
          duration: 9500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(cloudDrift, {
          toValue: 0,
          duration: 9500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ])
    );
    const twinkleOne = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleOne, {
          toValue: 0.95,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(sparkleOne, {
          toValue: 0.3,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ])
    );
    const twinkleTwo = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(sparkleTwo, {
          toValue: 0.35,
          duration: 2300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(sparkleTwo, {
          toValue: 0.95,
          duration: 2300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ])
    );

    const animations = [
      floatMoodi,
      floatMochi,
      moveCloud,
      twinkleOne,
      twinkleTwo,
    ];
    animations.forEach((animation) => animation.start());

    return () => {
      animations.forEach((animation) => animation.stop());
    };
  }, [
    cloudDrift,
    mochiFloat,
    moodiFloat,
    reduceMotion,
    sparkleOne,
    sparkleTwo,
  ]);

  const startTask = (task: string, category: string) => {
    const normalizedTitle = task.trim();
    const currentState = useAppState.getState();
    const existingTask = currentState.tasks.find(
      (candidate) =>
        candidate.title.trim().toLowerCase() === normalizedTitle.toLowerCase()
    );

    let linkedTaskId = existingTask?.id;

    if (!existingTask) {
      addTask({
        title: normalizedTitle,
        description: `Breakdown: ${category}`,
        assignedTo: useAppState.getState().connectedChildren[0]?.id ?? 'kid-1',
        createdBy: currentRole,
        targetDate: selectedDate,
        timingFeel: 'flexible',
        effort: 1,
        requiresReview: false,
      });

      linkedTaskId = useAppState
        .getState()
        .tasks.find(
          (candidate) =>
            candidate.title.trim().toLowerCase() ===
            normalizedTitle.toLowerCase()
        )?.id;
    }

    setActiveBreakDownTask(normalizedTitle);

    const previousTaskName =
      typeof params.task === 'string' ? params.task.trim().toLowerCase() : '';
    const previousTaskId =
      typeof params.taskId === 'string' ? params.taskId : '';
    const previousSessionId =
      typeof params.sessionId === 'string' ? params.sessionId : '';
    const reuseSession =
      previousSessionId &&
      ((previousTaskId && linkedTaskId === previousTaskId) ||
        previousTaskName === normalizedTitle.toLowerCase());

    router.push({
      pathname: '/procrastination/progress',
      params: {
        task: normalizedTitle,
        category,
        ...(linkedTaskId ? { taskId: linkedTaskId } : {}),
        sessionId: reuseSession
          ? previousSessionId
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        ...(reuseSession &&
        typeof params.beforePhotoUri === 'string' &&
        params.beforePhotoUri
          ? { beforePhotoUri: params.beforePhotoUri }
          : {}),
      },
    });
  };

  const chooseCategory = (category: Category) => {
    setSelectedCategoryId(category.id);
    setSelectedTask(category.id === 'custom' ? '' : category.tasks[0]);
  };

  const startSelectedTask = () => {
    if (!selectedCategory || !taskToStart) {
      return;
    }

    startTask(taskToStart, selectedCategory.label);
  };

  const moodiOffset = moodiFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const mochiOffset = mochiFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const cloudOffset = cloudDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-9, 9],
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
              onPress={() => {
                const task = typeof params.task === 'string' ? params.task : '';
                const category =
                  typeof params.category === 'string' ? params.category : '';
                const sessionId =
                  typeof params.sessionId === 'string' ? params.sessionId : '';
                const taskId =
                  typeof params.taskId === 'string' ? params.taskId : '';
                const beforePhotoUri =
                  typeof params.beforePhotoUri === 'string'
                    ? params.beforePhotoUri
                    : '';

                router.replace({
                  pathname: '/procrastination',
                  params: {
                    ...(task ? { task } : {}),
                    ...(category ? { category } : {}),
                    ...(sessionId ? { sessionId } : {}),
                    ...(taskId ? { taskId } : {}),
                    ...(beforePhotoUri ? { beforePhotoUri } : {}),
                  },
                });
              }}
              style={styles.backButton}
            >
              <Text style={styles.backText}>‹ Back</Text>
            </Pressable>

            <Text style={styles.logo}>♡ Moodi</Text>

            <View style={styles.topButtons}>
              <NotificationBell
                renderTrigger={({ onPress, unreadCount }) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      unreadCount > 0
                        ? `Notifications, ${unreadCount} unread`
                        : 'Notifications'
                    }
                    onPress={onPress}
                    style={[styles.circleButton, styles.notificationTrigger]}
                  >
                    <Text style={styles.circleIcon}>♧</Text>
                    {unreadCount > 0 ? (
                      <View style={styles.notificationBadge}>
                        <Text style={styles.notificationBadgeText}>
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                )}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() =>
                  setHeaderNotice({
                    title: 'Settings',
                    message: 'Settings will appear here.',
                  })
                }
                style={styles.circleButton}
              >
                <Text style={styles.circleIcon}>⚙</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.heroSection}>
            <Animated.Text
              style={[
                styles.cloud,
                styles.cloudOne,
                { transform: [{ translateX: cloudOffset }] },
              ]}
            >
              ☁
            </Animated.Text>
            <Animated.Text
              style={[
                styles.cloud,
                styles.cloudTwo,
                { transform: [{ translateX: cloudOffset }] },
              ]}
            >
              ☁
            </Animated.Text>
            <Animated.Text
              style={[styles.sparkle, styles.sparkleOne, { opacity: sparkleOne }]}
            >
              ✦
            </Animated.Text>
            <Animated.Text
              style={[styles.sparkle, styles.sparkleTwo, { opacity: sparkleTwo }]}
            >
              ✧
            </Animated.Text>

            <LinearGradient
              colors={['#F6E8FF', '#E9D1FB']}
              style={styles.titleBanner}
            >
              <Text style={styles.helperText}>A LITTLE SUPPORT FOR</Text>
              <Text style={styles.title}>Choose Your Task</Text>
            </LinearGradient>

            <View style={styles.heroScene}>
              <Animated.Image
                source={require('../../../assets/images/procrastination/choose-task.png')}
                style={[
                  styles.heroMoodi,
                  { transform: [{ translateY: moodiOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Moodi cheering you on"
              />
              <View style={styles.motivationalBubble}>
                <Text style={styles.motivationalText}>
                  Pick a task that matches what you want to get done today!
                </Text>
              </View>
              <Animated.Image
                source={require('../../../assets/images/procrastination/axolotl.png')}
                style={[
                  styles.heroMochi,
                  { transform: [{ translateY: mochiOffset }] },
                ]}
                resizeMode="contain"
                accessibilityLabel="Mochi the axolotl"
              />
            </View>
          </View>

          <View style={styles.featuredCard}>
            <View style={styles.featuredHeader}>
              <View style={styles.featuredBadge}>
                <MaterialCommunityIcons
                  name="star-four-points"
                  size={17}
                  color={MOODI_THEME.colors.gold}
                />
                <Text style={styles.featuredBadgeText}>FEATURED TASK</Text>
              </View>
              <Text style={styles.featuredTitle}>Clean My Desk</Text>
            </View>

            <View
              style={[
                styles.featuredBody,
                wideFeature && styles.featuredBodyWide,
              ]}
            >
              <View
                style={[
                  styles.objectives,
                  wideFeature && styles.objectivesWide,
                ]}
              >
                <Text style={styles.objectivesTitle}>A few simple objectives</Text>
                {[
                  'Clear the clutter',
                  'Put items in place',
                  'Create a clean space',
                ].map((objective) => (
                  <View key={objective} style={styles.objectiveRow}>
                    <View style={styles.objectiveCircle} />
                    <Text style={styles.objectiveText}>{objective}</Text>
                  </View>
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    startTask('Clean My Desk', 'Home / Cleaning')
                  }
                  style={({ pressed }) => [
                    styles.featuredStartButton,
                    pressed && styles.buttonPressed,
                  ]}
                >
                  <Text style={styles.featuredStartText}>Start This Task</Text>
                  <MaterialCommunityIcons
                    name="arrow-right"
                    size={20}
                    color={MOODI_THEME.colors.goldText}
                  />
                </Pressable>
              </View>

              <View
                style={[
                  styles.clutterFrame,
                  wideFeature && styles.clutterFrameWide,
                ]}
              >
                <Image
                  source={clutterPhoto}
                  style={styles.clutterImage}
                  resizeMode="cover"
                  accessibilityLabel="Photograph of a cluttered desk"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Expand current clutter photo"
                  onPress={() => setPhotoExpanded(true)}
                  style={styles.expandButton}
                >
                  <MaterialCommunityIcons
                    name="fullscreen"
                    size={22}
                    color="#FFFFFF"
                  />
                </Pressable>
                <View style={styles.imageCaption}>
                  <Text style={styles.imageCaptionText}>Current Clutter</Text>
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.sectionHeading}>Or Choose Another Task Area</Text>

          <View style={styles.categoryGrid}>
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                selected={category.id === selectedCategoryId}
                wideLayout={wideCards}
                reduceMotion={reduceMotion}
                onPress={() => chooseCategory(category)}
              />
            ))}
          </View>

          {selectedCategory && (
            <View style={styles.optionsCard}>
              <Text style={styles.optionsTitle}>
                Choose a task in {selectedCategory.label}
              </Text>

              {isCustomTask ? (
                <TextInput
                  accessibilityLabel="Your custom task"
                  value={customTask}
                  onChangeText={setCustomTask}
                  placeholder="What would you like to work on?"
                  placeholderTextColor="#B9A5CC"
                  maxLength={70}
                  returnKeyType="done"
                  style={styles.customInput}
                />
              ) : (
                <View style={styles.taskOptions}>
                  {selectedCategory.tasks.map((task) => {
                    const selected = task === selectedTask;
                    return (
                      <Pressable
                        key={task}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => setSelectedTask(task)}
                        style={[
                          styles.taskOption,
                          selected && styles.taskOptionSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.taskOptionText,
                            selected && styles.taskOptionTextSelected,
                          ]}
                        >
                          {task}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canStartTask }}
                disabled={!canStartTask}
                onPress={startSelectedTask}
                style={({ pressed }) => [
                  styles.startSelectedButton,
                  !canStartTask && styles.startSelectedDisabled,
                  pressed && canStartTask && styles.buttonPressed,
                ]}
              >
                <Text style={styles.startSelectedText}>Start Selected Task</Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={20}
                  color={canStartTask ? MOODI_THEME.colors.goldText : '#C8BBCF'}
                />
              </Pressable>
            </View>
          )}

          <View style={styles.encouragementCard}>
            <MaterialCommunityIcons
              name="heart"
              size={22}
              color="#FF9DCE"
            />
            <Text style={styles.encouragementText}>
              {selectedCategory
                ? taskToStart
                  ? `Great pick! ${taskToStart} can start with one small step.`
                  : 'Add your own task and we’ll find a gentle first step.'
                : 'Choose the area that feels right for today. Any small start counts.'}
            </Text>
          </View>

        </View>
      </ScrollView>

      <BottomNav activeTab="choose-task" />

      {headerNotice && (
        <View style={styles.noticeOverlay}>
          <View style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>{headerNotice.title}</Text>
            <Text style={styles.noticeMessage}>{headerNotice.message}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss notice"
              onPress={() => setHeaderNotice(null)}
              style={styles.noticeButton}
            >
              <Text style={styles.noticeButtonText}>Got it</Text>
            </Pressable>
          </View>
        </View>
      )}

      {photoExpanded && (
        <View style={styles.fullscreenPhoto}>
          <Image
            source={clutterPhoto}
            style={styles.fullscreenImage}
            resizeMode="contain"
            accessibilityLabel="Expanded photograph of a cluttered desk"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close expanded photo"
            onPress={() => setPhotoExpanded(false)}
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
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 26,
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
    minWidth: 64,
    minHeight: 36,
    justifyContent: 'center',
  },
  backText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  logo: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 23,
    fontWeight: '900',
  },
  topButtons: {
    flexDirection: 'row',
    gap: 7,
  },
  circleButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    backgroundColor: '#61178C',
    borderWidth: 1,
    borderColor: '#D5A6F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationTrigger: { position: 'relative' },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderWidth: 1,
    borderColor: '#61178C',
  },
  notificationBadgeText: {
    color: '#35145E',
    fontSize: 9,
    fontWeight: '800',
  },
  circleIcon: {
    color: '#FFF2FF',
    fontSize: 17,
  },
  heroSection: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: '#2B1650',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.58)',
    padding: 16,
    marginBottom: 22,
    shadowColor: '#c69aff',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  cloud: {
    position: 'absolute',
    color: 'rgba(237, 222, 255, 0.13)',
    fontSize: 62,
    zIndex: 0,
  },
  cloudOne: {
    left: 18,
    top: 24,
  },
  cloudTwo: {
    right: 12,
    bottom: 4,
    fontSize: 52,
  },
  sparkle: {
    position: 'absolute',
    color: '#F6D778',
    zIndex: 2,
  },
  sparkleOne: {
    left: '29%',
    top: 79,
    fontSize: 19,
  },
  sparkleTwo: {
    right: '27%',
    top: 43,
    fontSize: 16,
  },
  titleBanner: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 23,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.82)',
    shadowColor: '#e8b7ff',
    shadowOpacity: 0.35,
    shadowRadius: 13,
    shadowOffset: { width: 0, height: 2 },
    elevation: 5,
    zIndex: 1,
  },
  helperText: {
    color: '#82549D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    color: '#401052',
    fontSize: 29,
    lineHeight: 35,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroScene: {
    minHeight: 154,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    zIndex: 1,
  },
  heroMoodi: {
    width: '27%',
    height: 150,
  },
  motivationalBubble: {
    flex: 1,
    minHeight: 100,
    maxWidth: 420,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 5,
    paddingHorizontal: 17,
    paddingVertical: 15,
    backgroundColor: '#F7EFFF',
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#D7B5F1',
    shadowColor: '#e7b6ff',
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
  },
  motivationalText: {
    color: '#511B72',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  heroMochi: {
    width: '21%',
    height: 100,
  },
  featuredCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 28,
    padding: 17,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    shadowColor: '#bd8bff',
    shadowOpacity: 0.19,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  featuredHeader: {
    marginBottom: 14,
  },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 211, 61, 0.14)',
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 9,
    marginBottom: 6,
  },
  featuredBadgeText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.4,
    marginLeft: 5,
  },
  featuredTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  featuredBody: {
    flexDirection: 'column',
  },
  featuredBodyWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  objectives: {
    width: '100%',
    marginBottom: 14,
  },
  objectivesWide: {
    width: '38%',
    justifyContent: 'center',
    marginBottom: 0,
    marginRight: 16,
  },
  objectivesTitle: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  objectiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 11,
  },
  objectiveCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E4CCFF',
    marginRight: 10,
  },
  objectiveText: {
    color: '#F8F3FF',
    fontSize: 15,
    fontWeight: '600',
  },
  featuredStartButton: {
    minHeight: 48,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFF1A2',
    paddingHorizontal: 15,
    marginTop: 2,
  },
  featuredStartText: {
    color: MOODI_THEME.colors.goldText,
    fontSize: 15,
    fontWeight: '900',
    marginRight: 7,
  },
  buttonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  clutterFrame: {
    width: '100%',
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#24133C',
    borderWidth: 1.5,
    borderColor: 'rgba(216, 185, 255, 0.65)',
  },
  clutterFrameWide: {
    flex: 1,
    height: 260,
  },
  clutterImage: {
    width: '100%',
    height: '100%',
  },
  expandButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 39,
    height: 39,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(31, 12, 49, 0.82)',
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.gold,
  },
  imageCaption: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(35, 14, 58, 0.86)',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  imageCaptionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sectionHeading: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 23,
    lineHeight: 29,
    fontWeight: '900',
    marginBottom: 13,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCardWrap: {
    minHeight: 146,
    marginBottom: 13,
    borderRadius: 21,
    shadowColor: '#c69aff',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  categoryCardGlow: {
    shadowColor: '#FFD33D',
    shadowOpacity: 0.43,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 2 },
    elevation: 7,
  },
  categoryCard: {
    flex: 1,
    minHeight: 146,
    borderRadius: 21,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 167, 255, 0.56)',
    overflow: 'hidden',
  },
  categoryCardSelected: {
    borderColor: MOODI_THEME.colors.gold,
    borderWidth: 2,
  },
  categoryGradient: {
    flex: 1,
    minHeight: 142,
    padding: 12,
    borderRadius: 20,
  },
  categoryCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  categoryIconWell: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  arrowButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.gold,
    backgroundColor: 'rgba(255, 211, 61, 0.1)',
  },
  categoryName: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '900',
    paddingRight: 1,
  },
  categoryExamples: {
    color: '#D9C8EE',
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '600',
    marginTop: 5,
  },
  optionsCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 24,
    padding: 16,
    marginTop: 2,
    marginBottom: 15,
    borderWidth: 1.5,
    borderColor: 'rgba(201, 167, 255, 0.55)',
    shadowColor: '#c69aff',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  optionsTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 12,
  },
  taskOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 11,
  },
  taskOption: {
    minHeight: 41,
    justifyContent: 'center',
    backgroundColor: 'rgba(226, 217, 243, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.55)',
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  taskOptionSelected: {
    backgroundColor: '#EAD6FA',
    borderColor: MOODI_THEME.colors.gold,
  },
  taskOptionText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  taskOptionTextSelected: {
    color: '#451052',
  },
  customInput: {
    minHeight: 48,
    backgroundColor: '#F5E9FA',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#D7B5F1',
    paddingVertical: 11,
    paddingHorizontal: 13,
    color: '#3C124E',
    fontSize: 15,
    marginBottom: 11,
  },
  startSelectedButton: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFF1A2',
  },
  startSelectedDisabled: {
    backgroundColor: '#66556D',
    borderColor: '#85758B',
  },
  startSelectedText: {
    color: MOODI_THEME.colors.goldText,
    fontSize: 15,
    fontWeight: '900',
    marginRight: 8,
  },
  encouragementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(247, 234, 255, 0.11)',
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.3)',
    padding: 13,
    marginBottom: 13,
  },
  encouragementText: {
    flex: 1,
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 9,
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
  noticeOverlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 15,
    backgroundColor: 'rgba(12, 5, 24, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  noticeCard: {
    width: '100%',
    maxWidth: 360,
    padding: 20,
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
  noticeTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  noticeMessage: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 15,
    marginTop: 8,
  },
  noticeButton: {
    marginTop: 16,
    paddingVertical: 11,
    borderRadius: 15,
    alignItems: 'center',
    backgroundColor: '#A44DD0',
  },
  noticeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
