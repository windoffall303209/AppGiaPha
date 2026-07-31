import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { EventCard } from '../components/EventCard';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { MainTab } from '../types';

interface HomeScreenProps {
  onNavigate: (tab: MainTab) => void;
}

export function HomeScreen({ onNavigate }: HomeScreenProps) {
  const { activeFamily, articles, currentProfile, currentUsername, events, familyMembers, unreadCount } = useApp();
  const nextEvent = events.find((event) => !event.cancelled && event.status !== 'COMPLETED') ?? events.find((event) => !event.cancelled) ?? events[0];
  const latestArticle = articles.find((article) => article.status === 'PUBLISHED') ?? articles[0];
  const generationCount = new Set(familyMembers.map((member) => member.generation)).size;
  const branchCount = new Set(familyMembers.map((member) => member.branch.trim()).filter(Boolean)).size;
  const displayName = currentProfile.fullName || currentUsername;
  const initials = displayName
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      style={styles.container}
    >
      <View style={styles.header}>
        <Avatar
          imageUrl={currentProfile.avatarUrl}
          initials={initials || 'TV'}
          size={42}
        />
        <View style={styles.greeting}>
          <AppText color={colors.textSecondary} variant="caption">
            Xin chào,
          </AppText>
          <AppText variant="title">{displayName}</AppText>
        </View>
        <Pressable
          accessibilityLabel="Mở thông báo"
          onPress={() => onNavigate('notifications')}
          style={styles.notificationButton}
        >
          <Ionicons color={colors.brand} name="notifications-outline" size={21} />
          {unreadCount ? <View style={styles.notificationDot} /> : null}
        </Pressable>
      </View>

      <View style={styles.summary}>
        {activeFamily?.dashboardImageUrl ? <Image source={{ uri: activeFamily.dashboardImageUrl }} style={styles.summaryImage} /> : null}
        <View style={styles.summaryOverlay} />
        <AppText color={colors.goldSoft} variant="label">
          {activeFamily?.name?.toUpperCase() ?? 'GIA PHẢ VIỆT'}
        </AppText>
        <AppText color={colors.inverse} variant="heading1">
          {activeFamily?.dashboardTitle || activeFamily?.name || 'Chưa chọn gia phả'}
        </AppText>
        <AppText color={colors.goldSoft} variant="caption">
          {activeFamily?.dashboardMessage || (activeFamily ? `${activeFamily.origin || 'Chưa cập nhật quê quán'}${activeFamily.foundedYear ? ` · Lập phả năm ${activeFamily.foundedYear}` : ''}` : 'Hãy liên kết với một gia phả để bắt đầu')}
        </AppText>
        <View style={styles.summaryDivider} />
        <View style={styles.stats}>
          {[
            [String(familyMembers.length), 'Thành viên'],
            [String(generationCount), 'Thế hệ'],
            [String(branchCount), 'Chi nhánh'],
          ].map(([value, label]) => (
            <View key={label} style={styles.stat}>
              <AppText color={colors.inverse} variant="heading2">
                {value}
              </AppText>
              <AppText color={colors.goldSoft} variant="caption">
                {label}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {activeFamily?.marqueeMessage ? <View style={styles.marquee}>
        <Ionicons color={colors.brand} name="megaphone-outline" size={20} />
        <AppText color={colors.brand} style={styles.marqueeText} variant="caption">{activeFamily.marqueeMessage}</AppText>
      </View> : null}

      <View style={styles.section}>
        <AppText variant="heading2">Truy cập nhanh</AppText>
        <View style={styles.quickActions}>
          <QuickAction
            icon="git-network-outline"
            label="Xem phả đồ"
            onPress={() => onNavigate('family')}
          />
          <QuickAction
            icon="people-outline"
            label="Thành viên"
            onPress={() => onNavigate('family')}
          />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <AppText variant="heading2">Sắp diễn ra</AppText>
          <Pressable onPress={() => onNavigate('activities')}>
            <AppText color={colors.brand} variant="label">
              Xem lịch
            </AppText>
          </Pressable>
        </View>
        {nextEvent ? <EventCard event={nextEvent} onPress={() => onNavigate('activities')} /> : <EmptyActivity label="Chưa có sự kiện sắp tới" />}
      </View>

      <View style={styles.section}>
        <AppText variant="heading2">Tin mới</AppText>
        {latestArticle ? <Pressable
          onPress={() => onNavigate('activities')}
          style={({ pressed }) => [styles.article, pressed && styles.pressed]}
        >
          <View style={styles.articleMark}>
            <AppText color={colors.goldSoft} variant="label">
              TIN
            </AppText>
          </View>
          <View style={styles.articleContent}>
            <AppText numberOfLines={1} variant="bodyMedium">
              {latestArticle.title}
            </AppText>
            <AppText color={colors.textSecondary} variant="caption">
              {latestArticle.publishedAt} · Nội bộ
            </AppText>
          </View>
          <Ionicons color={colors.textSecondary} name="chevron-forward" size={19} />
        </Pressable> : <EmptyActivity label="Chưa có bài viết được xuất bản" />}
      </View>
    </ScrollView>
  );
}

function EmptyActivity({ label }: { label: string }) {
  return <View style={styles.emptyActivity}><Ionicons color={colors.gold} name="calendar-outline" size={24} /><AppText color={colors.textSecondary}>{label}</AppText></View>;
}

interface QuickActionProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}

function QuickAction({ icon, label, onPress }: QuickActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
    >
      <View style={styles.quickIcon}>
        <Ionicons color={colors.brand} name={icon} size={17.6} />
      </View>
      <AppText style={styles.quickLabel} variant="bodyMedium">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    minHeight: 70,
    paddingHorizontal: spacing.xl,
  },
  greeting: {
    flex: 1,
    marginLeft: spacing.md,
  },
  notificationButton: {
    alignItems: 'center',
    backgroundColor: colors.muted,
    borderRadius: radii.round,
    height: 44,
    justifyContent: 'center',
    position: 'relative',
    width: 44,
  },
  notificationDot: {
    backgroundColor: colors.error,
    borderColor: colors.surface,
    borderRadius: radii.round,
    borderWidth: 2,
    height: 10,
    position: 'absolute',
    right: 2,
    top: 2,
    width: 10,
  },
  summary: {
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    gap: spacing.xs,
    marginHorizontal: spacing.lg,
    padding: spacing.xl,
    overflow: 'hidden',
  },
  summaryImage: { height: '100%', left: 0, opacity: 0.3, position: 'absolute', top: 0, width: '100%' },
  summaryOverlay: { backgroundColor: colors.brand, height: '100%', left: 0, opacity: 0.55, position: 'absolute', top: 0, width: '100%' },
  summaryDivider: {
    backgroundColor: colors.gold,
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.md,
    opacity: 0.55,
  },
  marquee: { alignItems: 'center', backgroundColor: colors.goldSoft, borderRadius: radii.md, flexDirection: 'row', gap: spacing.sm, marginHorizontal: spacing.lg, padding: spacing.md },
  marqueeText: { flex: 1 },
  stats: {
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
  },
  section: {
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  emptyActivity: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickAction: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flex: 1,
    flexDirection: 'row',
    gap: spacing.xs,
    minHeight: 76,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.md,
  },
  quickIcon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: 11.2,
    height: 38.4,
    justifyContent: 'center',
    width: 38.4,
  },
  quickLabel: {
    flexShrink: 1,
  },
  article: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 72,
    padding: spacing.sm,
  },
  articleMark: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.md,
    height: 54,
    justifyContent: 'center',
    width: 72,
  },
  articleContent: {
    flex: 1,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
});
