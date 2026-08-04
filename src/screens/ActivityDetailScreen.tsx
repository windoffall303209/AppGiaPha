import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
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
        {event.coverUrl ? <Image source={{ uri: event.coverUrl }} style={styles.eventCover} /> : null}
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
              {visibilityLabel(event.visibility)}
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
          {visibilityLabel(article.visibility)}
        </AppText>
        <AppText style={styles.lead} variant="bodyMedium">
          {article.summary}
        </AppText>
        <View style={styles.divider} />
        {article.coverUrl ? <Image source={{ uri: article.coverUrl }} style={styles.articleCover} /> : null}
        {article.contentBlocks?.length ? article.contentBlocks.map((block, index) => {
          if (block.type === 'image') return <Image key={`${block.type}-${index}`} source={{ uri: block.value }} style={styles.articleImage} />;
          if (block.type === 'heading') return <AppText key={`${block.type}-${index}`} variant="heading2">{block.value}</AppText>;
          return <AppText color={colors.textSecondary} key={`${block.type}-${index}`}>{block.value}</AppText>;
        }) : <AppText color={colors.textSecondary}>{article.content || 'Bài viết chưa có nội dung chi tiết.'}</AppText>}
      </ScrollView>
    </View>
  );
}

function AlbumDetail({ album, onBack, onEdit }: { album: Album; onBack: () => void; onEdit?: () => void }) {
  const { activeFamily, albums, canAddMember, currentUserId, deleteMedia, refreshData, updateMediaCaption } = useApp();
  const [uploadedMedia, setUploadedMedia] = useState<MediaAsset[]>([]);
  const [removedMediaIds, setRemovedMediaIds] = useState<string[]>([]);
  const [editingMedia, setEditingMedia] = useState<MediaAsset>();
  const [caption, setCaption] = useState('');
  const [savingCaption, setSavingCaption] = useState(false);
  const { error: uploadError, pickAndUpload, uploading } = useImageUpload();
  const currentAlbum = albums.find((item) => item.id === album.id) ?? album;
  const media = [...(currentAlbum.media ?? []), ...uploadedMedia]
    .filter((item, index, items) => !removedMediaIds.includes(item.id) && items.findIndex((candidate) => candidate.id === item.id) === index);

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

  const openMedia = async (item: MediaAsset) => {
    try {
      await Linking.openURL(item.publicUrl);
    } catch {
      Alert.alert('Không thể mở tệp', 'Đường dẫn tệp hiện không khả dụng.');
    }
  };

  const removeMedia = (item: MediaAsset) => {
    Alert.alert('Xóa tệp?', 'Tệp sẽ bị xóa khỏi album và kho lưu trữ.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => void deleteMedia(item).then(() => {
        setRemovedMediaIds((ids) => [...ids, item.id]);
        setUploadedMedia((items) => items.filter((uploaded) => uploaded.id !== item.id));
      }).catch((error) => Alert.alert('Không thể xóa tệp', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.')) },
    ]);
  };

  const editCaption = (item: MediaAsset) => {
    setCaption(item.caption ?? '');
    setEditingMedia(item);
  };

  const saveCaption = async () => {
    if (!editingMedia) return;
    setSavingCaption(true);
    try {
      await updateMediaCaption(editingMedia, caption);
      setUploadedMedia((items) => items.map((item) => item.id === editingMedia.id ? { ...item, caption: caption.trim() || undefined } : item));
      setEditingMedia(undefined);
    } catch (error) {
      Alert.alert('Không thể lưu mô tả', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.');
    } finally {
      setSavingCaption(false);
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
            {media.length} ảnh và video ·{' '}
            {currentAlbum.visibility === 'INTERNAL' ? 'Nội bộ' : 'Công khai'}
          </AppText>
        </View>

        <View style={styles.albumHeading}>
          <AppText variant="heading2">Nội dung album</AppText>
          <AppText color={colors.textSecondary} variant="caption">
            {`${media.length} tệp đã đồng bộ`}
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
          {media.map((item) => <View key={item.id} style={styles.mediaItem}>
            <Pressable accessibilityLabel={`Mở ${item.kind === 'video' ? 'video' : 'ảnh'}`} onPress={() => void openMedia(item)} style={styles.mediaTile}>
              {item.kind === 'image' ? <Image source={{ uri: item.publicUrl }} style={styles.mediaImage} /> : <View style={styles.videoTile}><Ionicons color={colors.inverse} name="play-circle" size={40} /></View>}
            </Pressable>
            {item.caption ? <AppText numberOfLines={1} style={styles.mediaCaption} variant="caption">{item.caption}</AppText> : null}
            {item.ownerId === currentUserId ? <><Pressable accessibilityLabel="Sửa mô tả tệp" onPress={() => editCaption(item)} style={styles.editMedia}><Ionicons color={colors.inverse} name="create-outline" size={15} /></Pressable><Pressable accessibilityLabel="Xóa tệp" onPress={() => removeMedia(item)} style={styles.removeMedia}><Ionicons color={colors.inverse} name="trash-outline" size={15} /></Pressable></> : null}
          </View>)}
        </View>
        {!media.length ? <View style={styles.emptyMedia}><Ionicons color={colors.textSecondary} name="images-outline" size={30} /><AppText color={colors.textSecondary}>Album chưa có tệp. Thành viên quản trị có thể tải ảnh hoặc video lên.</AppText></View> : null}
      </ScrollView>
      <Modal animationType="fade" onRequestClose={() => setEditingMedia(undefined)} transparent visible={Boolean(editingMedia)}>
        <View style={styles.modalOverlay}><View style={styles.captionModal}>
          <AppText variant="heading2">Mô tả tệp</AppText>
          <TextInput autoFocus multiline maxLength={300} onChangeText={setCaption} placeholder="Ghi chú cho ảnh hoặc video" placeholderTextColor={colors.textSecondary} style={styles.captionInput} value={caption} />
          <View style={styles.modalActions}><Pressable onPress={() => setEditingMedia(undefined)} style={styles.modalButton}><AppText color={colors.textSecondary} variant="bodyMedium">Hủy</AppText></Pressable><Pressable disabled={savingCaption} onPress={() => void saveCaption()} style={[styles.modalButton, styles.modalPrimary, savingCaption && styles.disabled]}><AppText color={colors.inverse} variant="bodyMedium">{savingCaption ? 'Đang lưu…' : 'Lưu mô tả'}</AppText></Pressable></View>
        </View></View>
      </Modal>
    </View>
  );
}

function visibilityLabel(visibility: FamilyEvent['visibility'] | Article['visibility']) {
  if (visibility === 'PUBLIC') return 'Công khai';
  if (visibility === 'ADMIN_ONLY') return 'Chỉ quản trị';
  return 'Nội bộ dòng họ';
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
  eventCover: {
    borderRadius: radii.xl,
    height: 220,
    width: '100%',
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
  articleCover: { borderRadius: radii.lg, height: 210, width: '100%' },
  articleImage: { borderRadius: radii.md, height: 220, width: '100%' },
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
  mediaItem: { position: 'relative', width: '31.7%' },
  mediaTile: {
    alignItems: 'center',
    aspectRatio: 1,
    borderRadius: radii.md,
    justifyContent: 'center',
    overflow: 'hidden',
    width: '100%',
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
  mediaCaption: { marginTop: spacing.xs },
  editMedia: { alignItems: 'center', backgroundColor: colors.brand, borderRadius: radii.round, height: 28, justifyContent: 'center', position: 'absolute', right: 40, top: spacing.xs, width: 28 },
  removeMedia: { alignItems: 'center', backgroundColor: colors.error, borderRadius: radii.round, height: 28, justifyContent: 'center', position: 'absolute', right: spacing.xs, top: spacing.xs, width: 28 },
  emptyMedia: { alignItems: 'center', backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.lg, borderWidth: 1, gap: spacing.sm, padding: spacing.xl },
  modalOverlay: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.48)', flex: 1, justifyContent: 'center', padding: spacing.xl },
  captionModal: { backgroundColor: colors.surface, borderRadius: radii.lg, gap: spacing.lg, padding: spacing.xl, width: '100%' },
  captionInput: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, color: colors.text, fontFamily: 'Inter_400Regular', minHeight: 120, padding: spacing.md, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'flex-end' },
  modalButton: { alignItems: 'center', borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, minWidth: 92, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  modalPrimary: { backgroundColor: colors.brand, borderColor: colors.brand },
  disabled: { opacity: 0.65 },
});
