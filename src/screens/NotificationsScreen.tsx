import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { AppNotification } from '../types';

type NotificationFilter = 'all' | 'unread' | 'system';

const notificationIcons: Record<
  AppNotification['type'],
  React.ComponentProps<typeof Ionicons>['name']
> = {
  link: 'git-compare-outline',
  event: 'calendar-outline',
  article: 'newspaper-outline',
  member: 'person-outline',
};

export function NotificationsScreen() {
  const {
    markAllNotificationsRead,
    markNotificationRead,
    notifications,
    unreadCount,
  } = useApp();
  const [filter, setFilter] = useState<NotificationFilter>('all');

  const filteredNotifications = useMemo(
    () =>
      notifications.filter(
        (notification) =>
          filter === 'all' ||
          (filter === 'unread' && notification.unread) ||
          (filter === 'system' &&
            (notification.type === 'event' || notification.type === 'member')),
      ),
    [filter, notifications],
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={unreadCount ? 'Đọc tất cả' : undefined}
        onAction={
          unreadCount ? () => void markAllNotificationsRead() : undefined
        }
        title="Thông báo"
      />
      <View style={styles.tabs}>
        <SegmentedTabs
          onChange={setFilter}
          segments={[
            { key: 'all', label: 'Tất cả' },
            { key: 'unread', label: `Chưa đọc${unreadCount ? ` (${unreadCount})` : ''}` },
            { key: 'system', label: 'Hệ thống' },
          ]}
          value={filter}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText color={colors.textSecondary} variant="label">
          {filter === 'unread' ? 'Cần xem' : 'Gần đây'}
        </AppText>
        <View style={styles.list}>
          {filteredNotifications.map((notification) => (
            <Pressable
              key={notification.id}
              onPress={() => void markNotificationRead(notification.id)}
              style={({ pressed }) => [
                styles.notification,
                notification.unread && styles.notificationUnread,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.icon,
                  !notification.unread && styles.iconRead,
                ]}
              >
                <Ionicons
                  color={colors.brand}
                  name={notificationIcons[notification.type]}
                  size={21}
                />
              </View>
              <View style={styles.copy}>
                <View style={styles.notificationHeading}>
                  <AppText variant="bodyMedium">{notification.title}</AppText>
                  {notification.unread ? <View style={styles.unreadDot} /> : null}
                </View>
                <AppText color={colors.textSecondary} variant="caption">
                  {notification.message}
                </AppText>
                <AppText
                  color={notification.unread ? colors.brand : colors.textSecondary}
                  variant="caption"
                >
                  {notification.time}
                </AppText>
              </View>
            </Pressable>
          ))}
        </View>

        {filteredNotifications.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons color={colors.gold} name="checkmark-circle-outline" size={42} />
            <AppText variant="title">Bạn đã xem hết thông báo</AppText>
            <AppText color={colors.textSecondary} style={styles.emptyCopy}>
              Thông báo mới về gia phả và hoạt động sẽ xuất hiện tại đây.
            </AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  tabs: {
    backgroundColor: colors.surface,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  list: {
    gap: spacing.md,
  },
  notification: {
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 104,
    padding: spacing.md,
  },
  notificationUnread: {
    backgroundColor: colors.raised,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  iconRead: {
    backgroundColor: colors.muted,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
  },
  notificationHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  unreadDot: {
    backgroundColor: colors.brand,
    borderRadius: radii.round,
    height: 8,
    width: 8,
  },
  pressed: {
    opacity: 0.72,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingTop: 80,
  },
  emptyCopy: {
    textAlign: 'center',
  },
});

