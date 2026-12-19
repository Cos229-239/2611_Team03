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
import {
  acceptFamilyInvite,
  createFamilyInvite,
  getNotificationPreferences,
  listFamilyLinks,
  saveNotificationPreferences,
  setFamilyPhotoSharing,
  syncLocalTaskReminders,
  type FamilyLink,
} from '@/lib/notifications';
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
    setAccountRole,
    connectedChildren,
    addConnectedChild,
    fetchConnectedChildren,
    clearConnectedChildren,
    clearTasks,
    petSync,
    userProfile,
    updateUserProfile,
    hydrateFromSupabase,
    tasks,
  } = useAppState();

  const [displayName, setDisplayName] = useState(userProfile.displayName);
  const [email, setEmail] = useState(userProfile.userEmail);

  useEffect(() => {
    setDisplayName(userProfile.displayName);
    setEmail(userProfile.userEmail);
  }, [userProfile.displayName, userProfile.userEmail]);
  const [gentleReminders, setGentleReminders] = useState(true);
  const [inAppNotifications, setInAppNotifications] = useState(true);
  const [familyLinks, setFamilyLinks] = useState<FamilyLink[]>([]);
  const [familyInviteCode, setFamilyInviteCode] = useState('');
  const [familyJoinCode, setFamilyJoinCode] = useState('');
  const [familyActionLoading, setFamilyActionLoading] = useState(false);
  const [familyActionError, setFamilyActionError] = useState('');
  const [familyActionNotice, setFamilyActionNotice] = useState('');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [newChildName, setNewChildName] = useState('');
  const [authenticatedUserId, setAuthenticatedUserId] = useState<string | null>(null);

  useEffect(() => {
    void fetchConnectedChildren();
  }, [fetchConnectedChildren]);

  useEffect(() => {
    let active = true;
    let requestId = 0;
    const loadNotificationSettings = async () => {
      const currentRequestId = ++requestId;
      try {
        const [preferences, links] = await Promise.all([
          getNotificationPreferences(),
          listFamilyLinks(),
        ]);
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw new Error(authError.message);
        if (
          !active ||
          currentRequestId !== requestId
        ) {
          return;
        }
        setAuthenticatedUserId(authData.user?.id ?? null);
        setInAppNotifications(preferences.in_app_enabled);
        setGentleReminders(preferences.task_reminders_enabled);
        setFamilyLinks(links);
        setPreferencesLoaded(true);
      } catch (error) {
        if (!active || currentRequestId !== requestId) return;
        setFamilyActionError(
          error instanceof Error
            ? error.message
            : 'Notification settings could not be loaded.'
        );
        setPreferencesLoaded(true);
      }
    };
    void loadNotificationSettings();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      requestId += 1;
      setFamilyLinks([]);
      setFamilyInviteCode('');
      setFamilyJoinCode('');
      setAuthenticatedUserId(session?.user.id ?? null);
      setInAppNotifications(true);
      setGentleReminders(false);
      setFamilyActionError('');
      setFamilyActionNotice('');
      setPreferencesLoaded(false);
      if (session?.user) {
        setTimeout(() => {
          void loadNotificationSettings();
          void fetchConnectedChildren();
        }, 0);
      } else {
        clearConnectedChildren();
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [clearConnectedChildren, fetchConnectedChildren]);

  const handleToggleInAppNotifications = async (enabled: boolean) => {
    try {
      await saveNotificationPreferences({ in_app_enabled: enabled });
      setInAppNotifications(enabled);
      setSavedNotice(enabled ? 'In-app notifications enabled.' : 'In-app notifications paused.');
    } catch (error) {
      setFamilyActionError(
        error instanceof Error ? error.message : 'Notification preference could not be saved.'
      );
    }
  };

  const handleToggleReminders = async (enabled: boolean) => {
    try {
      const { data: remoteTasks, error } = await supabase
        .from('tasks')
        .select('id, title, due_date, progress')
        .order('due_date', { ascending: true });
      if (error) throw new Error(error.message);
      await syncLocalTaskReminders(
        (remoteTasks ?? [])
          .filter((task) => Boolean(task.due_date))
          .map((task) => ({
            id: task.id,
            title: task.title,
            targetDate: task.due_date ?? '',
            progress: task.progress,
          })),
        enabled
      );
      await saveNotificationPreferences({ task_reminders_enabled: enabled });
      setGentleReminders(enabled);
      setSavedNotice(
        enabled
          ? Platform.OS === 'web'
            ? 'Reminder preference saved. Device reminders are only available on iOS and Android.'
            : 'Gentle task reminders enabled.'
          : 'Gentle task reminders paused.'
      );
    } catch (error) {
      setFamilyActionError(
        error instanceof Error ? error.message : 'The reminder setting could not be updated.'
      );
    }
  };

  const handleCreateFamilyInvite = async () => {
    setFamilyActionLoading(true);
    setFamilyActionError('');
    setFamilyActionNotice('');
    try {
      const code = await createFamilyInvite();
      setFamilyInviteCode(code);
      setFamilyActionNotice('Share this one-time code with the account you want to link.');
    } catch (error) {
      setFamilyActionError(
        error instanceof Error ? error.message : 'A family invite could not be created.'
      );
    } finally {
      setFamilyActionLoading(false);
    }
  };

  const handleAcceptFamilyInvite = async () => {
    if (!familyJoinCode.trim()) return;
    setFamilyActionLoading(true);
    setFamilyActionError('');
    setFamilyActionNotice('');
    try {
      await acceptFamilyInvite(familyJoinCode);
      setFamilyJoinCode('');
      setAccountRole('child');
      setCurrentRole('child');
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) throw new Error(error?.message ?? 'Sign in again to continue.');
      await hydrateFromSupabase(data.user.id);
      await fetchConnectedChildren();
      setFamilyLinks(await listFamilyLinks());
      setFamilyActionNotice('Family account linked. Photo sharing starts turned off.');
    } catch (error) {
      setFamilyActionError(
        error instanceof Error ? error.message : 'The invite could not be accepted.'
      );
    } finally {
      setFamilyActionLoading(false);
    }
  };

  const handleTogglePhotoSharing = async (
    parentId: string,
    enabled: boolean
  ) => {
    try {
      await setFamilyPhotoSharing(parentId, enabled);
      setFamilyLinks((current) =>
        current.map((link) =>
          link.parent_id === parentId
            ? { ...link, share_progress: enabled }
            : link
        )
      );
      setFamilyActionNotice(
        enabled
          ? 'Your selected progress photos can now be viewed by this linked parent.'
          : 'Photo sharing is off for this parent.'
      );
    } catch (error) {
      setFamilyActionError(
        error instanceof Error ? error.message : 'Photo sharing could not be updated.'
      );
    }
  };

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
          {accountRole === 'adult' && connectedChildren.length > 0 ? (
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

          <MoodiCard variant="soft" style={styles.card}>
            <Text style={styles.sectionTitle}>Notifications & Reminders</Text>
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>In-app Notifications</Text>
                <Text style={styles.helperText}>
                  Keep activity and parent updates in the Moodi bell.
                </Text>
              </View>
              <Switch
                value={inAppNotifications}
                onValueChange={(value) => void handleToggleInAppNotifications(value)}
                disabled={!preferencesLoaded}
                trackColor={{
                  false: 'rgba(255,255,255,0.2)',
                  true: MOODI_THEME.colors.navActivePill,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchTitle}>Low-Stress Reminders</Text>
                <Text style={styles.helperText}>
                  Schedule a local reminder for each upcoming task deadline.
                </Text>
              </View>
              <Switch
                value={gentleReminders}
                onValueChange={(value) => void handleToggleReminders(value)}
                disabled={!preferencesLoaded}
                trackColor={{
                  false: 'rgba(255,255,255,0.2)',
                  true: MOODI_THEME.colors.navActivePill,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
            {familyActionError ? (
              <Text accessibilityRole="alert" style={styles.integrationError}>
                {familyActionError}
              </Text>
            ) : null}
            <Text style={styles.helperText}>
              Device reminders are local to this device; remote push delivery is not configured.
            </Text>

            <Text style={styles.statsLine}>
              Mochi Treats Available: {petSync.treatsBalance} {"\u2022"} Current Streak: {petSync.streakDays}d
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

          <MoodiCard variant="hero" style={styles.card}>
            <Text style={styles.sectionTitle}>Secure Family Link</Text>
            <Text style={styles.helperText}>
              Link authenticated accounts with a one-time invite. Progress photo sharing stays off until the child account enables it.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: familyActionLoading }}
              disabled={familyActionLoading}
              onPress={() => void handleCreateFamilyInvite()}
              style={styles.familyActionButton}
            >
              <Text style={styles.familyActionButtonText}>
                {familyActionLoading ? 'Please waitâ€¦' : 'Create Parent Invite'}
              </Text>
            </Pressable>
            {familyInviteCode ? (
              <Text selectable style={styles.inviteCode}>
                Invite code: {familyInviteCode}
              </Text>
            ) : null}
            <TextInput
              value={familyJoinCode}
              onChangeText={setFamilyJoinCode}
              placeholder="Enter a parent invite code"
              placeholderTextColor={MOODI_THEME.colors.textMuted}
              autoCapitalize="none"
              style={styles.input}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                disabled: familyActionLoading || !familyJoinCode.trim(),
              }}
              disabled={familyActionLoading || !familyJoinCode.trim()}
              onPress={() => void handleAcceptFamilyInvite()}
              style={styles.familyActionButton}
            >
              <Text style={styles.familyActionButtonText}>Join Family</Text>
            </Pressable>
            {familyLinks
              .filter((link) => link.child_id === authenticatedUserId)
              .map((link) => (
                <View key={link.parent_id} style={styles.switchRow}>
                  <View style={styles.switchTextWrap}>
                    <Text style={styles.switchTitle}>Share progress photos</Text>
                    <Text style={styles.helperText}>
                      Linked parent: {link.parent_display_name || link.parent_id.slice(0, 8)}
                    </Text>
                  </View>
                  <Switch
                    value={link.share_progress}
                    onValueChange={(value) =>
                      void handleTogglePhotoSharing(link.parent_id, value)
                    }
                    trackColor={{
                      false: 'rgba(255,255,255,0.2)',
                      true: MOODI_THEME.colors.navActivePill,
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              ))}
            {familyActionNotice ? (
              <Text style={styles.integrationNotice}>{familyActionNotice}</Text>
            ) : null}
            {familyActionError ? (
              <Text accessibilityRole="alert" style={styles.integrationError}>
                {familyActionError}
              </Text>
            ) : null}
          </MoodiCard>

          {/* Preferences & Security Links */}
          <MoodiCard variant="soft" style={styles.card}>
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
                {"\u2022"} {child.displayName}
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
  familyActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: MOODI_THEME.radius.buttonCompact,
    backgroundColor: MOODI_THEME.colors.navActivePill,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.gold,
  },
  familyActionButtonText: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  inviteCode: {
    color: MOODI_THEME.colors.gold,
    fontSize: 13,
    fontWeight: '800',
    paddingVertical: 8,
  },
  integrationNotice: { color: MOODI_THEME.colors.success, fontSize: 12 },
  integrationError: { color: '#FFC2C2', fontSize: 12 },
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






