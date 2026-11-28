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

