import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { supabase } from '@/lib/supabase';
import {
  archiveAllNotifications,
  archiveNotification,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  MoodiNotification,
  subscribeToNotifications,
} from '@/lib/notifications';
import { MOODI_THEME } from '@/theme/moodiTheme';

export interface NotificationBellTriggerProps {
  onPress: () => void;
  unreadCount: number;
}

interface NotificationBellProps {
  renderTrigger?: (props: NotificationBellTriggerProps) => ReactNode;
}

export default function NotificationBell({
  renderTrigger,
}: NotificationBellProps) {
  const [visible, setVisible] = useState(false);
  const [notifications, setNotifications] = useState<MoodiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const requestNumber = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++requestNumber.current;
    setLoading(true);
    setErrorMessage('');
    try {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        throw new Error(error?.message ?? 'Sign in to view notifications.');
      }
      const requestedUserId = data.user.id;
      const [items, unread] = await Promise.all([
        listNotifications(),
        getUnreadNotificationCount(),
      ]);
      const { data: currentData } = await supabase.auth.getUser();
      if (requestId !== requestNumber.current) return;
      if (currentData.user?.id !== requestedUserId) return;
      setUserId(requestedUserId);
      setNotifications(items);
      setUnreadCount(unread);
    } catch (error) {
      if (requestId === requestNumber.current) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Notifications could not be loaded.'
        );
      }
    } finally {
      if (requestId === requestNumber.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      requestNumber.current += 1;
      setNotifications([]);
      setUnreadCount(0);
      setErrorMessage('');
      setUserId(session?.user.id ?? null);
      setVisible(false);
      if (session?.user) {
        setTimeout(() => void refresh(), 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  useEffect(() => {
    if (!userId) return;
    return subscribeToNotifications(userId, () => {
      void refresh();
    });
  }, [refresh, userId]);

  const openNotification = async (item: MoodiNotification) => {
    try {
      if (!item.read_at) {
        await markNotificationRead(item.id);
      }
      setVisible(false);
      if (
        item.kind !== 'acknowledgment' &&
        (item.photo_id || item.kind === 'task' || item.kind === 'milestone') &&
        item.actor_id &&
        item.actor_id !== userId
      ) {
        router.push('/tasks/calendar-view');
      } else if (item.task_id) {
        const { data: task } = await supabase
          .from('tasks')
          .select('title, category')
          .eq('id', item.task_id)
          .maybeSingle();
        router.push({
          pathname: '/procrastination/progress',
          params: {
            taskId: item.task_id,
            ...(task?.title ? { task: task.title } : {}),
            ...(task?.category ? { category: task.category } : {}),
            ...(item.session_id ? { sessionId: item.session_id } : {}),
          },
        });
      } else if (item.task_id) {
        router.push('/tasks/calendar-view');
      } else if (item.kind === 'pet') {
        router.push('/(tabs)/PetOasis');
      } else if (item.kind === 'focus') {
        router.push('/Moodi_focus_front_end/focus_mode');
      } else {
        router.push('/tasks/calendar-view');
      }
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'The notification could not be opened.'
      );
    }
  };

  const clearAll = async () => {
    try {
      await archiveAllNotifications();
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Notifications could not be cleared.'
      );
    }
  };

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Notifications could not be marked read.'
      );
    }
  };

  const archive = async (id: string) => {
    try {
      await archiveNotification(id);
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'The notification could not be archived.'
      );
    }
  };

  const openCenter = () => {
    setVisible(true);
    void refresh();
  };

  const defaultTrigger = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : 'Notifications'
      }
      onPress={openCenter}
      style={styles.bellButton}
    >
      <MaterialCommunityIcons
        name="bell-outline"
        size={23}
        color={MOODI_THEME.colors.textPrimary}
      />
      {unreadCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );

  return (
    <>
      {renderTrigger
        ? renderTrigger({ onPress: openCenter, unreadCount })
        : defaultTrigger}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.overlay}>
          <View style={styles.panel}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Moodi activity</Text>
                <Text style={styles.subtitle}>
                  {unreadCount ? `${unreadCount} unread` : 'You are all caught up'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close notifications"
                onPress={() => setVisible(false)}
                style={styles.closeButton}
              >
                <MaterialCommunityIcons name="close" size={22} color="#FFFFFF" />
              </Pressable>
            </View>

            {notifications.length > 0 ? (
              <View style={styles.actionsRow}>
                {unreadCount > 0 ? (
                  <Pressable onPress={() => void markAllRead()} style={styles.markAllButton}>
                    <Text style={styles.markAllText}>Mark all as read</Text>
                  </Pressable>
                ) : (
                  <View />
                )}
                <Pressable onPress={clearAll} style={styles.markAllButton}>
                  <Text style={styles.clearAllText}>Clear all</Text>
                </Pressable>
              </View>
            ) : null}

            {loading ? (
              <ActivityIndicator color={MOODI_THEME.colors.gold} style={styles.loader} />
            ) : null}
            {errorMessage ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {errorMessage}
              </Text>
            ) : null}

            <ScrollView contentContainerStyle={styles.list}>
              {!loading && !errorMessage && notifications.length === 0 ? (
                <Text style={styles.empty}>You are all caught up.</Text>
              ) : null}
              {notifications.map((item) => (
                <View
                  key={item.id}
                  style={[styles.notification, !item.read_at && styles.unread]}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void openNotification(item)}
                    style={styles.notificationBody}
                  >
                    <View style={styles.notificationHeading}>
                      <Text style={styles.notificationTitle}>{item.title}</Text>
                      {!item.read_at ? <View style={styles.unreadDot} /> : null}
                    </View>
                    <Text style={styles.message}>{item.body}</Text>
                    <Text style={styles.timestamp}>
                      {new Date(item.created_at).toLocaleString()}
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Archive notification"
                    onPress={() => void archive(item.id)}
                    style={styles.archiveButton}
                  >
                    <MaterialCommunityIcons
                      name="archive-outline"
                      size={18}
                      color={MOODI_THEME.colors.textSecondary}
                    />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MOODI_THEME.colors.gold,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.bgDeep,
  },
  badgeText: { color: '#35145E', fontSize: 10, fontWeight: '800' },
  overlay: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 70,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(16, 5, 32, 0.72)',
  },
  panel: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '82%',
    borderRadius: 22,
    padding: 18,
    backgroundColor: '#35145E',
    borderColor: 'rgba(245, 196, 81, 0.55)',
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  subtitle: { color: '#D9C5F1', fontSize: 12, marginTop: 3 },
  closeButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  markAllButton: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 4 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  markAllText: { color: MOODI_THEME.colors.gold, fontSize: 12, fontWeight: '700' },
  clearAllText: { color: '#D9C5F1', fontSize: 12, fontWeight: '700' },
  loader: { marginVertical: 18 },
  error: { color: '#FFC2C2', paddingVertical: 10 },
  list: { gap: 8, paddingBottom: 6 },
  empty: { color: '#E4D7F2', textAlign: 'center', paddingVertical: 28 },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    padding: 12,
  },
  unread: { borderWidth: 1, borderColor: 'rgba(245,196,81,0.55)' },
  notificationBody: { flex: 1, paddingRight: 8 },
  notificationHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  notificationTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: MOODI_THEME.colors.gold },
  message: { color: '#E4D7F2', fontSize: 12, marginTop: 4, lineHeight: 17 },
  timestamp: { color: '#C6B3DB', fontSize: 10, marginTop: 7 },
  archiveButton: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
});
