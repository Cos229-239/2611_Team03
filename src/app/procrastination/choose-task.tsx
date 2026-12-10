import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useAppState } from '../../moodiBrain/useAppState';

type Task = {
  id: number;
  label: string;
  icon: string;
  subtitle?: string;
};

const tasks: Task[] = [
  { id: 1, label: 'Finish School Project', icon: '💻' },
  { id: 2, label: 'Complete an Assignment', icon: '📋' },
  { id: 3, label: 'Clean My Space', icon: '🏠' },
  { id: 4, label: 'Laundry / Clothes', icon: '🧺' },
  {
    id: 5,
    label: 'Self-Care',
    icon: '🪷',
    subtitle: 'Mind · Body · Reset',
  },
];

const customTaskId = 99;

export default function ChooseTaskScreen() {
  const { setActiveBreakDownTask } = useAppState();
  const [selectedTask, setSelectedTask] = useState(1);
  const [customMode, setCustomMode] = useState(false);
  const [customTask, setCustomTask] = useState('');

  const selectedTaskName =
    selectedTask === customTaskId
      ? customTask.trim()
      : tasks.find((task) => task.id === selectedTask)?.label;
  const canContinue =
    selectedTask !== customTaskId || customTask.trim().length > 0;
  const mochiMessage =
    selectedTask === customTaskId
      ? customTask.trim()
        ? `“${customTask.trim()}” — let's start with one small step.`
        : 'Add your task and I’ll help you break it down.'
      : {
          1: 'A school project—let’s start with one small part.',
          2: 'An assignment—let’s find the first easy step.',
          3: 'A few items at a time can make your space feel better.',
          4: 'Laundry can be one small load at a time.',
          5: 'Taking care of you counts. Let’s start gently.',
        }[selectedTask] ?? 'Good choice! Let’s take it one step at a time.';

  const chooseTask = (id: number) => {
    setSelectedTask(id);
    setCustomMode(false);
  };

  const chooseCustomTask = () => {
    setSelectedTask(customTaskId);
    setCustomMode(true);
  };

  const continueToBreakdown = () => {
    if (!canContinue) return;
    setActiveBreakDownTask(selectedTaskName || 'My Task');

    router.push({
      pathname: '/procrastination/progress',
      params: { task: selectedTaskName || 'My Task' },
    });
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator
      >
        <View style={styles.content}>
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/procrastination')}
              style={styles.backButton}
            >
              <Text style={styles.backText}>‹ Back</Text>
            </Pressable>

            <Text style={styles.logo}>♡ Moodi</Text>

            <View style={styles.topButtons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                onPress={() =>
                  Alert.alert('Notifications', 'You are all caught up.')
                }
                style={styles.circleButton}
              >
                <Text style={styles.circleIcon}>♧</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => Alert.alert('Settings', 'Settings will appear here.')}
                style={styles.circleButton}
              >
                <Text style={styles.circleIcon}>⚙</Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.header}>
            <Text style={styles.helperText}>MOODI IS HERE TO HELP</Text>
            <View style={styles.titleGlow}>
              <Text style={styles.title}>Choose Your Task</Text>
            </View>
            <Text style={styles.subtitle}>
              What do you want help starting?
            </Text>
          </View>

          <View style={styles.heroCard}>
            <Image
              source={require('../../../assets/images/procrastination/choose-task.png')}
              style={styles.heroImage}
              resizeMode="contain"
              accessibilityLabel="Moodi cheering you on"
            />
            <Image
              source={require('../../../assets/images/procrastination/speech-bubble.png')}
              style={styles.speechBubbleImage}
              resizeMode="contain"
              accessibilityLabel="Pick one; we'll take it one step at a time"
            />
            <Image
              source={require('../../../assets/images/procrastination/axolotl.png')}
              style={styles.heroMochi}
              resizeMode="contain"
              accessibilityLabel="Mochi the axolotl"
            />
          </View>

          <View style={styles.taskGrid}>
            {tasks.map((task) => {
              const selected = selectedTask === task.id;

              return (
                <Pressable
                  key={task.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => chooseTask(task.id)}
                  style={({ pressed }) => [
                    styles.taskCard,
                    selected && styles.taskCardSelected,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.taskIconBox}>
                    <Text style={styles.taskIcon}>{task.icon}</Text>
                  </View>

                  <View style={styles.taskInfo}>
                    <Text style={styles.taskLabel}>{task.label}</Text>
                    {task.subtitle && (
                      <Text style={styles.taskSubtitle}>{task.subtitle}</Text>
                    )}
                  </View>

                  {selected && (
                    <View style={styles.checkCircle}>
                      <Text style={styles.check}>✓</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}

            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: selectedTask === customTaskId }}
              onPress={chooseCustomTask}
              style={({ pressed }) => [
                styles.taskCard,
                styles.customCard,
                selectedTask === customTaskId && styles.taskCardSelected,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.plusCircle}>
                <Text style={styles.plus}>+</Text>
              </View>
              <Text style={styles.customTaskLabel}>Add Custom Task</Text>
              {selectedTask === customTaskId && (
                <View style={styles.checkCircle}>
                  <Text style={styles.check}>✓</Text>
                </View>
              )}
            </Pressable>
          </View>

          {customMode && (
            <View style={styles.customInputCard}>
              <Text style={styles.customLabel}>
                What do you want help starting?
              </Text>
              <TextInput
                accessibilityLabel="Custom task"
                value={customTask}
                onChangeText={setCustomTask}
                placeholder="Type your task..."
                placeholderTextColor="#A98AB9"
                maxLength={60}
                returnKeyType="done"
                style={styles.customInput}
              />
            </View>
          )}

          <View style={styles.mochiSection}>
            <Image
              source={require('../../../assets/images/procrastination/axolotl.png')}
              style={styles.mochi}
              resizeMode="contain"
              accessibilityLabel="Mochi"
            />
            <View style={styles.speechBubble}>
              <Text style={styles.mochiTitle}>Mochi says:</Text>
              <Text style={styles.mochiMessage}>
                {mochiMessage}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canContinue }}
          disabled={!canContinue}
          onPress={continueToBreakdown}
          style={({ pressed }) => [
            styles.continueButton,
            !canContinue && styles.continueDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.continueText}>Continue</Text>
          <Text style={styles.continueArrow}>→</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#26003E',
  },
  scroll: {
    flex: 1,
  },
  page: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 12,
  },
  content: {
    width: '100%',
    maxWidth: 430,
  },
  topBar: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  backButton: {
    minWidth: 64,
    minHeight: 34,
    justifyContent: 'center',
  },
  backText: {
    color: '#EAD6F5',
    fontSize: 13,
    fontWeight: '700',
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '900',
  },
  topButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  circleButton: {
    width: 34,
    height: 34,
    borderRadius: 13,
    backgroundColor: '#61178C',
    borderWidth: 1,
    borderColor: '#A96BCA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleIcon: {
    color: '#FFF2FF',
    fontSize: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 10,
  },
  helperText: {
    color: '#EACDF4',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 6,
  },
  titleGlow: {
    backgroundColor: '#F4B6FA',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 16,
    borderColor: '#FFD43B',
    borderWidth: 1,
  },
  title: {
    color: '#401052',
    fontSize: 24,
    lineHeight: 29,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  heroCard: {
    width: '100%',
    height: 158,
    position: 'relative',
    backgroundColor: '#571478',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#C46FE2',
    marginBottom: 12,
  },
  heroImage: {
    width: 205,
    height: 158,
    position: 'absolute',
    left: 3,
    bottom: 0,
  },
  speechBubbleImage: {
    width: 116,
    height: 88,
    position: 'absolute',
    left: 132,
    top: 4,
  },
  heroMochi: {
    width: 55,
    height: 55,
    position: 'absolute',
    right: 11,
    bottom: 2,
  },
  taskGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  taskCard: {
    width: '48.5%',
    minHeight: 126,
    backgroundColor: '#F0DDF8',
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D5A82D',
    position: 'relative',
    marginBottom: 8,
  },
  taskCardSelected: {
    backgroundColor: '#FFF2D2',
    borderColor: '#FFD43B',
    borderWidth: 2.5,
  },
  taskIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  taskIcon: {
    fontSize: 26,
  },
  taskInfo: {
    flex: 1,
    paddingRight: 3,
  },
  taskLabel: {
    color: '#3C124E',
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '800',
  },
  taskSubtitle: {
    color: '#694879',
    fontSize: 9,
    fontWeight: '600',
    marginTop: 2,
  },
  checkCircle: {
    position: 'absolute',
    right: 5,
    top: 5,
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: '#7B1FA2',
    borderColor: '#FFD43B',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  customCard: {
    borderStyle: 'dashed',
    backgroundColor: '#35164C',
  },
  plusCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#8D28C4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  plus: {
    color: '#FFD43B',
    fontSize: 29,
    fontWeight: 'bold',
  },
  customTaskLabel: {
    flex: 1,
    color: '#F7E9FF',
    fontSize: 14,
    fontWeight: '800',
    paddingRight: 4,
  },
  customInputCard: {
    backgroundColor: '#58177A',
    borderRadius: 16,
    padding: 11,
    marginTop: 2,
  },
  customLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 6,
  },
  customInput: {
    minHeight: 42,
    backgroundColor: '#F5E9FA',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
    color: '#3C124E',
    fontSize: 14,
  },
  mochiSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 3,
  },
  mochi: {
    width: 45,
    height: 45,
    marginRight: 8,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: '#F0D5F5',
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: '#C457E0',
    padding: 10,
  },
  mochiTitle: {
    color: '#6C2A8D',
    fontSize: 12,
    fontWeight: '900',
  },
  mochiMessage: {
    color: '#48145B',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: '#26003E',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 10,
  },
  continueButton: {
    width: '100%',
    maxWidth: 430,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD239',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FFF1A2',
  },
  continueDisabled: {
    backgroundColor: '#66556D',
    borderColor: '#85758B',
  },
  continueText: {
    color: '#451052',
    fontSize: 16,
    fontWeight: '900',
  },
  continueArrow: {
    color: '#451052',
    fontSize: 20,
    fontWeight: '900',
    marginLeft: 8,
  },
  pressed: {
    opacity: 0.82,
  },
});

