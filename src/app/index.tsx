// Main Calendar & Task Dashboard screen connecting Week/Month views to Mochi's live state
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Calendar } from 'react-native-calendars';
import { router } from 'expo-router';
import { useAppState } from '../moodiBrain/useAppState';
import { Task, TimingFeel } from '../dataPoints/moodiData';

// Color badges for each stress-reduced timing feel option
const FEEL_COLORS: Record<TimingFeel, { bg: string; text: string }> = {
  flexible: { bg: 'rgba(52, 211, 153, 0.2)', text: '#6ee7b7' },
  'on-time': { bg: 'rgba(96, 165, 250, 0.2)', text: '#93c5fd' },
  'getting-tight!': { bg: 'rgba(251, 191, 36, 0.22)', text: '#fcd34d' },
  'oops!': { bg: 'rgba(248, 113, 113, 0.22)', text: '#fca5a5' },
};

// Builds the 7-day Sunday-to-Saturday strip around whichever date is selected
function getWeekDates(anchorISO: string): { iso: string; dayShort: string; dayNum: string }[] {
  const [y, m, d] = anchorISO.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const dayOfWeek = base.getDay(); // 0 = Sun
  const sunday = new Date(base);
  sunday.setDate(base.getDate() - dayOfWeek);

  const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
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

  // Toggles between the compact 7-day Week strip and full Month calendar
  const [calendarMode, setCalendarMode] = useState<'week' | 'month'>('week');

  // Filter tasks to show only items scheduled for the currently selected date
  const dayTasks = useMemo(
    () => tasks.filter((t) => t.targetDate === selectedDate),
    [tasks, selectedDate]
  );

  // Highlights the selected date and adds indicator dots on days with scheduled tasks
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    tasks.forEach((task) => {
      marks[task.targetDate] = {
        marked: true,
        dotColor: task.progress === 'completed' ? '#6ee7b7' : '#c084fc',
      };
    });
    marks[selectedDate] = {
      ...(marks[selectedDate] || {}),
      selected: true,
      selectedColor: '#8b5cf6',
      selectedTextColor: '#ffffff',
    };
    return marks;
  }, [tasks, selectedDate]);

  const weekDays = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  // Renders an individual task card with treat reward, timing badge, and role-aware actions
  const renderTaskCard = (task: Task) => {
    const isCompleted = task.progress === 'completed';
    const isPending = task.progress === 'pending-review';
    const feelStyle = FEEL_COLORS[task.timingFeel];

    return (
      <View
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
            <Text style={styles.rewardText}>+{task.treatReward} 🍪</Text>
          </View>
        </View>

        {/* Timing feel badge, effort score, and Parent Review tag */}
        <View style={styles.metaRow}>
          <View style={[styles.feelBadge, { backgroundColor: feelStyle.bg }]}>
            <Text style={[styles.feelText, { color: feelStyle.text }]}>
              {task.timingFeel}
            </Text>
          </View>

          <Text style={styles.metaText}>
            Effort {task.effort}/4 {task.targetTime ? `• ${task.targetTime}` : ''}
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
            <Pressable
              style={styles.completeBtn}
              onPress={() => completeTask(task.id)}
            >
              <Text style={styles.completeBtnText}>
                {currentRole === 'child' ? 'Complete Mission' : 'Mark Complete'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <LinearGradient colors={['#1a0b3d', '#2b1261', '#120726']} style={styles.screen}>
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
          <View style={styles.mochiCard}>
            <View style={styles.mochiLeft}>
              <Text style={styles.mochiFace}>(• ‿ •)</Text>
              <View>
                <Text style={styles.mochiName}>Mochi • {petSync.streakDays}d Streak</Text>
                <Text style={styles.mochiStatsText}>
                  Happy {petStats.happiness}% • Health {petStats.health}% • Energy {petStats.energy}%
                </Text>
              </View>
            </View>

            <Pressable
              style={[
                styles.feedBtn,
                petSync.treatsBalance === 0 && styles.feedBtnDisabled,
              ]}
              onPress={() => feedPet(1, 'PET_FED_FOOD')}
              disabled={petSync.treatsBalance === 0}
            >
              <Text style={styles.feedBtnText}>Feed ({petSync.treatsBalance} 🍪)</Text>
            </Pressable>
          </View>

          {/* Calendar Section Header & Week/Month Mode Toggle */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Schedule ({selectedDate})</Text>
            <View style={styles.modeToggle}>
              <Pressable
                onPress={() => setCalendarMode('week')}
                style={[styles.modeBtn, calendarMode === 'week' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>Week</Text>
              </Pressable>
              <Pressable
                onPress={() => setCalendarMode('month')}
                style={[styles.modeBtn, calendarMode === 'month' && styles.modeBtnActive]}
              >
                <Text style={styles.modeBtnText}>Month</Text>
              </Pressable>
            </View>
          </View>

          {/* Renders either the 7-day Week Strip or the full Month Calendar */}
          {calendarMode === 'week' ? (
            <View style={styles.weekStrip}>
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
            </View>
          ) : (
            <View style={styles.calendarWrap}>
              <Calendar
                current={selectedDate}
                onDayPress={(day) => setSelectedDate(day.dateString)}
                markedDates={markedDates}
                theme={{
                  backgroundColor: 'transparent',
                  calendarBackground: 'rgba(35, 18, 71, 0.85)',
                  textSectionTitleColor: '#c9a7ff',
                  selectedDayBackgroundColor: '#8b5cf6',
                  selectedDayTextColor: '#ffffff',
                  todayTextColor: '#fcd34d',
                  dayTextColor: '#f3e8ff',
                  textDisabledColor: '#5b4b7a',
                  monthTextColor: '#ffffff',
                  arrowColor: '#c9a7ff',
                }}
              />
            </View>
          )}

          {/* Daily Task List Header & Add Task Navigation Button */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {currentRole === 'child' ? 'My Missions' : 'Assigned Tasks'} ({dayTasks.length})
            </Text>

            <Pressable
              style={styles.addBtn}
              onPress={() => router.push('/add-task')}
            >
              <Text style={styles.addBtnText}>
                {currentRole === 'child' ? '+ New Mission' : '+ New Task'}
              </Text>
            </Pressable>
          </View>

          {/* Task Cards or Empty Date Placeholder */}
          {dayTasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No tasks scheduled for this date</Text>
              <Text style={styles.emptySub}>
                Tap "{currentRole === 'child' ? '+ New Mission' : '+ New Task'}" to add one!
              </Text>
            </View>
          ) : (
            dayTasks.map(renderTaskCard)
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { padding: 18, paddingBottom: 40, gap: 14 },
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
  roleBtnActive: { backgroundColor: '#8b5cf6' },
  roleBtnText: { color: '#c9a7ff', fontWeight: '600', fontSize: 13 },
  roleBtnTextActive: { color: '#ffffff' },
  mochiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(42, 22, 84, 0.92)',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.35)',
  },
  mochiLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  mochiFace: { fontSize: 22, color: '#ffc4dc', fontWeight: '700' },
  mochiName: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  mochiStatsText: { color: '#d8b4fe', fontSize: 11, marginTop: 2 },
  feedBtn: {
    backgroundColor: '#ec4899',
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
  sectionTitle: { color: '#ffffff', fontSize: 17, fontWeight: '700' },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: 2,
  },
  modeBtn: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#6d28d9' },
  modeBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(35, 18, 71, 0.85)',
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.25)',
  },
  dayPill: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 9,
    borderRadius: 12,
  },
  dayPillActive: { backgroundColor: '#8b5cf6' },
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
  calendarWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.3)',
  },
  addBtn: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  addBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  taskCard: {
    backgroundColor: 'rgba(40, 22, 80, 0.9)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.3)',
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
  actionRow: { flexDirection: 'row', justifyContent: 'flex-end' },
  completeBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  completeBtnText: { color: '#052e16', fontWeight: '800', fontSize: 13 },
  approveBtn: {
    backgroundColor: '#f59e0b',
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
    backgroundColor: 'rgba(40, 22, 80, 0.6)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(201, 167, 255, 0.2)',
  },
  emptyTitle: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  emptySub: { color: '#c9a7ff', fontSize: 13, marginTop: 4 },
});
