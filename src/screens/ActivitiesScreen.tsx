import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { EventCard } from '../components/EventCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { albums, articles, events } from '../data/mockData';
import { colors, radii, spacing } from '../theme/tokens';
import { ActivityTab, Article } from '../types';

export function ActivitiesScreen() {
  const [activeTab, setActiveTab] = useState<ActivityTab>('events');

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={activeTab === 'events' ? 'Lịch tháng' : undefined}
        onAction={
          activeTab === 'events'
            ? () => Alert.alert('Lịch tháng', 'Chế độ lịch tháng sẽ đồng bộ với lịch âm.')
            : undefined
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

      {activeTab === 'events' ? (
        <EventList />
      ) : activeTab === 'articles' ? (
        <ArticleList />
      ) : (
        <AlbumList />
      )}
    </View>
  );
}

function EventList() {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.today}>
        <View style={styles.todayCopy}>
          <AppText color={colors.goldSoft} variant="label">
            HÔM NAY · 24 THÁNG 7
          </AppText>
          <AppText color={colors.inverse} variant="bodyMedium">
            Không có sự kiện nào hôm nay
          </AppText>
        </View>
        <Ionicons color={colors.goldSoft} name="sunny-outline" size={29} />
      </View>

      <AppText variant="heading2">30 ngày tới</AppText>
      <View style={styles.list}>
        {events.map((event) => (
          <EventCard
            event={event}
            key={event.id}
            onPress={() =>
              Alert.alert(
                event.title,
                `${event.dateLabel}, ${event.time}\n${event.location}\n\n${event.description}`,
              )
            }
          />
        ))}
      </View>
    </ScrollView>
  );
}

function ArticleList() {
  const openArticle = (article: Article) => {
    Alert.alert(article.title, `${article.summary}\n\nChuyên mục: ${article.category}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.featuredArticle}>
        <View style={styles.featuredMark}>
          <Ionicons color={colors.goldSoft} name="newspaper-outline" size={28} />
        </View>
        <AppText color={colors.goldSoft} variant="label">
          BÀI VIẾT MỚI
        </AppText>
        <AppText color={colors.inverse} variant="heading1">
          {articles[0].title}
        </AppText>
        <AppText color={colors.goldSoft}>{articles[0].summary}</AppText>
        <Pressable onPress={() => openArticle(articles[0])} style={styles.readMore}>
          <AppText color={colors.brand} variant="label">
            Đọc bài viết
          </AppText>
        </Pressable>
      </View>

      <AppText variant="heading2">Tất cả bài viết</AppText>
      <View style={styles.list}>
        {articles.slice(1).map((article) => (
          <Pressable
            key={article.id}
            onPress={() => openArticle(article)}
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
    </ScrollView>
  );
}

function AlbumList() {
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
        {albums.map((album) => (
          <Pressable
            key={album.id}
            onPress={() =>
              Alert.alert(
                album.title,
                `${album.description}\n${album.itemCount} ảnh và video.`,
              )
            }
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
    </ScrollView>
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
});

