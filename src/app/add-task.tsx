// React Native Imports and color, navigation, and shared app state
import React, { useState } from 'react';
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
import {router } from 'expo-router';
import { useAppState } from '../moodiBrain/useAppState';
import { TaskEffort, TimingFeel } from '../dataPoints/moodiData';

// Sets how many treats ochi gets based on how hard the task is
const EFFORT_OPTIONS: { level: TaskEffort; label: string; treats: number }[] = [
  { level: 1, label: 'Low Effort', treats: 1 },
  { level: 2, label: 'Medium Effort', treats: 2 },
  { level: 3, label: 'High Effort', treats: 4 },
  { level: 4, label: 'Max Effort', treats: 6 },
];

// LOW-STRESS timing choices instead of strict deadlines for users focused on anxiety managment and stress reduction
const FEEL_OPTIONS: { value: TimingFeel; label: string }[] = [
  { value: 'flexible', label: 'Flexible' },
  { value: 'on-time', label: 'On Time' },
  { value: 'getting-tight!', label: 'Getting Tight!' },
  { value: 'oops!', label: 'Oops!' },
];

// Add task screen and keeps track of user input
export default function AddTaskScreen() {
  //pull active user role, date that user selected, and save function from zustand store
  const { currentRole, selectedDate, addTask } = useAppState();

  //Track the form inputs as user tpyues or taps options
  const [title, setTitle] = useState('');
  const [description, setDescription] =useState('');
  const [targetTime, setTargetTime] = useState('');
  const [effort, setEffort] = useState<TaskEffort>(1);
  const [timingFeel, setTimingFeel] = useState<TimingFeel>('flexible');
  const [requiresReview, setRequiresReview] = useState(currentRole === 'parent');
  const [errorMsg, setErrorMsg] = useState('');

//Makes sure user types a title, saves the new task to the store and goes back to the previous screen
const handleSaveTask = () => {
  if (!title.trim()) {
    setErrorMsg('Please enter a title for your task.');
    return;
  }
  addTask({
    title,
    description,
    assignedTo: 'kid-1', // This should be set to the appropriate user ID or name
    createdBy: currentRole,
    targetDate: selectedDate,
    targetTime,
    timingFeel,
    effort,
    requiresReview,
  });
router.back();
};

}