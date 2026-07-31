import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  View,
} from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useImageUpload } from '../hooks/useImageUpload';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { Album, Article, FamilyEvent, MediaAsset } from '../types';

export type ActivitySelection =
  | { kind: 'event'; item: FamilyEvent }
  | { kind: 'article'; item: Article }
  | { kind: 'album'; item: Album };

interface ActivityDetailScreenProps {
  selection: ActivitySelection;
  onBack: () => void;
  onEdit?: (selection: ActivitySelection) => void;
}

export function ActivityDetailScreen({
  selection,
  onBack,
  onEdit,
}: ActivityDetailScreenProps) {
  const { canAddMember } = useApp();
  if (selection.kind === 'event') {
    return <EventDetail event={selection.item} onBack={onBack} onEdit={canAddMember && onEdit ? () => onEdit(selection) : undefined} />;
  }
  if (selection.kind === 'article') {
    return <ArticleDetail article={selection.item} onBack={onBack} onEdit={canAddMember && onEdit ? () => onEdit(selection) : undefined} />;
  }
  return <AlbumDetail album={selection.item} onBack={onBack} onEdit={canAddMember && onEdit ? () => onEdit(selection) : undefined} />;
}

function EventDetail({ event, onBack, onEdit }: { event: FamilyEvent; onBack: () => void; onEdit?: () => void }) {
  return (
    <View style={styles.container}>
      <ScreenHeader actionLabel={onEdit ? 'Sửa' : undefined} onAction={onEdit} onBack={onBack} title="Chi tiết sự kiện" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.eventHero}>
          <View style={styles.dateBlock}>
            <AppText color={colors.brand} variant="display">
              {event.day}
            </AppText>
            <AppText color={colors.brand} variant="label">
              {event.month}
            </AppText>
          </View>
          <View style={styles.heroCopy}>
            <AppText color={colors.inverse} variant="heading1">
              {event.title}
            </AppText>
            <AppText color={colors.goldSoft} variant="caption">
              {event.visibility === 'INTERNAL' ? 'Nội bộ dòng họ' : 'Công khai'}
            </AppText>
          </View>
        </View>

        <View style={styles.detailList}>
          <DetailRow icon="calendar-outline" label="Ngày" value={event.dateLabel} />
          <DetailRow icon="time-outline" label="Thời gian" value={event.time} />
          <DetailRow icon="location-outline" label="Địa điểm" value={event.location} />
        </View>

        <View style={styles.section}>
          <AppText variant="heading2">Nội dung</AppText>
          <AppText color={colors.textSecondary}>{event.description}</AppText>
        </View>

        {event.cancelled ? (
          <View style={styles.cancelled}>
            <Ionicons color={colors.error} name="alert-circle-outline" size={22} />
            <AppText color={colors.error} variant="bodyMedium">
              Sự kiện đã bị hủy
            </AppText>
          </View>
        ) : (
          <AppButton
            icon="notifications-outline"
            label="Nhắc tôi trước 1 ngày"
            onPress={() =>
              Alert.alert(
                'Đã đặt nhắc lịch',
                `Ứng dụng sẽ nhắc bạn trước sự kiện ${event.title} 1 ngày.`,
              )
            }
            variant="soft"
          />
        )}
      </ScrollView>
    </View>
  );
}

function ArticleDetail({ article, onBack, onEdit }: { article: Article; onBack: () => void; onEdit?: () => void }) {
  const shareArticle = () =>
    Share.share({
      title: article.title,
      message: `${article.title}\n\n${article.summary}`,
    });

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={onEdit ? 'Sửa' : 'Chia sẻ'}
        onAction={onEdit ?? (() => void shareArticle())}
        onBack={onBack}
        title="Bài viết"
      />
      <ScrollView contentContainerStyle={styles.articleContent}>
        <View style={styles.articleMark}>
          <Ionicons color={colors.goldSoft} name="newspaper-outline" size={34} />
          <AppText color={colors.goldSoft} variant="label">
            {article.category.toUpperCase()}
          </AppText>
        </View>
        <AppText variant="heading1">{article.title}</AppText>
        <AppText color={colors.brand} variant="caption">
          {article.publishedAt} ·{' '}
          {article.visibility === 'INTERNAL' ? 'Nội bộ' : 'Công khai'}
        </AppText>
        <AppText style={styles.lead} variant="bodyMedium">
          {article.summary}
        </AppText>
        <View style={styles.divider} />
        <AppText color={colors.textSecondary}>
          {article.content || 'Bài viết chưa có nội dung chi tiết.'}
        </AppText>
      </ScrollView>
    </View>
  );
}

function AlbumDetail({ album, onBack, onEdit }: { album: Album; onBack: () => void; onEdit?: () => void }) {
  const { activeFamily, canAddMember, refreshData } = useApp();
  const [uploadedMedia, setUploadedMedia] = useState<MediaAsset[]>([]);
  const { error: uploadError, pickAndUpload, uploading } = useImageUpload();
  const visibleItems = Math.min(album.itemCount, 12);

  const uploadMedia = async () => {
    if (!activeFamily) {
      Alert.alert('Chưa chọn gia phả', 'Hãy chọn một gia phả trước khi tải tệp.');
      return;
    }
    const uploaded = await pickAndUpload({
      allowVideo: true,
      allowsEditing: false,
      bucket: 'family-media',
      entityId: album.id,
      entityType: 'album',
      familyId: activeFamily.id,
    });
    if (uploaded) {
      setUploadedMedia((current) => [uploaded, ...current]);
      await refreshData();
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader actionLabel={onEdit ? 'Sửa' : undefined} onAction={onEdit} onBack={onBack} title="Album" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.albumHero, { backgroundColor: album.accent }]}>
          <Ionicons color={colors.inverse} name="images-outline" size={44} />
          <AppText color={colors.inverse} variant="heading1">
            {album.title}
          </AppText>
          <AppText color={colors.inverse}>{album.description}</AppText>
          <AppText color={colors.goldSoft} variant="caption">
            {album.itemCount} ảnh và video ·{' '}
            {album.visibility === 'INTERNAL' ? 'Nội bộ' : 'Công khai'}
          </AppText>
        </View>

        <View style={styles.albumHeading}>
          <AppText variant="heading2">Nội dung album</AppText>
          <AppText color={colors.textSecondary} variant="caption">
            {`${(album.media?.length ?? 0) + uploadedMedia.length} tệp thực · Hiển thị ${visibleItems}/${album.itemCount}`}
          </AppText>
        </View>
        {canAddMember ? (
          <AppButton
            icon="cloud-upload-outline"
            label="Thêm ảnh hoặc video"
            loading={uploading}
            onPress={() => void uploadMedia()}
            variant="soft"
          />
        ) : null}
        {uploadError ? (
          <AppText color={colors.error} variant="caption">
            {uploadError}
          </AppText>
        ) : null}
        <View style={styles.mediaGrid}>
          {[...(album.media ?? []), ...uploadedMedia].map((item) => (
            <Pressable
              key={item.id}
              onPress={() =>
                Alert.alert(
                  item.kind === 'video' ? 'Video đã tải lên' : 'Ảnh đã tải lên',
                  'Tệp đã được lưu trên kho lưu trữ của gia phả.',
                )
              }
              style={styles.mediaTile}
            >
              {item.kind === 'image' ? (
                <Image source={{ uri: item.publicUrl }} style={styles.mediaImage} />
              ) : (
                <View style={styles.videoTile}>
                  <Ionicons color={colors.inverse} name="play-circle" size={40} />
                </View>
              )}
            </Pressable>
          ))}
          {Array.from({ length: Math.max(0, visibleItems - (album.media?.length ?? 0) - uploadedMedia.length) }, (_, index) => (
            <Pressable
              key={index}
              onPress={() =>
                Alert.alert(
                  `Ảnh ${index + 1}`,
                  'Tệp minh họa. Ảnh thật sẽ được đồng bộ khi kết nối kho lưu trữ.',
                )
              }
              style={[
                styles.mediaTile,
                { backgroundColor: index % 2 ? colors.goldSoft : colors.muted },
              ]}
            >
              <Ionicons
                color={index % 2 ? colors.brand : colors.textSecondary}
                name={index % 4 === 3 ? 'videocam-outline' : 'image-outline'}
                size={28}
              />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

interface DetailRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}

function DetailRow({ icon, label, value }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons color={colors.brand} name={icon} size={21} />
      </View>
      <View style={styles.detailCopy}>
        <AppText color={colors.textSecondary} variant="caption">
          {label}
        </AppText>
        <AppText variant="bodyMedium">{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  eventHero: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.xl,
  },
  dateBlock: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    minWidth: 90,
    padding: spacing.md,
  },
  heroCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  detailList: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
  },
  detailRow: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 70,
  },
  detailIcon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  detailCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  section: {
    gap: spacing.md,
  },
  cancelled: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.error,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  articleContent: {
    gap: spacing.lg,
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  articleMark: {
    alignItems: 'flex-start',
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    gap: spacing.md,
    minHeight: 150,
    justifyContent: 'flex-end',
    padding: spacing.xl,
  },
  lead: {
    fontSize: 17,
    lineHeight: 26,
  },
  divider: {
    backgroundColor: colors.gold,
    height: 2,
    width: 48,
  },
  albumHero: {
    borderRadius: radii.xl,
    gap: spacing.sm,
    minHeight: 210,
    justifyContent: 'flex-end',
    padding: spacing.xl,
  },
  albumHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mediaTile: {
    alignItems: 'center',
    aspectRatio: 1,
    borderRadius: radii.md,
    justifyContent: 'center',
    overflow: 'hidden',
    width: '31.7%',
  },
  mediaImage: {
    height: '100%',
    width: '100%',
  },
  videoTile: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    height: '100%',
    justifyContent: 'center',
    width: '100%',
  },
});
