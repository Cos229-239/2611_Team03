// Main Calendar & Task Dashboard screen connecting Daily/Weekly views to Mochi's live state
import React, { useMemo, useState } from 'react';
import {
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
import { calculateTimingFeel, Task, TimingFeel } from '../../dataPoints/moodiData';
import BottomNav from '../../components/BottomNav';
import MoodiCard from '../../components/ui/MoodiCard';
import { MOODI_THEME } from '../../theme/moodiTheme';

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
    currentRole,
    setCurrentRole,
    tasks,
    selectedDate,
    setSelectedDate,
    petSync,
    petStats,
    completeTask,
    approveTask,
    feedPet,
  } = useAppState();

  // Toggles between focused Daily task list and full 7-day Weekly task list (no monthly view)
  const [calendarMode, setCalendarMode] = useState<'daily' | 'weekly'>('daily');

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

  // Daily mode shows only tasks for the tapped day pill; Weekly mode shows all tasks across the 7-day strip
  const visibleTasks = useMemo(() => {
    if (calendarMode === 'daily') {
      return tasks.filter((t) => t.targetDate === selectedDate);
    }
    const weekISOSet = new Set(weekDays.map((d) => d.iso));
    return tasks
      .filter((t) => weekISOSet.has(t.targetDate) && t.targetDate >= selectedDate)
      .sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  }, [tasks, selectedDate, calendarMode, weekDays]);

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
            <Text style={styles.rewardText}>+{task.treatReward} ðŸª</Text>
          </View>
        </View>

        {/* Day badge (in Weekly view), timing feel badge, effort score, and Parent Review tag */}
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
            <Text style={styles.reviewTag}>Parent Review</Text>
          ) : null}
        </View>

        {/* Role-based completion or parent approval button */}
        <View style={styles.actionRow}>
          {isCompleted ? (
            <View style={styles.doneBadge}>
              <Text style={styles.doneBadgeText}>Completed</Text>
            </View>
          ) : isPending ? (
            currentRole === 'parent' ? (
              <Pressable
                style={styles.approveBtn}
                onPress={() => approveTask(task.id)}
              >
                <Text style={styles.approveBtnText}>Approve & Give Treats</Text>
              </Pressable>
            ) : (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>Waiting on Parent Review</Text>
              </View>
            )
          ) : (
            <>
              {/* Lets the user break down a task they're stuck on */}
              <Pressable
                style={styles.breakDownBtn}
                onPress={() =>
                  router.push({
                    pathname: '/procrastination/progress',
                    params: { task: task.title },
                  })
                }
              >
                <Text style={styles.breakDownBtnText}>Break It Down</Text>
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
          {/* Top App Header + Child/Parent Role Switcher */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.appTitle}>Moodi</Text>
              <Text style={styles.subtitle}>
                {currentRole === 'child' ? 'Explorer Mission Board' : 'Parent Planner & Review'}
              </Text>
            </View>

            <View style={styles.roleSwitch}>
              <Pressable
                onPress={() => setCurrentRole('child')}
                style={[
                  styles.roleBtn,
                  currentRole === 'child' && styles.roleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.roleBtnText,
                    currentRole === 'child' && styles.roleBtnTextActive,
                  ]}
                >
                  Child
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCurrentRole('parent')}
                style={[
                  styles.roleBtn,
                  currentRole === 'parent' && styles.roleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.roleBtnText,
                    currentRole === 'parent' && styles.roleBtnTextActive,
                  ]}
                >
                  Parent
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Mochi Pet Status Card & Quick Treat Feeding Action */}
          <MoodiCard variant="hero" style={styles.mochiCard}>
            <Pressable
              style={styles.mochiLeft}
              onPress={() => router.push('/(tabs)/PetOasis')}
            >
              <Text style={styles.mochiFace}>(• â€¿ •)</Text>
              <View>
                <Text style={styles.mochiName}>
                  Mochi • {petSync.streakDays}d Streak  ›
                </Text>
                <Text style={styles.mochiStatsText}>
                  Happy {petStats.happiness}% • Health {petStats.health}% • Energy {petStats.energy}%
                </Text>
              </View>
            </Pressable>

            <Pressable
              style={[
                styles.feedBtn,
                (petSync.treatsBalance < 3 || petStats.health >= 90) && styles.feedBtnDisabled,
              ]}
              onPress={() => feedPet(3, 'PET_FED_FOOD')}
              disabled={petSync.treatsBalance < 3 || petStats.health >= 90}
            >
              <Text style={styles.feedBtnText}>Feed ({petSync.treatsBalance} ðŸª)</Text>
            </Pressable>
          </MoodiCard>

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
                <Text style={styles.weekArrowText}>›</Text>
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
              const hasTasks = tasks.some((t) => t.targetDate === item.iso);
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

          {/* Task List Header & Add Task Navigation Button */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {calendarMode === 'daily'
                ? currentRole === 'child'
                  ? `Today's Missions (${visibleTasks.length})`
                  : `Day Tasks (${visibleTasks.length})`
                : currentRole === 'child'
                ? `This Week's Missions (${visibleTasks.length})`
                : `Week Tasks (${visibleTasks.length})`}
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
  },
  mochiLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  mochiFace: { fontSize: 22, color: '#ffc4dc', fontWeight: '700' },
  mochiName: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  mochiStatsText: { color: '#d8b4fe', fontSize: 11, marginTop: 2 },
  feedBtn: {
    backgroundColor: MOODI_THEME.colors.gold,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  feedBtnDisabled: { opacity: 0.45 },
  feedBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  },
  dayPill: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 9,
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
    gap: 10,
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
    backgroundColor: MOODI_THEME.colors.gold,
    paddingVertical: 8,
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
  emptyCard: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  emptyTitle: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  emptySub: { color: '#c9a7ff', fontSize: 13, marginTop: 4 },
});


