// React Native Imports and color, navigation, and shared app state
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { useAppState } from '../../moodiBrain/useAppState';
import { TaskEffort, calculateTimingFeel } from '../../dataPoints/moodiData';
import BottomNav from '../../components/BottomNav';
import MoodiButton from '../../components/ui/MoodiButton';
import { MOODI_THEME } from '../../theme/moodiTheme';

// Sets how many treats ochi gets based on how hard the task is
const EFFORT_OPTIONS: { level: TaskEffort; label: string; treats: number }[] = [
  { level: 1, label: 'Low Effort', treats: 1 },
  { level: 2, label: 'Medium Effort', treats: 2 },
  { level: 3, label: 'High Effort', treats: 4 },
  { level: 4, label: 'Max Effort', treats: 6 },
];


const HOURS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const MINUTES = ['00', '15', '30', '45'];
const PERIODS: ('AM' | 'PM')[] = ['AM', 'PM'];

// Add task screen and keeps track of user input
export default function AddTaskScreen() {
  const { editTaskId } = useLocalSearchParams<{ editTaskId?: string }>();
  const editingId = typeof editTaskId === 'string' && editTaskId.length > 0 ? editTaskId : undefined;
  const hydratedTaskIdRef = useRef<string | undefined>(undefined);
  const { tasks, updateTask } = useAppState();
  const existingTask = editingId ? tasks.find((t) => t.id === editingId) : undefined;
  const isEditing = Boolean(existingTask);
  //pull active user role, date that user selected, and save function from zustand store
  const { currentRole, selectedDate, addTask, connectedChildren } = useAppState();
  const defaultChildId = connectedChildren[0]?.id ?? 'kid-1';

  //Track the form inputs as user tpyues or taps options
  const [title, setTitle] = useState('');
  const [description, setDescription] =useState('');
  const [hasTargetTime, setHasTargetTime] = useState(false);
  const [selectedHour, setSelectedHour] = useState('4');
  const [selectedMinute, setSelectedMinute] = useState('00');
  const [selectedPeriod, setSelectedPeriod] = useState<'AM' | 'PM'>('PM');
  const targetTime = hasTargetTime ? `${selectedHour}:${selectedMinute} ${selectedPeriod}` : '';
  const [effort, setEffort] = useState<TaskEffort>(1);
  const [requiresReview, setRequiresReview] = useState(false);
  const [assignedTo, setAssignedTo] = useState<string>(currentRole === 'adult' ? 'adult-1' : defaultChildId);
  const [errorMsg, setErrorMsg] = useState('');

  // Pre-fill form fields once when opening an existing task for editing
  useEffect(() => {
    if (!existingTask || hydratedTaskIdRef.current === existingTask.id) return;
    hydratedTaskIdRef.current = existingTask.id;
    setTitle(existingTask.title);
    setDescription(existingTask.description ?? '');
    setEffort(existingTask.effort);
    setRequiresReview(existingTask.requiresReview);
    if (existingTask.assignedTo) {
      setAssignedTo(existingTask.assignedTo);
    }
    if (existingTask.targetTime) {
      const match = existingTask.targetTime.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (match) {
        setHasTargetTime(true);
        setSelectedHour(String(Number(match[1])));
        setSelectedMinute(match[2]);
        setSelectedPeriod(match[3].toUpperCase() as 'AM' | 'PM');
      } else {
        setHasTargetTime(false);
      }
    } else {
      setHasTargetTime(false);
    }
  }, [existingTask]);

//Makes sure user types a title, saves the new task to the store and goes back to the previous screen
const handleSaveTask = () => {
  if (!title.trim()) {
    setErrorMsg('Please enter a title for your task.');
    return;
  }
  const payload = {
    title: title.trim(),
    description: description.trim(),
    assignedTo: currentRole === 'adult' ? assignedTo : defaultChildId,
    createdBy: currentRole,
    targetDate: selectedDate,
    targetTime,
    timingFeel: calculateTimingFeel(selectedDate, targetTime, effort),
  };

  if (isEditing && existingTask) {
    updateTask(existingTask.id, {
      ...payload,
      effort,
      requiresReview,
    });
  } else {
    addTask({
      ...payload,
    effort,
      requiresReview: assignedTo === 'adult-1' ? false : requiresReview,
    });
  }
  if (router.canGoBack()) { router.back(); } else { router.replace('/tasks/calendar-view'); }
};

// Dark purple screen, top header, and task ttile box styling
return (
  <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.gradient}>
  {/*Keeps content away from phone notches and slides up when keyboard opens*/}
  <SafeAreaView style={styles.safeArea}>
    <KeyboardAvoidingView
    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    style={styles.flex}
    >
    {/* Top header with the screen title and Cancel button */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>
              {isEditing
                ? 'Edit Task'
                : currentRole === 'adult'
                  ? 'Assign Family Task'
                  : 'New Mochi Mission'}
            </Text>
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/tasks/calendar-view'))} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>Cancel</Text>
            </Pressable>
          </View>
          {/* Scrollable form fields */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Adult assignee picker: compact Adults vs Kids split */}
            {currentRole === 'adult' ? (
              <>
                <Text style={styles.label}>Assign To</Text>
                <View style={styles.assignGroupCard}>
                  <View style={styles.assignRow}>
                    <Text style={styles.assignGroupLabel}>Adults</Text>
                    <View style={styles.assignChipRow}>
                      <Pressable
                        onPress={() => {
                          setAssignedTo('adult-1');
                          setRequiresReview(false);
                        }}
                        style={[
                          styles.assignChip,
                          assignedTo === 'adult-1' && styles.assignChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.assignChipText,
                            assignedTo === 'adult-1' && styles.assignChipTextSelected,
                          ]}
                        >
                          Myself
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {connectedChildren.length > 0 ? (
                    <>
                      <View style={styles.assignDivider} />
                      <View style={styles.assignRow}>
                        <Text style={styles.assignGroupLabel}>Kids</Text>
                        <View style={styles.assignChipRow}>
                          {connectedChildren.map((child) => (
                            <Pressable
                              key={child.id}
                              onPress={() => {
                                setAssignedTo(child.id);
                                setRequiresReview(true);
                              }}
                              style={[
                                styles.assignChip,
                                assignedTo === child.id && styles.assignChipSelected,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.assignChipText,
                                  assignedTo === child.id && styles.assignChipTextSelected,
                                ]}
                              >
                                {child.displayName}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    </>
                  ) : null}
                </View>
              </>
            ) : null}

            {/* Task title input and validation warning */}
            <Text style={styles.label}>
              {currentRole === 'adult' ? 'Task Title' : 'Mission Name'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={
                currentRole === 'adult'
                  ? 'e.g., Clean bedroom'
                  : 'e.g., Defeat the laundry monster'
              }
              placeholderTextColor="rgba(226, 217, 243, 0.45)"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (errorMsg) setErrorMsg('');
              }}
            />
            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            {/* Optional notes or extra details for the task */}
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add any extra details or steps..."
              placeholderTextColor="rgba(226, 217, 243, 0.45)"
              value={description}
              onChangeText={setDescription}
              multiline
            />
            {/* Optional target time selector */}
            <View style={styles.timeHeaderRow}>
              <Text style={styles.label}>Target Time (Optional)</Text>
              <Pressable
                onPress={() => setHasTargetTime(!hasTargetTime)}
                style={[styles.timeToggleBtn, hasTargetTime && styles.timeToggleBtnActive]}
              >
                <Text style={styles.timeToggleText}>
                  {hasTargetTime ? targetTime : 'Anytime (Tap to set)'}
                </Text>
              </Pressable>
            </View>

            {hasTargetTime ? (
              <View style={styles.timePickerCard}>
                <Text style={styles.timeGroupLabel}>Hour</Text>
                <View style={styles.timePillRow}>
                  {HOURS.map((hr) => {
                    const active = selectedHour === hr;
                    return (
                      <Pressable
                        key={hr}
                        onPress={() => setSelectedHour(hr)}
                        style={[styles.timePill, active && styles.timePillActive]}
                      >
                        <Text style={[styles.timePillText, active && styles.timePillTextActive]}>
                          {hr}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.timeGroupLabel}>Minute &amp; AM / PM</Text>
                <View style={styles.timePillRow}>
                  {MINUTES.map((min) => {
                    const active = selectedMinute === min;
                    return (
                      <Pressable
                        key={min}
                        onPress={() => setSelectedMinute(min)}
                        style={[styles.timePill, active && styles.timePillActive]}
                      >
                        <Text style={[styles.timePillText, active && styles.timePillTextActive]}>
                          :{min}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {PERIODS.map((per) => {
                    const active = selectedPeriod === per;
                    return (
                      <Pressable
                        key={per}
                        onPress={() => setSelectedPeriod(per)}
                        style={[styles.timePill, active && styles.timePillActive]}
                      >
                        <Text style={[styles.timePillText, active && styles.timePillTextActive]}>
                          {per}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
            {/* Effort level pills showing how many treats Mochi earns */}
            <Text style={styles.label}>Effort & Treat Reward</Text>
            <View style={styles.optionGrid}>
              {EFFORT_OPTIONS.map((item) => {
                const selected = effort === item.level;
                return (
                  <Pressable
                    key={item.level}
                    onPress={() => setEffort(item.level)}
                    style={[styles.optionCard, selected && styles.optionCardSelected]}
                  >
                    <Text style={[styles.optionTitle, selected && styles.optionTitleSelected]}>
                      {item.label}
                    </Text>
                    <Text style={styles.optionSub}>
                      +{item.treats} {item.treats === 1 ? 'treat' : 'treats'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Adult approval toggle when assigning or reviewing tasks */}
            {currentRole === 'adult' && connectedChildren.length > 0 && assignedTo !== 'adult-1' ? (
              <View style={styles.switchRow}>
                <View style={styles.switchTextWrap}>
                  <Text style={styles.switchTitle}>Require Adult Approval</Text>
                  <Text style={styles.switchSub}>
                    Review before Mochi treats are awarded
                  </Text>
                </View>
                <Switch
                  value={requiresReview}
                  onValueChange={setRequiresReview}
                  trackColor={{ false: 'rgba(255,255,255,0.2)', true: MOODI_THEME.colors.navActivePill }}
                  thumbColor="#FFFFFF"
                />
              </View>
            ) : null}

            {/* Save task button */}
            <MoodiButton label={currentRole === "adult" ? "Assign Task" : "Launch Mission"} variant="gold" onPress={handleSaveTask} style={styles.saveBtn} />
          </ScrollView>
          </KeyboardAvoidingView>

          {/* Reusable Bottom Navigation Bar */}
          <BottomNav activeTab="home" />
      </SafeAreaView>
    </LinearGradient>
  );
}

// Styling for the screen layout and colors
const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
  },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: MOODI_THEME.colors.ghostBg,
  },
  closeBtnText: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 14,
    fontWeight: '600',
  },
  scrollContent: { width: '100%', maxWidth: MOODI_THEME.layout.maxContentWidth, alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  label: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 15,
  },
  errorText: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: '600',
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionCard: {
    width: '48%',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  optionCardSelected: {
    backgroundColor: MOODI_THEME.colors.cardBgHighlight,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
  },
  optionTitle: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 14,
    fontWeight: '700',
  },
  optionTitleSelected: {
    color: '#FFFFFF',
  },
  optionSub: {
    color: MOODI_THEME.colors.gold,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  timeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  timeToggleBtn: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  timeToggleBtnActive: {
    backgroundColor: MOODI_THEME.colors.cardBgHighlight,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
  },
  timeToggleText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  timePickerCard: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  timeGroupLabel: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 12,
    fontWeight: '600',
  },
  timePillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  timePillActive: {
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
  },
  timePillText: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 13,
    fontWeight: '600',
  },
  timePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 4,
  },
  switchTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  switchTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 12,
    marginTop: 2,
  },
  saveBtn: {
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  assignGroupCard: {
    backgroundColor: 'rgba(42, 17, 66, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.2)',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  assignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  assignGroupLabel: {
    width: 52,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: 'rgba(216, 180, 254, 0.72)',
  },
  assignDivider: {
    height: 1,
    backgroundColor: 'rgba(216, 180, 254, 0.14)',
  },
  assignChipRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  assignChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(216, 180, 254, 0.25)',
    backgroundColor: 'rgba(24, 9, 41, 0.6)',
  },
  assignChipSelected: {
    backgroundColor: '#7C3AED',
    borderColor: '#C4B5FD',
  },
  assignChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(243, 232, 255, 0.82)',
  },
  assignChipTextSelected: {
    color: '#FFFFFF',
  },
});












