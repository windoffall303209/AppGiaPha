import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { Family } from '../types';

interface FamilyManagementScreenProps { onBack: () => void; }
type Draft = Pick<Family, 'name' | 'code' | 'origin' | 'description'> & { foundedYear: string };
const blankDraft: Draft = { name: '', code: '', origin: '', description: '', foundedYear: '' };

export function FamilyManagementScreen({ onBack }: FamilyManagementScreenProps) {
  const { activeFamily, createFamily, deleteFamily, families, switchActiveFamily, updateFamily } = useApp();
  const [editing, setEditing] = useState<Family | null | undefined>(undefined);
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [saving, setSaving] = useState(false);
  const openEditor = (family?: Family) => { setEditing(family ?? null); setDraft(family ? { name: family.name, code: family.code, origin: family.origin, description: family.description, foundedYear: family.foundedYear ? String(family.foundedYear) : '' } : blankDraft); };
  const update = (key: keyof Draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  const save = async () => {
    if (!draft.name.trim() || !draft.code.trim()) return Alert.alert('Thiếu thông tin', 'Tên và mã gia phả là bắt buộc.');
    const year = draft.foundedYear ? Number(draft.foundedYear) : undefined;
    if (year && (!Number.isInteger(year) || year < 1000 || year > new Date().getFullYear())) return Alert.alert('Năm lập phả chưa hợp lệ', 'Hãy nhập năm từ 1000 đến năm hiện tại.');
    setSaving(true);
    try { if (editing) await updateFamily({ ...editing, ...draft, foundedYear: year }); else await createFamily({ ...draft, foundedYear: year }); setEditing(undefined); }
    catch (error) { Alert.alert('Không thể lưu gia phả', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.'); }
    finally { setSaving(false); }
  };
  const remove = (family: Family) => Alert.alert(`Xóa ${family.name}?`, 'Toàn bộ thành viên và nội dung của gia phả này sẽ bị xóa vĩnh viễn.', [{ text: 'Hủy', style: 'cancel' }, { text: 'Xóa vĩnh viễn', style: 'destructive', onPress: () => void deleteFamily(family.id).catch((error) => Alert.alert('Không thể xóa', error.message)) }]);
  if (editing !== undefined) return <View style={styles.container}><ScreenHeader onBack={() => setEditing(undefined)} title={editing ? 'Chỉnh sửa gia phả' : 'Tạo gia phả'} /><ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled"><Field label="Tên dòng họ" value={draft.name} onChangeText={(value) => update('name', value)} placeholder="Ví dụ: Dòng họ Nguyễn" /><Field label="Mã gia phả" value={draft.code} onChangeText={(value) => update('code', value.toUpperCase())} placeholder="NGUYEN-BACNINH" autoCapitalize="characters" /><Field label="Quê quán" value={draft.origin} onChangeText={(value) => update('origin', value)} placeholder="Từ Sơn, Bắc Ninh" /><Field label="Năm lập phả" value={draft.foundedYear} onChangeText={(value) => update('foundedYear', value)} placeholder="1926" keyboardType="number-pad" /><Field label="Giới thiệu" value={draft.description} onChangeText={(value) => update('description', value)} placeholder="Giới thiệu ngắn về gia phả" multiline /><AppButton label={editing ? 'Lưu thay đổi' : 'Tạo gia phả'} loading={saving} onPress={() => void save()} /></ScrollView></View>;
  return <View style={styles.container}><ScreenHeader actionLabel="Tạo" onAction={() => openEditor()} onBack={onBack} title="Gia phả của tôi" /><ScrollView contentContainerStyle={styles.content}><AppText color={colors.textSecondary}>Chọn gia phả để chuyển không gian làm việc hoặc quản lý cây bạn sở hữu.</AppText>{families.length ? families.map((family) => <View key={family.id} style={[styles.card, activeFamily?.id === family.id && styles.activeCard]}><Pressable onPress={() => void switchActiveFamily(family.id)} style={styles.cardMain}><View style={styles.icon}><Ionicons color={colors.brand} name="git-network-outline" size={23} /></View><View style={styles.copy}><AppText variant="title">{family.name}</AppText><AppText color={colors.textSecondary} variant="caption">{family.code} · {roleText(family.role)}</AppText><AppText color={colors.textSecondary} numberOfLines={1} variant="caption">{family.origin || 'Chưa cập nhật quê quán'}</AppText></View>{activeFamily?.id === family.id ? <Ionicons color={colors.success} name="checkmark-circle" size={22} /> : <Ionicons color={colors.textSecondary} name="chevron-forward" size={20} />}</Pressable>{family.role === 'OWNER' ? <View style={styles.ownerActions}><Pressable onPress={() => openEditor(family)} style={styles.ownerButton}><AppText color={colors.brand} variant="label">Chỉnh sửa</AppText></Pressable><Pressable onPress={() => remove(family)} style={styles.ownerButton}><AppText color={colors.error} variant="label">Xóa</AppText></Pressable></View> : null}</View>) : <View style={styles.empty}><Ionicons color={colors.gold} name="git-network-outline" size={42} /><AppText variant="title">Bạn chưa có gia phả</AppText><AppText color={colors.textSecondary}>Tạo một cây mới hoặc gửi yêu cầu liên kết từ mục Tài khoản.</AppText><AppButton label="Tạo gia phả đầu tiên" onPress={() => openEditor()} /></View>}</ScrollView></View>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false, ...props }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; keyboardType?: 'default' | 'number-pad' }) { return <View style={styles.field}><AppText variant="label">{label.toUpperCase()}</AppText><TextInput {...props} multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSecondary} style={[styles.input, multiline && styles.multiline]} value={value} /></View>; }
function roleText(role: Family['role']) { return role === 'OWNER' ? 'Chủ cây' : role === 'EDITOR' ? 'Biên tập viên' : 'Thành viên'; }
const styles = StyleSheet.create({ container: { backgroundColor: colors.canvas, flex: 1 }, content: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xxxl }, card: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.lg, borderWidth: 1, overflow: 'hidden' }, activeCard: { borderColor: colors.brand, borderWidth: 2 }, cardMain: { alignItems: 'center', flexDirection: 'row', gap: spacing.md, padding: spacing.lg }, icon: { alignItems: 'center', backgroundColor: colors.goldSoft, borderRadius: radii.md, height: 46, justifyContent: 'center', width: 46 }, copy: { flex: 1, gap: 3 }, ownerActions: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: 'row' }, ownerButton: { alignItems: 'center', flex: 1, paddingVertical: spacing.sm }, form: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxxl }, field: { gap: spacing.sm }, input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, color: colors.text, fontFamily: 'Inter_400Regular', minHeight: 48, paddingHorizontal: spacing.md }, multiline: { minHeight: 110, paddingTop: spacing.md, textAlignVertical: 'top' }, empty: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxxl } });
