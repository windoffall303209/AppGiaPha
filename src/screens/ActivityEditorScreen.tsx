import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ActivitySelection } from './ActivityDetailScreen';
import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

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
  const [category, setCategory] = useState(article?.category ?? 'Tin tức');
  const [location, setLocation] = useState(event?.location ?? '');
  const [startsAt, setStartsAt] = useState(event?.startsAt?.slice(0, 16) ?? new Date(Date.now() + 86_400_000).toISOString().slice(0, 16));
  const [visibility, setVisibility] = useState(current?.visibility ?? 'INTERNAL');
  const [published, setPublished] = useState(article?.status === 'PUBLISHED');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) return Alert.alert('Thiếu tiêu đề', 'Hãy nhập tiêu đề cho nội dung.');
    if (kind === 'event' && Number.isNaN(new Date(startsAt).getTime())) return Alert.alert('Thời gian chưa đúng', 'Dùng định dạng 2026-08-18T08:00.');
    setSaving(true);
    try {
      if (kind === 'event') await saveEvent({ id: current?.id, title, description: summary, location, startsAt: new Date(startsAt).toISOString(), visibility });
      if (kind === 'article') await saveArticle({ id: current?.id, title, summary, content, category, visibility, status: published ? 'PUBLISHED' : 'DRAFT' });
      if (kind === 'album') await saveAlbum({ id: current?.id, title, description: summary, visibility, accent: album?.accent ?? '#7A1F2B' });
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
      </> : null}
      <Field label={kind === 'article' ? 'Tóm tắt' : 'Mô tả'} value={summary} onChangeText={setSummary} placeholder="Nhập nội dung" multiline />
      {kind === 'article' ? <Field label="Nội dung chi tiết" value={content} onChangeText={setContent} placeholder="Soạn nội dung bài viết" multiline /> : null}
      <AppText variant="label">PHẠM VI HIỂN THỊ</AppText>
      <Choice value={visibility} onChange={(value) => setVisibility(value as 'PUBLIC' | 'INTERNAL')} options={[['INTERNAL', 'Nội bộ'], ['PUBLIC', 'Công khai']]} />
      {kind === 'article' ? <>
        <AppText variant="label">TRẠNG THÁI</AppText>
        <Choice value={published ? 'PUBLISHED' : 'DRAFT'} onChange={(value) => setPublished(value === 'PUBLISHED')} options={[['DRAFT', 'Bản nháp'], ['PUBLISHED', 'Xuất bản']]} />
      </> : null}
      <AppButton label={current ? 'Lưu thay đổi' : `Tạo ${label.toLowerCase()}`} loading={saving} onPress={() => void save()} />
    </ScrollView>
  </View>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean }) {
  return <View style={styles.field}><AppText variant="label">{label.toUpperCase()}</AppText><TextInput multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSecondary} style={[styles.input, multiline && styles.multiline]} value={value} /></View>;
}

function Choice({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <View style={styles.choice}>{options.map(([key, label]) => <Pressable key={key} onPress={() => onChange(key)} style={[styles.choiceItem, value === key && styles.choiceSelected]}><AppText color={value === key ? colors.inverse : colors.brand} variant="bodyMedium">{label}</AppText></Pressable>)}</View>;
}

const styles = StyleSheet.create({ container: { backgroundColor: colors.canvas, flex: 1 }, content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxxl }, field: { gap: spacing.sm }, input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, color: colors.text, fontFamily: 'Inter_400Regular', minHeight: 48, paddingHorizontal: spacing.md }, multiline: { minHeight: 130, paddingTop: spacing.md, textAlignVertical: 'top' }, choice: { flexDirection: 'row', gap: spacing.sm }, choiceItem: { alignItems: 'center', backgroundColor: colors.raised, borderColor: colors.brand, borderRadius: radii.md, borderWidth: 1, flex: 1, padding: spacing.md }, choiceSelected: { backgroundColor: colors.brand } });
