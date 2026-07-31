import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ActivitySelection } from './ActivityDetailScreen';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { Article, EventType } from '../types';

export type ActivityEditorKind = ActivitySelection['kind'];

interface ActivityEditorScreenProps {
  kind: ActivityEditorKind;
  selection?: ActivitySelection;
  onBack: () => void;
  onSaved: () => void;
}

export function ActivityEditorScreen({ kind, selection, onBack, onSaved }: ActivityEditorScreenProps) {
  const { saveAlbum, saveArticle, saveEvent, deleteActivity } = useApp();
  const current = selection?.kind === kind ? selection.item : undefined;
  const event = kind === 'event' ? current as Extract<ActivitySelection, { kind: 'event' }>['item'] | undefined : undefined;
  const article = kind === 'article' ? current as Extract<ActivitySelection, { kind: 'article' }>['item'] | undefined : undefined;
  const album = kind === 'album' ? current as Extract<ActivitySelection, { kind: 'album' }>['item'] | undefined : undefined;
  const [title, setTitle] = useState(current?.title ?? '');
  const [summary, setSummary] = useState(kind === 'article' ? article?.summary ?? '' : kind === 'album' ? album?.description ?? '' : event?.description ?? '');
  const [content, setContent] = useState(article?.content ?? '');
  const [coverUrl, setCoverUrl] = useState(article?.coverUrl ?? '');
  const [contentBlocks, setContentBlocks] = useState<Article['contentBlocks']>(
    article?.contentBlocks?.length
      ? article.contentBlocks
      : article?.content
        ? [{ type: 'paragraph', value: article.content }]
        : [],
  );
  const [category, setCategory] = useState(article?.category ?? 'Tin tức');
  const [location, setLocation] = useState(event?.location ?? '');
  const [startsAt, setStartsAt] = useState(event?.startsAt?.slice(0, 16) ?? new Date(Date.now() + 86_400_000).toISOString().slice(0, 16));
  const [eventType, setEventType] = useState<EventType>(event?.eventType ?? 'OTHER');
  const [inputCalendar, setInputCalendar] = useState<'SOLAR' | 'LUNAR'>(event?.inputCalendar ?? 'SOLAR');
  const [recurrence, setRecurrence] = useState(event?.recurrence?.frequency ?? 'NONE');
  const [sendNotification, setSendNotification] = useState(event?.sendNotification ?? false);
  const [eventStatus, setEventStatus] = useState(event?.status ?? 'UPCOMING');
  const [cancelReason, setCancelReason] = useState(event?.cancelReason ?? '');
  const [visibility, setVisibility] = useState(current?.visibility ?? 'INTERNAL');
  const [publicationStatus, setPublicationStatus] = useState(article?.status ?? 'DRAFT');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) return Alert.alert('Thiếu tiêu đề', 'Hãy nhập tiêu đề cho nội dung.');
    if (kind === 'event' && Number.isNaN(new Date(startsAt).getTime())) return Alert.alert('Thời gian chưa đúng', 'Dùng định dạng 2026-08-18T08:00.');
    setSaving(true);
    try {
      if (kind === 'event') await saveEvent({ id: current?.id, title, description: summary, location, startsAt: new Date(startsAt).toISOString(), visibility, eventType, inputCalendar, recurrence: { frequency: recurrence, interval: 1 }, sendNotification, status: eventStatus, cancelReason: eventStatus === 'CANCELLED' ? cancelReason : undefined });
      if (kind === 'article') {
        const validBlocks = (contentBlocks ?? []).filter((block) => block.value.trim());
        const plainContent = validBlocks.length
          ? validBlocks.filter((block) => block.type !== 'image').map((block) => block.value.trim()).join('\n\n')
          : content;
        await saveArticle({ id: current?.id, title, summary, content: plainContent, category, visibility, coverUrl, contentBlocks: validBlocks, status: publicationStatus });
      }
      if (kind === 'album') await saveAlbum({ id: current?.id, title, description: summary, visibility, accent: album?.accent ?? '#7A1F2B', coverUrl: album?.coverUrl });
      onSaved();
    } catch (error) {
      Alert.alert('Không thể lưu', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.');
    } finally { setSaving(false); }
  };

  const remove = () => {
    if (!current) return;
    Alert.alert('Xóa nội dung?', 'Thao tác này không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: () => void deleteActivity(kind, current.id).then(onSaved) },
    ]);
  };

  const label = kind === 'event' ? 'Sự kiện' : kind === 'article' ? 'Bài viết' : 'Album';
  return <View style={styles.container}>
    <ScreenHeader actionLabel={current ? 'Xóa' : undefined} onAction={remove} onBack={onBack} title={`${current ? 'Sửa' : 'Tạo'} ${label.toLowerCase()}`} />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Field label="Tiêu đề" value={title} onChangeText={setTitle} placeholder={`Tên ${label.toLowerCase()}`} />
      {kind === 'article' ? <Field label="Chuyên mục" value={category} onChangeText={setCategory} placeholder="Tin tức" /> : null}
      {kind === 'event' ? <>
        <Field label="Thời gian bắt đầu" value={startsAt} onChangeText={setStartsAt} placeholder="2026-08-18T08:00" />
        <Field label="Địa điểm" value={location} onChangeText={setLocation} placeholder="Từ đường dòng họ" />
        <AppText variant="label">LOẠI SỰ KIỆN</AppText>
        <EventTypeChoices value={eventType} onChange={setEventType} />
        <AppText variant="label">LỊCH NHẬP</AppText>
        <Choice value={inputCalendar} onChange={(value) => setInputCalendar(value as 'SOLAR' | 'LUNAR')} options={[['SOLAR', 'Dương lịch'], ['LUNAR', 'Âm lịch']]} />
        <AppText variant="label">CHẾ ĐỘ LẶP</AppText>
        <Choice value={recurrence} onChange={(value) => setRecurrence(value as 'NONE' | 'WEEKLY' | 'MONTHLY' | 'YEARLY')} options={[['NONE', 'Không lặp'], ['YEARLY', 'Hằng năm']]} />
        <Choice value={recurrence} onChange={(value) => setRecurrence(value as 'NONE' | 'WEEKLY' | 'MONTHLY' | 'YEARLY')} options={[['WEEKLY', 'Hằng tuần'], ['MONTHLY', 'Hằng tháng']]} />
        <AppText variant="label">TRẠNG THÁI</AppText>
        <Choice value={eventStatus} onChange={(value) => setEventStatus(value as 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED')} options={[['UPCOMING', 'Sắp diễn ra'], ['CANCELLED', 'Đã hủy']]} />
        {eventStatus === 'CANCELLED' ? <Field label="Lý do hủy" value={cancelReason} onChangeText={setCancelReason} placeholder="Nhập lý do hủy sự kiện" multiline /> : null}
        <Pressable onPress={() => setSendNotification((currentValue) => !currentValue)} style={[styles.notificationChoice, sendNotification && styles.choiceSelected]}><AppText color={sendNotification ? colors.inverse : colors.brand} variant="bodyMedium">{sendNotification ? '✓ Gửi thông báo cho thành viên' : 'Gửi thông báo cho thành viên'}</AppText></Pressable>
      </> : null}
      <Field label={kind === 'article' ? 'Tóm tắt' : 'Mô tả'} value={summary} onChangeText={setSummary} placeholder="Nhập nội dung" multiline />
      {kind === 'article' ? <>
        <Field label="Ảnh bìa (URL, không bắt buộc)" value={coverUrl} onChangeText={setCoverUrl} placeholder="https://..." />
        <AppText variant="label">NỘI DUNG BÀI VIẾT</AppText>
        <AppText color={colors.textSecondary} variant="caption">Thêm đoạn văn, tiêu đề phụ hoặc URL ảnh để soạn nội dung theo khối.</AppText>
        {(contentBlocks ?? []).map((block, index) => <ContentBlockEditor key={`${block.type}-${index}`} block={block} onChange={(value) => setContentBlocks((blocks) => blocks?.map((item, itemIndex) => itemIndex === index ? { ...item, value } : item))} onDelete={() => setContentBlocks((blocks) => blocks?.filter((_, itemIndex) => itemIndex !== index))} />)}
        <View style={styles.blockActions}>
          <BlockButton icon="text-outline" label="Đoạn" onPress={() => setContentBlocks((blocks) => [...(blocks ?? []), { type: 'paragraph', value: '' }])} />
          <BlockButton icon="text" label="Tiêu đề" onPress={() => setContentBlocks((blocks) => [...(blocks ?? []), { type: 'heading', value: '' }])} />
          <BlockButton icon="image-outline" label="Ảnh URL" onPress={() => setContentBlocks((blocks) => [...(blocks ?? []), { type: 'image', value: '' }])} />
        </View>
        {!contentBlocks?.length ? <Field label="Nội dung chi tiết" value={content} onChangeText={setContent} placeholder="Soạn nội dung bài viết" multiline /> : null}
      </> : null}
      <AppText variant="label">PHẠM VI HIỂN THỊ</AppText>
      <Choice value={visibility} onChange={(value) => setVisibility(value as 'PUBLIC' | 'INTERNAL')} options={[['INTERNAL', 'Nội bộ'], ['PUBLIC', 'Công khai']]} />
      {kind === 'article' ? <>
        <AppText variant="label">TRẠNG THÁI</AppText>
        <Choice value={publicationStatus} onChange={(value) => setPublicationStatus(value as Article['status'])} options={[['DRAFT', 'Bản nháp'], ['PUBLISHED', 'Xuất bản'], ['HIDDEN', 'Ẩn']]} />
      </> : null}
      <AppButton label={current ? 'Lưu thay đổi' : `Tạo ${label.toLowerCase()}`} loading={saving} onPress={() => void save()} />
    </ScrollView>
  </View>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean }) {
  return <View style={styles.field}><AppText variant="label">{label.toUpperCase()}</AppText><TextInput multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSecondary} style={[styles.input, multiline && styles.multiline]} value={value} /></View>;
}

function ContentBlockEditor({ block, onChange, onDelete }: { block: NonNullable<Article['contentBlocks']>[number]; onChange: (value: string) => void; onDelete: () => void }) {
  const title = block.type === 'paragraph' ? 'ĐOẠN VĂN' : block.type === 'heading' ? 'TIÊU ĐỀ PHỤ' : 'ẢNH (URL)';
  return <View style={styles.blockEditor}>
    <View style={styles.blockHeader}><AppText variant="label">{title}</AppText><Pressable accessibilityLabel="Xóa khối nội dung" onPress={onDelete}><Ionicons color={colors.error} name="trash-outline" size={20} /></Pressable></View>
    <TextInput multiline={block.type === 'paragraph'} onChangeText={onChange} placeholder={block.type === 'image' ? 'https://địa-chỉ-ảnh' : 'Nhập nội dung'} placeholderTextColor={colors.textSecondary} style={[styles.input, block.type === 'paragraph' && styles.multiline]} value={block.value} />
  </View>;
}

function BlockButton({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={styles.blockButton}><Ionicons color={colors.brand} name={icon} size={18} /><AppText color={colors.brand} variant="caption">{label}</AppText></Pressable>;
}

function Choice({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <View style={styles.choice}>{options.map(([key, label]) => <Pressable key={key} onPress={() => onChange(key)} style={[styles.choiceItem, value === key && styles.choiceSelected]}><AppText color={value === key ? colors.inverse : colors.brand} variant="bodyMedium">{label}</AppText></Pressable>)}</View>;
}

function EventTypeChoices({ value, onChange }: { value: EventType; onChange: (value: EventType) => void }) {
  const options: [EventType, string][] = [['DEATH_ANNIVERSARY', 'Ngày giỗ'], ['FAMILY_MEETING', 'Họp họ'], ['WEDDING', 'Cưới hỏi'], ['LONGEVITY_CELEBRATION', 'Mừng thọ'], ['ANNIVERSARY', 'Kỷ niệm'], ['SCHOLARSHIP', 'Khuyến học'], ['OTHER', 'Khác']];
  return <View style={styles.typeChoices}>{options.map(([key, label]) => <Pressable key={key} onPress={() => onChange(key)} style={[styles.typeChoice, value === key && styles.choiceSelected]}><AppText color={value === key ? colors.inverse : colors.brand} variant="caption">{label}</AppText></Pressable>)}</View>;
}

const styles = StyleSheet.create({ container: { backgroundColor: colors.canvas, flex: 1 }, content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxxl }, field: { gap: spacing.sm }, input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, color: colors.text, fontFamily: 'Inter_400Regular', minHeight: 48, paddingHorizontal: spacing.md }, multiline: { minHeight: 130, paddingTop: spacing.md, textAlignVertical: 'top' }, choice: { flexDirection: 'row', gap: spacing.sm }, choiceItem: { alignItems: 'center', backgroundColor: colors.raised, borderColor: colors.brand, borderRadius: radii.md, borderWidth: 1, flex: 1, padding: spacing.md }, choiceSelected: { backgroundColor: colors.brand }, typeChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, typeChoice: { backgroundColor: colors.raised, borderColor: colors.brand, borderRadius: radii.round, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }, notificationChoice: { alignItems: 'center', backgroundColor: colors.raised, borderColor: colors.brand, borderRadius: radii.md, borderWidth: 1, padding: spacing.md }, blockEditor: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, gap: spacing.sm, padding: spacing.md }, blockHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }, blockActions: { flexDirection: 'row', gap: spacing.sm }, blockButton: { alignItems: 'center', borderColor: colors.brand, borderRadius: radii.md, borderWidth: 1, flex: 1, flexDirection: 'row', gap: spacing.xs, justifyContent: 'center', padding: spacing.sm } });
