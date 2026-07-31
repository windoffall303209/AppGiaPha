import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../components/AppText';
import { AppButton } from '../components/AppButton';
import { EventCard } from '../components/EventCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { ActivityTab, Album, Article, FamilyEvent } from '../types';
import { occursOnDate } from '../utils/calendar';

interface ActivitiesScreenProps {
  onOpenEvent: (event: FamilyEvent) => void;
  onOpenArticle: (article: Article) => void;
  onOpenAlbum: (album: Album) => void;
  onCreate: (kind: ActivityTab) => void;
  onOpenCalendar: () => void;
}

export function ActivitiesScreen({
  onOpenEvent,
  onOpenArticle,
  onOpenAlbum,
  onCreate,
  onOpenCalendar,
}: ActivitiesScreenProps) {
  const { albums, articles, events, canAddMember } = useApp();
  const [activeTab, setActiveTab] = useState<ActivityTab>('events');
  const [query, setQuery] = useState('');
  const normalizedQuery = query.trim().toLocaleLowerCase('vi');
  const filteredEvents = useMemo(
    () =>
      events.filter(
        (event) =>
          event.title.toLocaleLowerCase('vi').includes(normalizedQuery) ||
          event.location.toLocaleLowerCase('vi').includes(normalizedQuery),
      ),
    [events, normalizedQuery],
  );
  const filteredArticles = useMemo(
    () =>
      articles.filter(
        (article) =>
          article.title.toLocaleLowerCase('vi').includes(normalizedQuery) ||
          article.category.toLocaleLowerCase('vi').includes(normalizedQuery),
      ),
    [articles, normalizedQuery],
  );
  const filteredAlbums = useMemo(
    () =>
      albums.filter((album) =>
        album.title.toLocaleLowerCase('vi').includes(normalizedQuery),
      ),
    [albums, normalizedQuery],
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={activeTab === 'events' ? 'Lịch' : canAddMember ? 'Tạo' : undefined}
        onAction={
          activeTab === 'events'
            ? onOpenCalendar
            : canAddMember ? () => onCreate(activeTab) : undefined
        }
        title="Hoạt động"
      />
      <View style={styles.tabs}>
        <SegmentedTabs
          onChange={setActiveTab}
          segments={[
            { key: 'events', label: 'Sự kiện' },
            { key: 'articles', label: 'Tin tức' },
            { key: 'albums', label: 'Thư viện' },
          ]}
          value={activeTab}
        />
      </View>
      <View style={styles.search}>
        <Ionicons color={colors.textSecondary} name="search" size={20} />
        <TextInput
          onChangeText={setQuery}
          placeholder={
            activeTab === 'events'
              ? 'Tìm sự kiện hoặc địa điểm'
              : activeTab === 'articles'
                ? 'Tìm bài viết hoặc chuyên mục'
                : 'Tìm album'
          }
          placeholderTextColor={colors.textSecondary}
          style={styles.searchInput}
          value={query}
        />
        {query ? (
          <Pressable accessibilityLabel="Xóa tìm kiếm" onPress={() => setQuery('')}>
            <Ionicons color={colors.textSecondary} name="close-circle" size={20} />
          </Pressable>
        ) : null}
      </View>

      {activeTab === 'events' ? (
        <EventList canCreate={canAddMember} events={filteredEvents} onCreate={() => onCreate('events')} onOpen={onOpenEvent} />
      ) : activeTab === 'articles' ? (
        <ArticleList articles={canAddMember ? filteredArticles : filteredArticles.filter((article) => article.status === 'PUBLISHED')} onOpen={onOpenArticle} />
      ) : (
        <AlbumList albums={filteredAlbums} onOpen={onOpenAlbum} />
      )}
    </View>
  );
}

function EventList({
  events: visibleEvents,
  onOpen,
  onCreate,
  canCreate,
}: {
  events: FamilyEvent[];
  onOpen: (event: FamilyEvent) => void;
  onCreate: () => void;
  canCreate: boolean;
}) {
  const todayDate = new Date();
  const today = todayDate.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });
  const todayEvents = visibleEvents.filter((event) => !event.cancelled && occursOnDate(event, todayDate));
  const nextThirtyDays = visibleEvents.filter((event) => Array.from({ length: 30 }, (_, index) => {
    const date = new Date(todayDate);
    date.setDate(todayDate.getDate() + index);
    return !event.cancelled && occursOnDate(event, date);
  }).some(Boolean));
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {canCreate ? <AppButton icon="add-outline" label="Tạo sự kiện" onPress={onCreate} variant="outline" /> : null}
      <View style={styles.today}>
        <View style={styles.todayCopy}>
          <AppText color={colors.goldSoft} variant="label">
            HÔM NAY · {today}
          </AppText>
          <AppText color={colors.inverse} variant="bodyMedium">
            {todayEvents.length ? `${todayEvents.length} sự kiện diễn ra hôm nay` : 'Không có sự kiện nào hôm nay'}
          </AppText>
        </View>
        <Ionicons color={colors.goldSoft} name="sunny-outline" size={29} />
      </View>

      <AppText variant="heading2">30 ngày tới</AppText>
      <View style={styles.list}>
        {nextThirtyDays.map((event) => (
          <EventCard
            event={event}
            key={event.id}
            onPress={() => onOpen(event)}
          />
        ))}
      </View>
      {!nextThirtyDays.length ? <EmptyContent label="Không có sự kiện trong 30 ngày tới" /> : null}
    </ScrollView>
  );
}

function ArticleList({
  articles: visibleArticles,
  onOpen,
}: {
  articles: Article[];
  onOpen: (article: Article) => void;
}) {
  const featuredArticle = visibleArticles[0];
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {featuredArticle ? <View style={styles.featuredArticle}>
        <View style={styles.featuredMark}>
          <Ionicons color={colors.goldSoft} name="newspaper-outline" size={28} />
        </View>
        <AppText color={colors.goldSoft} variant="label">
          BÀI VIẾT MỚI
        </AppText>
        <AppText color={colors.inverse} variant="heading1">
          {featuredArticle.title}
        </AppText>
        <AppText color={colors.goldSoft}>{featuredArticle.summary}</AppText>
        <Pressable onPress={() => onOpen(featuredArticle)} style={styles.readMore}>
          <AppText color={colors.brand} variant="label">
            Đọc bài viết
          </AppText>
        </Pressable>
      </View> : null}

      <AppText variant="heading2">Tất cả bài viết</AppText>
      <View style={styles.list}>
        {visibleArticles.slice(1).map((article) => (
          <Pressable
            key={article.id}
            onPress={() => onOpen(article)}
            style={({ pressed }) => [styles.article, pressed && styles.pressed]}
          >
            <View style={styles.articleIcon}>
              <Ionicons color={colors.brand} name="document-text-outline" size={23} />
            </View>
            <View style={styles.articleCopy}>
              <AppText variant="title">{article.title}</AppText>
              <AppText color={colors.textSecondary} numberOfLines={2} variant="caption">
                {article.summary}
              </AppText>
              <AppText color={colors.brand} variant="caption">
                {article.category} · {article.publishedAt}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
      {!visibleArticles.length ? <EmptyContent label="Không tìm thấy bài viết" /> : null}
    </ScrollView>
  );
}

function AlbumList({
  albums: visibleAlbums,
  onOpen,
}: {
  albums: Album[];
  onOpen: (album: Album) => void;
}) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.albumIntro}>
        <Ionicons color={colors.gold} name="images-outline" size={28} />
        <View style={styles.albumIntroCopy}>
          <AppText variant="heading2">Khoảnh khắc dòng họ</AppText>
          <AppText color={colors.textSecondary}>
            Ảnh và video được lưu theo từng album, sự kiện.
          </AppText>
        </View>
      </View>
      <View style={styles.albumGrid}>
        {visibleAlbums.map((album) => (
          <Pressable
            key={album.id}
            onPress={() => onOpen(album)}
            style={({ pressed }) => [styles.album, pressed && styles.pressed]}
          >
            <View style={[styles.albumCover, { backgroundColor: album.accent }]}>
              <Ionicons color={colors.inverse} name="images" size={32} />
              <View style={styles.albumCount}>
                <AppText color={colors.inverse} variant="caption">
                  {album.itemCount}
                </AppText>
              </View>
            </View>
            <AppText numberOfLines={1} variant="title">
              {album.title}
            </AppText>
            <AppText color={colors.textSecondary} numberOfLines={2} variant="caption">
              {album.description}
            </AppText>
          </Pressable>
        ))}
      </View>
      {!visibleAlbums.length ? <EmptyContent label="Không tìm thấy album" /> : null}
    </ScrollView>
  );
}

function EmptyContent({ label }: { label: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons color={colors.gold} name="search-outline" size={38} />
      <AppText variant="title">{label}</AppText>
      <AppText color={colors.textSecondary}>Hãy thử một từ khóa khác.</AppText>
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
  search: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    height: 48,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  content: {
    gap: spacing.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  today: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.lg,
    flexDirection: 'row',
    minHeight: 82,
    paddingHorizontal: spacing.lg,
  },
  todayCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  featuredArticle: {
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    gap: spacing.sm,
    padding: spacing.xl,
  },
  featuredMark: {
    alignItems: 'center',
    backgroundColor: colors.brandDark,
    borderRadius: radii.md,
    height: 52,
    justifyContent: 'center',
    marginBottom: spacing.sm,
    width: 52,
  },
  readMore: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.round,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  article: {
    alignItems: 'flex-start',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  articleIcon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  articleCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  albumIntro: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  albumIntroCopy: {
    flex: 1,
  },
  albumGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  album: {
    gap: spacing.xs,
    width: '47.8%',
  },
  albumCover: {
    alignItems: 'center',
    aspectRatio: 1.35,
    borderRadius: radii.lg,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    position: 'relative',
  },
  albumCount: {
    backgroundColor: 'rgba(36, 27, 24, 0.55)',
    borderRadius: radii.round,
    bottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    position: 'absolute',
    right: spacing.sm,
  },
  pressed: {
    opacity: 0.75,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 60,
  },
});
