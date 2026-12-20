// Main Calendar & Task Dashboard screen connecting Daily/Weekly views to Mochi's live state
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  type ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppState } from '../../moodiBrain/useAppState';
// Session check helper for forced-browsing guards
import { supabase } from '../../lib/supabase';
// Resolves bucket paths into viewable URLs for cross-profile photo review
import { getMoodiPhotoUrl } from '../../lib/storage';
// Deijon's Pet Oasis HUD sprites for meals and snacks
const FOOD_ITEM_IMG = require('../../../assets/images/pet-oasis/hud/food-item.png');
const SNACK_ITEM_IMG = require('../../../assets/images/pet-oasis/hud/snack-item.png');
// Pure mood calculator so the calendar header shows Mochi's real mood
import { getMochiMood, type MochiMood } from '../../game/mochiBrain/mood';
import { calculateTimingFeel, Task, TimingFeel } from '../../dataPoints/moodiData';
import BottomNav from '../../components/BottomNav';
import MoodiCard from '../../components/ui/MoodiCard';
import { MOODI_THEME } from '../../theme/moodiTheme';
import NotificationBell from '../../components/notifications/NotificationBell';
import {
  acknowledgeProgressPhoto,
  listFamilyLinks,
  listSharedProgressPhotos,
  subscribeToNotifications,
  type SharedProgressPhoto,
} from '../../lib/notifications';

// Maps Mochi's mood state to a real image asset
const MOCHI_MOOD_IMAGES: Record<MochiMood, ImageSourcePropType> = {
  happy: require('../../../assets/images/pet-oasis/mochi/mochi-happy-1.png'),
  idle: require('../../../assets/images/pet-oasis/mochi/mochi-idle-1.png'),
  sad: require('../../../assets/images/pet-oasis/mochi/mochi-sad-1.png'),
  sleeping: require('../../../assets/images/pet-oasis/mochi/mochi-sleeping-1.png'),
  sick: require('../../../assets/images/pet-oasis/mochi/mochi-sad-1.png'),
};

// Color badges for each stress-reduced timing feel option
const FEEL_COLORS: Record<TimingFeel, { bg: string; text: string }> = {
  flexible: { bg: 'rgba(52, 211, 153, 0.2)', text: '#6ee7b7' },
  'on-time': { bg: 'rgba(96, 165, 250, 0.2)', text: '#93c5fd' },
  'getting-tight!': { bg: 'rgba(251, 191, 36, 0.22)', text: '#fcd34d' },
  'oops!': { bg: 'rgba(248, 113, 113, 0.22)', text: '#fca5a5' },
};

// Shifts an ISO date string (YYYY-MM-DD) forward or backward by N days
function shiftISODate(anchorISO: string, deltaDays: number): string {
  const [y, m, d] = anchorISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

// Builds the 7-day Sunday-to-Saturday strip around whichever date is selected
function getWeekDates(anchorISO: string): {
  iso: string;
  dayShort: string;
  dayNum: string;
  fullLabel: string;
}[] {
  const [y, m, d] = anchorISO.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const dayOfWeek = base.getDay(); // 0 = Sun
  const sunday = new Date(base);
  sunday.setDate(base.getDate() - dayOfWeek);

  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return Array.from({ length: 7 }, (_, idx) => {
    const dt = new Date(sunday);
    dt.setDate(sunday.getDate() + idx);
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;
    return {
      iso,
      dayShort: labels[idx],
      dayNum: String(dt.getDate()),
      fullLabel: `${labels[idx]}, ${months[dt.getMonth()]} ${dt.getDate()}`,
    };
  });
}

export default function CalendarTaskMainScreen() {
  // Pull live state and actions from our Zustand store
  const {
    accountRole,
    connectedChildren,
    currentRole,
    tasks,
    selectedDate,
    setSelectedDate,
    petSync,
    petStats,
    completeTask,
    undoCompleteTask,
    approveTask,
    feedPet,
    photoReview,
    approvePhotoReview,
    denyPhotoReview,
    setActiveBreakDownTask,
    breakDownSteps,
    progressPhotos,
  } = useAppState();
  const hasConnectedChildren = connectedChildren.length > 0;

  // Toggles between focused Daily task list and full 7-day Weekly task list (no monthly view)
  const [calendarMode, setCalendarMode] = useState<'daily' | 'weekly'>('daily');
  const [scheduleFilter, setParentFilter] = useState<'adult' | 'kids' | 'all'>('adult');
  const [showPhotoPreview, setShowPhotoPreview] = useState(true);
  // Resolved URLs for cross-profile photo previews (handles private signed URLs)
  const [resolvedBeforeUri, setResolvedBeforeUri] = useState<string | null>(null);
  const [resolvedAfterUri, setResolvedAfterUri] = useState<string | null>(null);
  const [sharedProgressPhotos, setSharedProgressPhotos] = useState<
    Array<SharedProgressPhoto & { signedUrl: string | null }>
  >([]);
  const [sharedPhotosLoading, setSharedPhotosLoading] = useState(false);
  const [sharedPhotosError, setSharedPhotosError] = useState('');
  const [hasPhotoSharingLink, setHasPhotoSharingLink] = useState(false);
  const [expandedSharedPhoto, setExpandedSharedPhoto] = useState<string | null>(null);

  // Resolve bucket paths whenever the photo preview card is open
  React.useEffect(() => {
    let active = true;
    if (!showPhotoPreview || !photoReview) {
      setResolvedBeforeUri(null);
      setResolvedAfterUri(null);
      return;
    }

    if (photoReview.beforeUri) {
      getMoodiPhotoUrl(photoReview.beforeUri).then(({ url }) => {
        if (active) setResolvedBeforeUri(url ?? photoReview.beforeUri ?? null);
      });
    } else {
      setResolvedBeforeUri(null);
    }

    const afterSource = photoReview.afterUri || photoReview.photoUri;
    if (afterSource) {
      getMoodiPhotoUrl(afterSource).then(({ url }) => {
        if (active) setResolvedAfterUri(url ?? afterSource);
      });
    } else {
      setResolvedAfterUri(null);
    }

    return () => {
      active = false;
    };
  }, [showPhotoPreview, photoReview]);

  // Derive Mochi's mood from live stats so the card stays in sync
  const mochiMood = useMemo(() => getMochiMood(petStats), [petStats]);
  React.useEffect(() => {
    let active = true;
    let loadSequence = 0;
    let unsubscribe = () => {};
    let notificationUserId: string | null = null;
    if (currentRole !== 'adult') {
      setSharedProgressPhotos([]);
      setSharedPhotosError('');
      setHasPhotoSharingLink(false);
      setSharedPhotosLoading(false);
      return () => {
        active = false;
      };
    }

    const loadSharedPhotos = async () => {
      const requestId = ++loadSequence;
      setSharedPhotosLoading(true);
      setSharedPhotosError('');
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError || !authData.user) {
          throw new Error(authError?.message ?? 'Sign in to view shared progress.');
        }
        const [photos, familyLinks] = await Promise.all([
          listSharedProgressPhotos(),
          listFamilyLinks(),
        ]);
        const resolved = await Promise.all(
          photos.map(async (photo) => {
            const { url, error } = await getMoodiPhotoUrl(photo.storage_path);
            if (error) {
              console.warn('[MoodiSharing] shared photo URL resolution failed', {
                errorType: 'SignedUrlError',
              });
            }
            return { ...photo, signedUrl: url };
          })
        );
        const { data: currentAuthData } = await supabase.auth.getUser();
        if (
          !active ||
          requestId !== loadSequence ||
          currentAuthData.user?.id !== authData.user.id
        ) {
          return;
        }
        setHasPhotoSharingLink(
          familyLinks.some(
            (link) => link.parent_id === authData.user.id && link.share_progress
          )
        );
        if (active) setSharedProgressPhotos(resolved);
        if (notificationUserId !== authData.user.id) {
          unsubscribe();
          notificationUserId = authData.user.id;
          unsubscribe = subscribeToNotifications(authData.user.id, () => {
            void loadSharedPhotos();
          });
        }
      } catch (error) {
        if (active && requestId === loadSequence) {
          setSharedPhotosError(
            error instanceof Error
              ? error.message
              : 'Shared progress could not be loaded.'
          );
        }
      } finally {
        if (active && requestId === loadSequence) setSharedPhotosLoading(false);
      }
    };

    const {
      data: { subscription: authSubscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      loadSequence += 1;
      setSharedProgressPhotos([]);
      setSharedPhotosError('');
      setHasPhotoSharingLink(false);
      setSharedPhotosLoading(false);
      unsubscribe();
      notificationUserId = null;
      if (session?.user) setTimeout(() => void loadSharedPhotos(), 0);
    });
    void loadSharedPhotos();
    return () => {
      active = false;
      unsubscribe();
      authSubscription.unsubscribe();
    };
  }, [currentRole]);

  const acknowledgeSharedPhoto = async (photoId: string) => {
    try {
      await acknowledgeProgressPhoto(photoId);
      setSharedProgressPhotos((current) =>
        current.map((photo) =>
          photo.id === photoId
            ? { ...photo, acknowledged_by_me: true }
            : photo
        )
      );
    } catch (error) {
      setSharedPhotosError(
        error instanceof Error
          ? error.message
          : 'The acknowledgment could not be sent.'
      );
    }
  };
  // Guard against forced browsing when a session is explicitly signed out
  React.useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (!data.session && !accountRole) {
        router.replace('/MoodiLogin' as any);
      }
    });
    return () => {
      active = false;
    };
  }, [accountRole]);
  const weekDays = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  // Quick lookup from ISO date -> short day label (e.g., "Fri 27") for Weekly view badges
  const weekDayMap = useMemo(() => {
    const map: Record<string, string> = {};
    weekDays.forEach((d) => {
      map[d.iso] = `${d.dayShort} ${d.dayNum}`;
    });
    return map;
  }, [weekDays]);

  const selectedDayInfo = useMemo(
    () => weekDays.find((d) => d.iso === selectedDate),
    [weekDays, selectedDate]
  );
  const roleScopedTasks = useMemo(() => {
    if (currentRole === 'child') {
      return tasks.filter((t) => t.assignedTo !== 'adult-1');
    }
    if (scheduleFilter === 'adult') {
      return tasks.filter((t) => t.assignedTo === 'adult-1');
    }
    if (scheduleFilter === 'kids') {
      return tasks.filter((t) => t.assignedTo !== 'adult-1');
    }
    return tasks;
  }, [tasks, currentRole, scheduleFilter]);

  // Daily mode shows only tasks for the tapped day pill; Weekly mode shows all tasks across the 7-day strip
  const visibleTasks = useMemo(() => {
    if (calendarMode === 'daily') {
      return roleScopedTasks.filter((t) => t.targetDate === selectedDate);
    }
    const weekISOSet = new Set(weekDays.map((d) => d.iso));
    return roleScopedTasks.filter((t) => weekISOSet.has(t.targetDate) && t.targetDate >= selectedDate)
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [roleScopedTasks, selectedDate, calendarMode, weekDays]);

  // Renders an individual task card with treat reward, timing badge, and role-aware actions
  const renderTaskCard = (task: Task) => {
    const isCompleted = task.progress === 'completed';
    const isPending = task.progress === 'pending-review';
    const liveFeel: TimingFeel = isCompleted
      ? 'flexible'
      : calculateTimingFeel(
          task.targetDate,
          task.targetTime,
          task.effort,
          task.estimatedMinutes
        );
    const feelStyle = FEEL_COLORS[liveFeel];

    return (
      <MoodiCard
        key={task.id}
        style={[styles.taskCard, isCompleted && styles.taskCardCompleted]}
      >
        {/* Title, optional description/notes, and treat payout pill */}
        <View style={styles.taskTopRow}>
          <View style={styles.taskTitleWrap}>
            <Text style={[styles.taskTitle, isCompleted && styles.taskTitleDone]}>
              {task.title}
            </Text>
            {task.description ? (
              <Text style={styles.taskDesc}>{task.description}</Text>
            ) : null}
          </View>

          <View style={styles.rewardPill}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={styles.rewardText}>+{task.treatReward}</Text>
              <Image source={SNACK_ITEM_IMG} style={{ width: 16, height: 16 }} resizeMode="contain" />
            </View>
          </View>
        </View>

        {/* Day badge (in Weekly view), timing feel badge, effort score, and Adult Review tag */}
        <View style={styles.metaRow}>
          {calendarMode === 'weekly' && weekDayMap[task.targetDate] ? (
            <View style={styles.dayTag}>
              <Text style={styles.dayTagText}>{weekDayMap[task.targetDate]}</Text>
            </View>
          ) : null}

          <View style={[styles.feelBadge, { backgroundColor: feelStyle.bg }]}>
            <Text style={[styles.feelText, { color: feelStyle.text }]}>
              {liveFeel}
            </Text>
          </View>

          <Text style={styles.metaText}>
            Effort {task.effort}/4
            {task.estimatedMinutes ? ` • ~${task.estimatedMinutes}m` : ''}
            {task.targetTime ? ` • ${task.targetTime}` : ''}
          </Text>

          {task.requiresReview && !isCompleted ? (
            <Text style={styles.reviewTag}>Adult Review</Text>
          ) : null}
        </View>

        {/* Role-based completion or adult approval button */}
        <View style={styles.actionRow}>
          <Pressable
            style={styles.breakDownBtn}
            onPress={() =>
              router.push({
                pathname: '/tasks/add-task',
                params: { editTaskId: task.id },
              })
            }
          >
            <Text style={styles.breakDownBtnText}>Edit</Text>
          </Pressable>
          {isCompleted ? (
            <>
                <View style={styles.doneBadge}>
                  <Text style={styles.doneBadgeText}>Completed</Text>
                </View>
                <Pressable
                  style={styles.breakDownBtn}
                  onPress={() => undoCompleteTask(task.id)}
                >
                  <Text style={styles.breakDownBtnText}>Undo</Text>
                </Pressable>
              </>
          ) : isPending ? (
            currentRole === 'adult' ? (
              <Pressable
                style={styles.approveBtn}
                onPress={() => approveTask(task.id)}
              >
                <Text style={styles.approveBtnText}>Approve & Give Treats</Text>
              </Pressable>
            ) : (
              <>
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingBadgeText}>Waiting on Adult Review</Text>
                  </View>
                  <Pressable
                    style={styles.breakDownBtn}
                    onPress={() => undoCompleteTask(task.id)}
                  >
                    <Text style={styles.breakDownBtnText}>Undo</Text>
                  </Pressable>
                </>
            )
          ) : (
            <>
              {/* Lets the user break down a task they're stuck on */}
              <Pressable
                style={styles.breakDownBtn}
                onPress={() => {
                  setActiveBreakDownTask(task.title);
                  router.push({
                    pathname: '/procrastination/progress',
                    params: { task: task.title },
                  });
                }}
              >
                <Text style={styles.breakDownBtnText}>Break It Down</Text>
              </Pressable>

              <Pressable
                style={styles.breakDownBtn}
                onPress={() => {
                  setActiveBreakDownTask(task.title);
                  router.push('/procrastination');
                }}
              >
                <Text style={styles.breakDownBtnText}>Proof Photo</Text>
              </Pressable>

              <Pressable
                style={styles.completeBtn}
                onPress={() => completeTask(task.id)}
              >
                <Text style={styles.completeBtnText}>
                  {currentRole === 'child' ? 'Complete Mission' : 'Mark Complete'}
                </Text>
              </Pressable>
            </>
          )}
        </View>
      </MoodiCard>
    );
  };

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Top App Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.appTitle}>Moodi</Text>
              <Text style={styles.subtitle}>
                {currentRole === 'child' ? 'Explorer Mission Board' : 'Adult Planner & Review'}
              </Text>
            </View>
            <NotificationBell />
          </View>

          {/* Mochi Pet Status Card & Quick Treat Feeding Action */}
          <MoodiCard variant="hero" style={styles.mochiCard}>
            <Pressable
              style={styles.mochiLeft}
              onPress={() => router.push('/(tabs)/PetOasis')}
            >
              {/* Mochi mood avatar based on current stats */}
              <Image
                source={MOCHI_MOOD_IMAGES[mochiMood]}
                style={styles.mochiAvatar}
                resizeMode="contain"
              />
              <View style={styles.mochiMeta}>
                <Text style={styles.mochiName}>
                  Mochi • {petSync.streakDays}d Streak  •
                </Text>
                <Text style={styles.mochiStatsText}>
                  Happy {petStats.happiness}% • Health {petStats.health}% • Energy {petStats.energy}%
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={[
                styles.feedBtn,
                (petSync.treatsBalance < 1 || petStats.health >= 90) && styles.feedBtnDisabled,
              ]}
              onPress={() => feedPet(1, 'PET_FED_FOOD')}
              disabled={petSync.treatsBalance < 1 || petStats.health >= 90}
            >
              <View style={styles.feedBtnContent}>
                <Text style={styles.feedBtnText}>Feed ({petSync.treatsBalance})</Text>
                <View style={styles.feedIconBadge}>
                  <Image source={FOOD_ITEM_IMG} style={styles.feedIconImg} resizeMode="contain" />
                </View>
              </View>
            </Pressable>
          </MoodiCard>
          {/* Adult Notification: Child Progress Photo Review */}
          {currentRole === 'adult' && hasConnectedChildren && photoReview && photoReview.status === 'pending' ? (
            <MoodiCard variant="hero" style={styles.reviewAlertCard}>
              <View style={styles.reviewAlertHeader}>
                <View style={styles.taskTitleWrap}>
                  <Text style={styles.reviewAlertBadge}>NEW PHOTO PROOF</Text>
                  <Text style={styles.reviewAlertTitle}>
                    {photoReview.taskTitle}
                  </Text>
                  <Text style={styles.reviewAlertSub}>
                    Submitted {photoReview.slot} photo at {photoReview.submittedAt}
                  </Text>
                </View>

                <Pressable
                  style={styles.viewPhotoBtn}
                  onPress={() => setShowPhotoPreview((prev) => !prev)}
                >
                  <Text style={styles.viewPhotoBtnText}>
                    {showPhotoPreview ? 'Hide Photo' : 'View Photo'}
                  </Text>
                </Pressable>
              </View>

              {showPhotoPreview ? (
                <View style={styles.photoPreviewRow}>
                  {photoReview.beforeUri ? (
                    <View style={styles.photoPreviewCol}>
                      <Text style={styles.photoPreviewLabel}>Before</Text>
                      <Image
                        source={{ uri: resolvedBeforeUri || photoReview.beforeUri }}
                        style={styles.photoPreviewImg}
                        resizeMode="cover"
                      />
                    </View>
                  ) : null}

                  <View style={styles.photoPreviewCol}>
                    <Text style={styles.photoPreviewLabel}>
                      {photoReview.slot === 'after' ? 'After' : 'Submitted'}
                    </Text>
                    <Image
                      source={{ uri: resolvedAfterUri || photoReview.afterUri || photoReview.photoUri }}
                      style={styles.photoPreviewImg}
                      resizeMode="cover"
                    />
                  </View>
                </View>
              ) : null}

              <View style={styles.reviewActionsRow}>
                <Pressable
                  style={styles.denyBtn}
                  onPress={denyPhotoReview}
                >
                  <Text style={styles.denyBtnText}>Deny (-1 Treat & Send Back)</Text>
                </Pressable>

                <Pressable
                  style={styles.approveBtn}
                  onPress={approvePhotoReview}
                >
                  <Text style={styles.approveBtnText}>Approve & Give Treats</Text>
                </Pressable>
              </View>
            </MoodiCard>
          ) : null}

          {currentRole === 'adult' &&
          (hasConnectedChildren || hasPhotoSharingLink) ? (
            <MoodiCard variant="hero" style={styles.reviewAlertCard}>
              <Text style={styles.reviewAlertBadge}>SHARED CLEANING PROGRESS</Text>
              <Text style={styles.reviewAlertSub}>
                Only photos shared by a linked account appear here.
              </Text>
              {sharedPhotosLoading ? (
                <ActivityIndicator
                  color={MOODI_THEME.colors.gold}
                  style={styles.sharedPhotosLoader}
                />
              ) : null}
              {sharedPhotosError ? (
                <Text accessibilityRole="alert" style={styles.sharedPhotosError}>
                  {sharedPhotosError}
                </Text>
              ) : null}
              {!sharedPhotosLoading &&
              !sharedPhotosError &&
              sharedProgressPhotos.length === 0 ? (
                <Text style={styles.deniedAlertSub}>
                  No shared progress photos yet.
                </Text>
              ) : null}
              {sharedProgressPhotos.map((photo) => (
                <View key={photo.id} style={styles.sharedPhotoCard}>
                  {photo.signedUrl ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Enlarge ${photo.milestone}% ${photo.task_title} photo`}
                      onPress={() => setExpandedSharedPhoto(photo.signedUrl)}
                    >
                      <Image
                        source={{ uri: photo.signedUrl }}
                        style={styles.sharedPhotoImage}
                        resizeMode="cover"
                      />
                    </Pressable>
                  ) : (
                    <View style={styles.sharedPhotoUnavailable}>
                      <Text style={styles.photoPreviewLabel}>
                        Photo unavailable
                      </Text>
                    </View>
                  )}
                  <Text style={styles.reviewAlertTitle}>
                    {photo.task_title} · {photo.milestone}%
                  </Text>
                  <Text style={styles.reviewAlertSub}>
                    {new Date(photo.created_at).toLocaleString()}
                  </Text>
                  {photo.acknowledged_by_me ? (
                    <Text style={styles.acknowledgedText}>I See You sent</Text>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => void acknowledgeSharedPhoto(photo.id)}
                      style={styles.acknowledgeButton}
                    >
                      <Text style={styles.acknowledgeButtonText}>I See You</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </MoodiCard>
          ) : null}

          {/* Child Notification: Photo Denied - Sent Back to Work */}
          {currentRole === 'child' && photoReview && photoReview.status === 'denied' ? (
            <MoodiCard variant="soft" style={styles.deniedAlertCard}>
              <View style={styles.taskTitleWrap}>
                <Text style={styles.deniedAlertTitle}>
                  Sent Back: {photoReview.taskTitle}
                </Text>
                <Text style={styles.deniedAlertSub}>
                  Adult asked you to keep working on this (-1 treat). Retake your photo when ready!
                </Text>
              </View>
              <Pressable
                style={styles.redoBtn}
                onPress={() => {
                  setActiveBreakDownTask(photoReview.taskTitle);
                  router.push('/procrastination');
                }}
              >
                <Text style={styles.redoBtnText}>Redo</Text>
              </Pressable>
            </MoodiCard>
          ) : null}

          {/* Schedule Header & Daily / Weekly Mode Toggle (No Monthly View) */}
          <View style={styles.sectionHeader}>
            <View style={styles.weekArrowsRow}>
              <Pressable
                onPress={() => setSelectedDate(shiftISODate(selectedDate, -7))}
                style={styles.weekArrowBtn}
              >
                <Text style={styles.weekArrowText}>‹</Text>
              </Pressable>
              <Text style={styles.sectionTitle}>
                {calendarMode === 'daily'
                  ? selectedDayInfo?.fullLabel || selectedDate
                  : `Week of ${weekDays[0]?.fullLabel}`}
              </Text>
              <Pressable
                onPress={() => setSelectedDate(shiftISODate(selectedDate, 7))}
                style={styles.weekArrowBtn}
              >
                <Text style={styles.weekArrowText}>‹</Text>
              </Pressable>
            </View>

            <View style={styles.modeToggle}>
              <Pressable
                onPress={() => setCalendarMode('daily')}
                style={[styles.modeBtn, calendarMode === 'daily' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>Daily</Text>
              </Pressable>
              <Pressable
                onPress={() => setCalendarMode('weekly')}
                style={[styles.modeBtn, calendarMode === 'weekly' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>Weekly</Text>
              </Pressable>
            </View>
          </View>

          {/* Always-Visible 7-Day Pill Strip (Tapping any pill selects that day) */}
          <MoodiCard variant="soft" style={styles.weekStrip}>
            {weekDays.map((item) => {
              const isSelected = item.iso === selectedDate;
              const hasTasks = roleScopedTasks.some((t) => t.targetDate === item.iso);
              return (
                <Pressable
                  key={item.iso}
                  onPress={() => setSelectedDate(item.iso)}
                  style={[styles.dayPill, isSelected && styles.dayPillActive]}
                >
                  <Text style={[styles.dayShort, isSelected && styles.dayTextActive]}>
                    {item.dayShort}
                  </Text>
                  <Text style={[styles.dayNum, isSelected && styles.dayTextActive]}>
                    {item.dayNum}
                  </Text>
                  <View
                    style={[
                      styles.taskDot,
                      { opacity: hasTasks ? 1 : 0 },
                      isSelected && { backgroundColor: '#ffffff' },
                    ]}
                  />
                </Pressable>
              );
            })}
          </MoodiCard>
          {/* Adult Calendar Filter: My Adult Schedule vs Kids Missions vs All */}
          {currentRole === 'adult' && hasConnectedChildren ? (
            <View style={styles.modeToggle}>
              <Pressable
                onPress={() => setParentFilter('adult')}
                style={[styles.modeBtn, scheduleFilter === 'adult' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>My Schedule</Text>
              </Pressable>
              <Pressable
                onPress={() => setParentFilter('kids')}
                style={[styles.modeBtn, scheduleFilter === 'kids' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>Kids Missions</Text>
              </Pressable>
              <Pressable
                onPress={() => setParentFilter('all')}
                style={[styles.modeBtn, scheduleFilter === 'all' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>All</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Task List Header & Add Task Navigation Button */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {calendarMode === 'daily'
                ? currentRole === 'child'
                  ? `Today's Missions (${visibleTasks.length})`
                  : scheduleFilter === 'adult' ? `My Tasks (${visibleTasks.length})` : scheduleFilter === 'kids' ? `Kids Tasks (${visibleTasks.length})` : `Family Tasks (${visibleTasks.length})`
                : currentRole === 'child'
                ? `This Week's Missions (${visibleTasks.length})`
                : scheduleFilter === 'adult' ? `My Week (${visibleTasks.length})` : scheduleFilter === 'kids' ? `Kids Week (${visibleTasks.length})` : `Family Week (${visibleTasks.length})`}
            </Text>

            <Pressable
              style={styles.addBtn}
              onPress={() => router.push('/tasks/add-task')}
            >
              <Text style={styles.addBtnText}>
                {currentRole === 'child' ? '+ New Mission' : '+ New Task'}
              </Text>
            </Pressable>
          </View>

          {/* Task Cards or Empty Date/Week Placeholder */}
          {visibleTasks.length === 0 ? (
            <MoodiCard variant="soft" style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {calendarMode === 'daily'
                  ? 'No tasks scheduled for this day'
                  : 'No tasks scheduled for this week'}
              </Text>
              <Text style={styles.emptySub}>
                Tap "{currentRole === 'child' ? '+ New Mission' : '+ New Task'}" to add one!
              </Text>
            </MoodiCard>
          ) : (
            visibleTasks.map(renderTaskCard)
          )}
        </ScrollView>

        <Modal
          visible={Boolean(expandedSharedPhoto)}
          transparent
          animationType="fade"
          onRequestClose={() => setExpandedSharedPhoto(null)}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close enlarged shared photo"
            onPress={() => setExpandedSharedPhoto(null)}
            style={styles.sharedPhotoModal}
          >
            {expandedSharedPhoto ? (
              <Image
                source={{ uri: expandedSharedPhoto }}
                style={styles.sharedPhotoExpanded}
                resizeMode="contain"
              />
            ) : null}
          </Pressable>
        </Modal>

        {/* Reusable Bottom Navigation Bar */}
        <BottomNav activeTab="home" />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { width: '100%', maxWidth: MOODI_THEME.layout.maxContentWidth, alignSelf: 'center', padding: 18, paddingBottom: 40, gap: 14 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  appTitle: { color: '#ffffff', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#c9a7ff', fontSize: 13, marginTop: 2 },
  roleSwitch: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 999,
    padding: 3,
  },
  roleBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 999 },
  roleBtnActive: { backgroundColor: MOODI_THEME.colors.navActivePill },
  roleBtnText: { color: '#c9a7ff', fontWeight: '600', fontSize: 13 },
  roleBtnTextActive: { color: '#ffffff' },
  mochiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: MOODI_THEME.colors.cardBgHero,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    gap: 4,
  },
  mochiLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 },
  mochiAvatar: { width: 48, height: 48, borderRadius: 12 },
  mochiMeta: { flex: 1, minWidth: 0 },
  mochiName: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  mochiStatsText: { color: '#d8b4fe', fontSize: 11, marginTop: 2 },
  feedBtn: {
    backgroundColor: '#2A1142',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.35)',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  feedBtnContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  feedIconBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#180929',
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedIconImg: { width: 16, height: 16 },
  feedBtnDisabled: { opacity: 0.45 },
  feedBtnText: { color: '#F3E8FF', fontWeight: '700', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    rowGap: 8,
    marginTop: 4,
  },
  weekArrowsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  weekArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekArrowText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  sectionTitle: { color: '#ffffff', fontSize: 17, fontWeight: '700' },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 2,
    flexWrap: 'wrap',
    alignSelf: 'flex-start',
  },
  modeBtn: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  modeBtnActive: { backgroundColor: MOODI_THEME.colors.primary },
  modeBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    gap: 4,
  },
  dayPill: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
  },
  dayPillActive: { backgroundColor: MOODI_THEME.colors.navActivePill },
  dayShort: { color: '#c9a7ff', fontSize: 11, fontWeight: '600' },
  dayNum: { color: '#ffffff', fontSize: 16, fontWeight: '700', marginTop: 2 },
  dayTextActive: { color: '#ffffff' },
  taskDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#c084fc',
    marginTop: 4,
  },
  addBtn: {
    backgroundColor: MOODI_THEME.colors.navActivePill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  taskCard: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
          },
  taskCardCompleted: { opacity: 0.68 },
  taskTopRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  taskTitleWrap: { flex: 1 },
  taskTitle: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  taskTitleDone: { textDecorationLine: 'line-through', color: '#c9a7ff' },
  taskDesc: { color: '#d8b4fe', fontSize: 13, marginTop: 3 },
  rewardPill: {
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  rewardText: { color: '#fcd34d', fontWeight: '700', fontSize: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  dayTag: {
    backgroundColor: 'rgba(139, 92, 246, 0.28)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dayTagText: { color: '#e9d5ff', fontSize: 11, fontWeight: '700' },
  feelBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  feelText: { fontSize: 11, fontWeight: '700' },
  metaText: { color: '#c9a7ff', fontSize: 12 },
  reviewTag: {
    color: '#f9a8d4',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(236, 72, 153, 0.18)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  breakDownBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  breakDownBtnText: { color: '#E2D9F3', fontWeight: '700', fontSize: 13 },
  completeBtn: {
    backgroundColor: MOODI_THEME.colors.success,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  completeBtnText: { color: '#052e16', fontWeight: '800', fontSize: 13 },
  approveBtn: {
    backgroundColor: '#2A1142',
    borderWidth: 1,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  approveBtnText: { color: '#1c1917', fontWeight: '800', fontSize: 13 },
  pendingBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  pendingBadgeText: { color: '#fcd34d', fontSize: 12, fontWeight: '600' },
  doneBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  doneBadgeText: { color: '#6ee7b7', fontSize: 12, fontWeight: '700' },
  reviewAlertCard: {
    backgroundColor: MOODI_THEME.colors.cardBgHero,
    borderRadius: MOODI_THEME.radius.card,
    padding: MOODI_THEME.spacing.cardPadding,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
    gap: 12,
  },
  reviewAlertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  reviewAlertBadge: {
    color: MOODI_THEME.colors.gold,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  reviewAlertTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.body,
    fontWeight: '800',
    marginTop: 2,
  },
  reviewAlertSub: {
    color: MOODI_THEME.colors.textMuted,
    fontSize: MOODI_THEME.typography.caption,
    marginTop: 2,
  },
  sharedPhotosLoader: { marginVertical: 14 },
  sharedPhotosError: { color: '#FFC2C2', fontSize: 13 },
  sharedPhotoCard: {
    gap: 7,
    padding: 10,
    borderRadius: MOODI_THEME.radius.cardCompact,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  sharedPhotoImage: {
    width: '100%',
    height: 190,
    borderRadius: MOODI_THEME.radius.cardCompact,
    backgroundColor: MOODI_THEME.colors.surfaceDark,
  },
  sharedPhotoUnavailable: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MOODI_THEME.radius.cardCompact,
    backgroundColor: MOODI_THEME.colors.surfaceDark,
  },
  acknowledgeButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  acknowledgeButtonText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  acknowledgedText: {
    color: MOODI_THEME.colors.gold,
    fontSize: 12,
    fontWeight: '700',
  },
  sharedPhotoModal: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    backgroundColor: 'rgba(10,4,22,0.94)',
  },
  sharedPhotoExpanded: { width: '100%', height: '85%' },
  viewPhotoBtn: {
    backgroundColor: MOODI_THEME.colors.ghostBg,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    gap: 4,
  },
  viewPhotoBtnText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.caption,
    fontWeight: '700',
  },
  photoPreviewRow: {
    flexDirection: 'row',
    gap: 10,
  },
  photoPreviewCol: {
    flex: 1,
    gap: 4,
  },
  photoPreviewLabel: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: MOODI_THEME.typography.navLabel,
    fontWeight: '700',
  },
  photoPreviewImg: {
    width: '100%',
    height: 150,
    borderRadius: MOODI_THEME.radius.cardCompact,
    backgroundColor: MOODI_THEME.colors.surfaceDark,
  },
  reviewActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    flexWrap: 'wrap',
  },
  denyBtn: {
    backgroundColor: 'rgba(248, 113, 113, 0.2)',
    borderWidth: 1,
    borderColor: '#f87171',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: MOODI_THEME.radius.buttonCompact,
  },
  denyBtnText: {
    color: '#fca5a5',
    fontWeight: '800',
    fontSize: MOODI_THEME.typography.caption,
  },
  deniedAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: MOODI_THEME.radius.cardCompact,
    padding: MOODI_THEME.spacing.cardPadding,
    borderWidth: 1,
    borderColor: '#f87171',
    gap: 10,
  },
  deniedAlertTitle: {
    color: '#fca5a5',
    fontSize: MOODI_THEME.typography.label,
    fontWeight: '800',
  },
  deniedAlertSub: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: MOODI_THEME.typography.caption,
    marginTop: 2,
  },
  redoBtn: {
    backgroundColor: MOODI_THEME.colors.primary,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.primaryBorder,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: MOODI_THEME.radius.buttonCompact,
  },
  redoBtnText: {
    color: MOODI_THEME.colors.textPrimary,
    fontWeight: '800',
    fontSize: MOODI_THEME.typography.caption,
  },
  emptyCard: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    gap: 4,
  },
  emptyTitle: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  emptySub: { color: '#c9a7ff', fontSize: 13, marginTop: 4 },
});


















