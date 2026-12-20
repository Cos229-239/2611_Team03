import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

export type MoodiNotificationKind =
  | 'account'
  | 'task'
  | 'photo'
  | 'milestone'
  | 'reminder'
  | 'focus'
  | 'pet'
  | 'acknowledgment'
  | 'encouragement';

export interface MoodiNotification {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  kind: MoodiNotificationKind;
  title: string;
  body: string;
  event_key: string;
  task_id: string | null;
  session_id: string | null;
  photo_id: string | null;
  milestone: number | null;
  created_at: string;
  read_at: string | null;
  archived_at: string | null;
}

export interface MoodiNotificationPreferences {
  in_app_enabled: boolean;
  task_reminders_enabled: boolean;
  push_enabled: boolean;
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
}

export interface ProgressPhotoRecord {
  id: string;
  owner_id: string;
  task_id: string | null;
  session_id: string;
  milestone: number;
  storage_path: string;
  created_at: string;
}

export interface SharedProgressPhoto extends ProgressPhotoRecord {
  task_title: string;
  acknowledged_by_me: boolean;
}

export interface FamilyLink {
  parent_id: string;
  child_id: string;
  connected_child_id: string | null;
  share_progress: boolean;
  parent_display_name?: string | null;
}

const reminderStorageKey = (userId: string) => `moodi-reminders:${userId}`;

async function readLocalReminderIds(userId: string): Promise<string[]> {
  const raw = await AsyncStorage.getItem(reminderStorageKey(userId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Saved reminders could not be read: ${error.message}`
        : 'Saved reminders could not be read.'
    );
  }
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function getAuthenticatedUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error(error?.message ?? 'Sign in to use notifications.');
  }
  return data.user.id;
}

export async function publishMoodiEvent(event: {
  kind: MoodiNotificationKind;
  title: string;
  body: string;
  eventKey: string;
  taskId?: string | null;
  sessionId?: string | null;
  photoId?: string | null;
  milestone?: number | null;
  shareWithParents?: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc('publish_moodi_event', {
    p_kind: event.kind,
    p_title: event.title,
    p_body: event.body,
    p_event_key: event.eventKey,
    p_task_id: event.taskId ?? null,
    p_session_id: event.sessionId ?? null,
    p_photo_id: event.photoId ?? null,
    p_milestone: event.milestone ?? null,
    p_share_with_parents: event.shareWithParents ?? false,
  });
  if (error) throw new Error(error.message);
}

export async function listNotifications(): Promise<MoodiNotification[]> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, recipient_id, actor_id, kind, title, body, event_key, task_id, session_id, photo_id, milestone, created_at, read_at, archived_at'
    )
    .eq('recipient_id', userId)
    .is('archived_at', null)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return (data ?? []) as MoodiNotification[];
}

export async function getUnreadNotificationCount(): Promise<number> {
  const userId = await getAuthenticatedUserId();
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', userId)
    .is('read_at', null)
    .is('archived_at', null);

  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId)
    .eq('recipient_id', userId)
    .is('read_at', null);

  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead(): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', userId)
    .is('read_at', null)
    .is('archived_at', null);

  if (error) throw new Error(error.message);
}

export async function archiveAllNotifications(): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from('notifications')
    .update({
      archived_at: now,
      read_at: now,
    })
    .eq('recipient_id', userId)
    .is('archived_at', null);

  if (error) throw new Error(error.message);
}

export async function archiveNotification(notificationId: string): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const { error } = await supabase
    .from('notifications')
    .update({
      archived_at: new Date().toISOString(),
      read_at: new Date().toISOString(),
    })
    .eq('id', notificationId)
    .eq('recipient_id', userId);

  if (error) throw new Error(error.message);
}

export function subscribeToNotifications(
  userId: string,
  onChange: () => void
): () => void {
  // fresh channel name stops supabase from reusing a subscribed one on remount
  const channelName = `moodi-notifications-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_id=eq.${userId}`,
      },
      onChange
    )
    .subscribe();

  return () => {
    // drop listener when screen closes
    void supabase.removeChannel(channel);
  };
}

export async function getNotificationPreferences(): Promise<MoodiNotificationPreferences> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('in_app_enabled, task_reminders_enabled, push_enabled, quiet_hours_start, quiet_hours_end')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return {
    in_app_enabled: data?.in_app_enabled ?? true,
    task_reminders_enabled: data?.task_reminders_enabled ?? true,
    push_enabled: data?.push_enabled ?? false,
    quiet_hours_start: data?.quiet_hours_start ?? null,
    quiet_hours_end: data?.quiet_hours_end ?? null,
  };
}

export async function saveNotificationPreferences(
  preferences: Partial<MoodiNotificationPreferences>
): Promise<MoodiNotificationPreferences> {
  const userId = await getAuthenticatedUserId();
  const current = await getNotificationPreferences();
  const next = { ...current, ...preferences };
  const { error } = await supabase
    .from('notification_preferences')
    .upsert(
      { user_id: userId, ...next, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );

  if (error) throw new Error(error.message);
  return next;
}

export async function saveProgressPhotoReference(input: {
  taskId?: string | null;
  sessionId: string;
  milestone: number;
  storagePath: string;
}): Promise<ProgressPhotoRecord> {
  const userId = await getAuthenticatedUserId();
  if (!input.storagePath.startsWith(`${userId}/`)) {
    throw new Error('Photo path does not belong to the signed-in account.');
  }

  const { data, error } = await supabase
    .from('task_progress_photos')
    .upsert(
      {
        owner_id: userId,
        task_id: input.taskId ?? null,
        session_id: input.sessionId,
        milestone: input.milestone,
        storage_path: input.storagePath,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'owner_id,session_id,milestone' }
    )
    .select('id, owner_id, task_id, session_id, milestone, storage_path, created_at')
    .single();

  if (error) throw error;
  return data as ProgressPhotoRecord;
}

export async function listProgressPhotoReferences(
  sessionId: string,
  taskId?: string | null
): Promise<ProgressPhotoRecord[]> {
  const userId = await getAuthenticatedUserId();
  let query = supabase
    .from('task_progress_photos')
    .select('id, owner_id, task_id, session_id, milestone, storage_path, created_at')
    .eq('owner_id', userId)
    .eq('session_id', sessionId);

  query = taskId ? query.eq('task_id', taskId) : query.is('task_id', null);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as ProgressPhotoRecord[];
}

export async function listSharedProgressPhotos(): Promise<SharedProgressPhoto[]> {
  const userId = await getAuthenticatedUserId();
  const { data: photos, error: photoError } = await supabase
    .from('task_progress_photos')
    .select('id, owner_id, task_id, session_id, milestone, storage_path, created_at')
    .not('task_id', 'is', null)
    .order('created_at', { ascending: false })
    .limit(100);
  if (photoError) throw new Error(photoError.message);
  if (!photos?.length) return [];

  const taskIds = [...new Set(photos.map((photo) => photo.task_id).filter(Boolean))] as string[];
  const photoIds = photos.map((photo) => photo.id);
  const [tasksResult, acknowledgmentsResult] = await Promise.all([
    supabase.from('tasks').select('id, title').in('id', taskIds),
    supabase
      .from('progress_acknowledgments')
      .select('photo_id')
      .eq('parent_id', userId)
      .in('photo_id', photoIds),
  ]);
  if (tasksResult.error) throw new Error(tasksResult.error.message);
  if (acknowledgmentsResult.error) throw new Error(acknowledgmentsResult.error.message);

  const taskTitles = new Map((tasksResult.data ?? []).map((task) => [task.id, task.title]));
  const acknowledgedIds = new Set(
    (acknowledgmentsResult.data ?? []).map((row) => row.photo_id)
  );
  return photos.map((photo) => ({
    ...(photo as ProgressPhotoRecord),
    task_title: taskTitles.get(photo.task_id ?? '') ?? 'Task progress',
    acknowledged_by_me: acknowledgedIds.has(photo.id),
  }));
}

export async function acknowledgeProgressPhoto(photoId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('acknowledge_progress_photo', {
    p_photo_id: photoId,
  });
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function createFamilyInvite(): Promise<string> {
  const { data, error } = await supabase.rpc('create_family_invite');
  if (error) throw new Error(error.message);
  if (typeof data !== 'string') throw new Error('The invite code could not be created.');
  return data;
}

export async function acceptFamilyInvite(code: string): Promise<string> {
  const { data, error } = await supabase.rpc('accept_family_invite', {
    p_code: code.trim(),
  });
  if (error) throw new Error(error.message);
  if (typeof data !== 'string') throw new Error('The family link could not be created.');
  return data;
}

export async function listFamilyLinks(): Promise<FamilyLink[]> {
  const userId = await getAuthenticatedUserId();
  const { data, error } = await supabase
    .from('family_links')
    .select('parent_id, child_id, connected_child_id, share_progress')
    .or(`parent_id.eq.${userId},child_id.eq.${userId}`);
  if (error) throw new Error(error.message);

  const links = (data ?? []) as FamilyLink[];
  const parentIds = [...new Set(links.map((l) => l.parent_id))];
  if (parentIds.length === 0) return links;

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, display_name')
    .in('id', parentIds);

  const nameById = new Map<string, string>();
  for (const profile of profiles ?? []) {
    if (profile.id && profile.display_name) {
      nameById.set(profile.id, profile.display_name);
    }
  }

  return links.map((link) => ({
    ...link,
    parent_display_name: nameById.get(link.parent_id) ?? null,
  }));
}

export async function setFamilyPhotoSharing(
  parentId: string,
  enabled: boolean
): Promise<void> {
  const { error } = await supabase.rpc('set_family_photo_sharing', {
    p_parent_id: parentId,
    p_enabled: enabled,
  });
  if (error) throw new Error(error.message);
}

export function getCurrentLocalReminderIds(): Promise<string[]> {
  return getAuthenticatedUserId().then(readLocalReminderIds);
}

export async function cancelLocalTaskReminders(userId: string): Promise<void> {
  const scheduledIds = await readLocalReminderIds(userId);
  if (Platform.OS !== 'web') {
    for (const id of scheduledIds) {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  }
  await AsyncStorage.removeItem(reminderStorageKey(userId));
}

export async function syncLocalTaskReminders(
  tasks: Array<{
    id: string;
    title: string;
    targetDate: string;
    targetTime?: string;
    progress: string;
  }>,
  enabled: boolean
): Promise<void> {
  const userId = await getAuthenticatedUserId();
  const storageKey = reminderStorageKey(userId);
  const scheduledIds = await readLocalReminderIds(userId);

  if (enabled && Platform.OS !== 'web') {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Notification permission was not granted.');
    }
  }

  for (const id of scheduledIds) {
    if (Platform.OS !== 'web') {
      await Notifications.cancelScheduledNotificationAsync(id);
    }
  }

  const { error: disableError } = await supabase
    .from('task_reminders')
    .update({ enabled: false, updated_at: new Date().toISOString() })
    .eq('owner_id', userId)
    .eq('enabled', true);
  if (disableError) throw new Error(disableError.message);

  if (!enabled) {
    await AsyncStorage.removeItem(storageKey);
    return;
  }

  const nextIds: string[] = [];
  try {
    for (const task of tasks) {
      if (task.progress === 'completed' || task.progress === 'pending-review') continue;
      const due = new Date(`${task.targetDate}T${parseTaskTime(task.targetTime)}`);
      if (Number.isNaN(due.getTime()) || due.getTime() <= Date.now()) continue;

      if (Platform.OS !== 'web') {
        const id = await Notifications.scheduleNotificationAsync({
          content: {
            title: 'A gentle Moodi reminder',
            body: `When youâ€™re ready, ${task.title} is coming up.`,
            data: { taskId: task.id },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: due,
          },
        });
        nextIds.push(id);
      }

      const { error } = await supabase
        .from('task_reminders')
        .upsert(
          {
            owner_id: userId,
            task_id: task.id,
            scheduled_at: due.toISOString(),
            repeat_rule: 'none',
            enabled: true,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'owner_id,task_id,repeat_rule' }
        );
      if (error) throw new Error(error.message);
    }
    await AsyncStorage.setItem(storageKey, JSON.stringify(nextIds));
  } catch (error) {
    for (const id of nextIds) {
      if (Platform.OS !== 'web') {
        await Notifications.cancelScheduledNotificationAsync(id);
      }
    }
    await AsyncStorage.removeItem(storageKey);
    throw error;
  }
}

function parseTaskTime(targetTime?: string): string {
  if (!targetTime) return '23:59:00';
  const match = targetTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return '23:59:00';
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
}

