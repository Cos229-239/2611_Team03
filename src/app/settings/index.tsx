import { supabase } from '../../lib/supabase';
// Account and family profile settings screen wired to MOODI_THEME and BottomNav
import React, { useEffect, useState } from 'react';
import {
  Alert,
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
import { router } from 'expo-router';
import { useAppState } from '../../moodiBrain/useAppState';
import { signOut } from '@/lib/auth';
import { MOODI_THEME } from '../../theme/moodiTheme';
import MoodiCard from '../../components/ui/MoodiCard';
import MoodiButton from '../../components/ui/MoodiButton';
import MoodiHeader from '../../components/ui/MoodiHeader';
import BottomNav from '../../components/BottomNav';

export default function SettingsScreen() {
  const {
    accountRole,
    currentRole,
    setCurrentRole,
    connectedChildren,
    addConnectedChild,
    fetchConnectedChildren,
    clearConnectedChildren,
    clearTasks,
    petSync,
    userProfile,
    updateUserProfile,
  } = useAppState();

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.userEmail);

  useEffect(() => {
    setDisplayName(userProfile.displayName);
    setEmail(userProfile.userEmail);
  }, [userProfile.displayName, userProfile.userEmail]);
  const [gentleReminders, setGentleReminders] = useState(true);
  const [savedNotice, setSavedNotice] = useState('');
  const [newChildName, setNewChildName] = useState('');

  useEffect(() => {
    void fetchConnectedChildren();
  }, [fetchConnectedChildren]);

  const handleAddChild = () => {
    const trimmed = newChildName.trim();
    if (!trimmed) return;
    const id = 'kid-' + Date.now();
    addConnectedChild({ id, displayName: trimmed });
    setNewChildName('');
  };

  const handleSaveProfile = async () => {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      const msg = 'Display name cannot be empty.';
      setSavedNotice(msg);
      if (Platform.OS !== 'web') Alert.alert('Invalid Name', msg);
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (authError || !userId) {
      const msg = authError?.message ?? 'You must be signed in to update your profile.';
      setSavedNotice(msg);
      if (Platform.OS !== 'web') Alert.alert('Save Failed', msg);
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ display_name: trimmedName })
      .eq('id', userId);

    if (error) {
      const isDuplicate = error.code === '23505';
      const msg = isDuplicate
        ? 'That username is already taken. Please choose another.'
        : error.message;
      setSavedNotice(msg);
      if (Platform.OS !== 'web') {
        Alert.alert(isDuplicate ? 'Username Taken' : 'Save Failed', msg);
      }
      return;
    }

    updateUserProfile({ displayName: trimmedName, userEmail: email });
    setSavedNotice('Account settings saved!');
    if (Platform.OS !== 'web') {
      Alert.alert('Saved', 'Your account settings have been updated.');
    }
  };

  const handleLogout = async () => {
    const { error } = await signOut();
    if (error) {
      if (Platform.OS === 'web') {
        setSavedNotice(error);
      } else {
        Alert.alert('Logout Failed', error);
      }
      return;
    }
    clearConnectedChildren();
    clearTasks();
    router.replace('/MoodiLogin' as any);
  };

  return (
    <LinearGradient colors={MOODI_THEME.colors.bgGradient} style={styles.gradient}>
      <SafeAreaView style={styles.safeArea}>
        <MoodiHeader
          title="Account Settings"
          subtitle="Manage your profile, role & passkey"
          backTo="/tasks/calendar-view"
        />

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Family Profile Card */}
          <MoodiCard variant="hero" style={styles.card}>
            <Text style={styles.sectionTitle}>Profile Details</Text>

            <Text style={styles.label}>Display Name</Text>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={(val) => {
                setDisplayName(val);
                if (savedNotice) setSavedNotice('');
              }}
              placeholder="Enter your name"
              placeholderTextColor={MOODI_THEME.colors.textMuted}
            />

            <Text style={styles.label}>Account Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                if (savedNotice) setSavedNotice('');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Enter email"
              placeholderTextColor={MOODI_THEME.colors.textMuted}
            />

            {savedNotice ? <Text style={styles.savedText}>{savedNotice}</Text> : null}

            <MoodiButton
              label="Save Account Changes"
              variant="gold"
              onPress={handleSaveProfile}
              style={styles.saveBtn}
            />
          </MoodiCard>

          {/* Mode switcher: only available if original account is an adult account */}
          {accountRole === 'adult' ? (
          <MoodiCard style={styles.card}>
            <Text style={styles.sectionTitle}>Active View Mode</Text>
            <Text style={styles.helperText}>
              Switch between Adult Mode and Child Mode across your calendar, tasks, and pet oasis (including helping care for the child's pet when needed).
            </Text>

            <View style={styles.roleRow}>
              <Pressable
                onPress={() => setCurrentRole('child')}
                style={[styles.rolePill, currentRole === 'child' && styles.rolePillActive]}
              >
                <Text style={styles.rolePillText}>Child View</Text>
              </Pressable>

              <Pressable
                onPress={() => setCurrentRole('adult')}
                style={[styles.rolePill, currentRole === 'adult' && styles.rolePillActive]}
              >
                <Text style={styles.rolePillText}>Adult View</Text>
              </Pressable>
            </View>
          </MoodiCard>
          ) : null}

          {/* Preferences & Security Links */}
          <MoodiCard variant="soft" style={styles.card}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>Low-Stress Reminders</Text>
                <Text style={styles.helperText}>
                  Keep gentle timing cues instead of strict alarms
                </Text>
              </View>
              <Switch
                value={gentleReminders}
                onValueChange={setGentleReminders}
                trackColor={{
                  false: 'rgba(255,255,255,0.2)',
                  true: MOODI_THEME.colors.navActivePill,
                }}
                thumbColor="#FFFFFF"
              />
            </View>

            <Text style={styles.statsLine}>
              Mochi Treats Available: {petSync.treatsBalance} • Current Streak: {petSync.streakDays}d
            </Text>

            <View style={styles.linkRow}>
              <MoodiButton
                label="Manage Passkey"
                variant="primary"
                onPress={() => router.push('/MoodiWelcome/CreatePasskey' as any)}
                style={styles.halfBtn}
              />
              <MoodiButton
                label="Welcome Screen"
                variant="ghost"
                onPress={() => router.push('/MoodiWelcome' as any)}
                style={styles.halfBtn}
              />
            </View>
          </MoodiCard>
          <MoodiCard style={styles.card}>
            <Text style={styles.switchTitle}>Connected Children</Text>
            {connectedChildren.map((child) => (
              <Text key={child.id} style={styles.statsLine}>
                • {child.displayName} ({child.id})
              </Text>
            ))}
            <TextInput
              value={newChildName}
              onChangeText={setNewChildName}
              placeholder="Child display name"
              placeholderTextColor={MOODI_THEME.colors.textSecondary}
              style={{
                borderWidth: 1,
                borderColor: MOODI_THEME.colors.cardBorderHighlight,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                color: MOODI_THEME.colors.textPrimary,
                marginTop: 10,
                marginBottom: 10,
              }}
            />
            <MoodiButton label="Add Child" onPress={handleAddChild} />
          </MoodiCard>

          <MoodiCard variant="soft" style={styles.card}>
            <MoodiButton
              label="Log Out"
              variant="ghost"
              onPress={handleLogout}
            />
          </MoodiCard>
        </ScrollView>

        <BottomNav activeTab="settings" />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { width: '100%', maxWidth: MOODI_THEME.layout.maxContentWidth, alignSelf: 'center',
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
    paddingBottom: 24,
    gap: 14,
  },
  card: {
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  label: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  input: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 15,
  },
  savedText: {
    color: MOODI_THEME.colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    marginTop: 4,
  },
  helperText: {
    color: MOODI_THEME.colors.textSecondary,
    fontSize: 12,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  rolePill: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: MOODI_THEME.radius.button,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
    alignItems: 'center',
  },
  rolePillActive: {
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
  },
  rolePillText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchTitle: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  statsLine: {
    color: MOODI_THEME.colors.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  linkRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  halfBtn: {
    flex: 1,
  },
});






