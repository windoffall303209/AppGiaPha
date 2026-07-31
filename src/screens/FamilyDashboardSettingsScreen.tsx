import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

interface FamilyDashboardSettingsScreenProps {
  onBack: () => void;
}

export function FamilyDashboardSettingsScreen({ onBack }: FamilyDashboardSettingsScreenProps) {
  const { activeFamily, updateFamilyDashboard } = useApp();
  const [dashboardTitle, setDashboardTitle] = useState(activeFamily?.dashboardTitle ?? '');
  const [dashboardMessage, setDashboardMessage] = useState(activeFamily?.dashboardMessage ?? '');
  const [marqueeMessage, setMarqueeMessage] = useState(activeFamily?.marqueeMessage ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDashboardTitle(activeFamily?.dashboardTitle ?? '');
    setDashboardMessage(activeFamily?.dashboardMessage ?? '');
    setMarqueeMessage(activeFamily?.marqueeMessage ?? '');
  }, [activeFamily?.id, activeFamily?.dashboardTitle, activeFamily?.dashboardMessage, activeFamily?.marqueeMessage]);

  const save = async () => {
    setSaving(true);
    try {
      await updateFamilyDashboard({ dashboardTitle, dashboardMessage, marqueeMessage });
      Alert.alert('Đã lưu', 'Nội dung trang đầu của gia phả đã được cập nhật.');
      onBack();
    } catch (error) {
      Alert.alert('Không thể lưu', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.');
    } finally {
      setSaving(false);
    }
  };

  return <View style={styles.container}>
    <ScreenHeader onBack={onBack} title="Cấu hình trang đầu" />
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.notice}>
        <AppText variant="bodyMedium">Nội dung này xuất hiện trên trang chủ của gia phả {activeFamily?.name ?? ''}.</AppText>
        <AppText color={colors.textSecondary} variant="caption">Để trống để ứng dụng dùng tên và mô tả mặc định của gia phả.</AppText>
      </View>
      <Field label="Tiêu đề nổi bật" maxLength={160} onChangeText={setDashboardTitle} placeholder={activeFamily?.name ?? 'Ví dụ: Dòng họ Nguyễn'} value={dashboardTitle} />
      <Field label="Lời giới thiệu" maxLength={500} multiline onChangeText={setDashboardMessage} placeholder="Giới thiệu ngắn về truyền thống hoặc mục tiêu của dòng họ" value={dashboardMessage} />
      <Field label="Thông điệp chạy" maxLength={300} multiline onChangeText={setMarqueeMessage} placeholder="Thông báo, lời chúc hoặc lời nhắn tới thành viên" value={marqueeMessage} />
      <AppButton label="Lưu cấu hình trang đầu" loading={saving} onPress={() => void save()} />
    </ScrollView>
  </View>;
}

function Field({ label, value, onChangeText, placeholder, multiline = false, maxLength }: { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; multiline?: boolean; maxLength: number }) {
  return <View style={styles.field}>
    <View style={styles.labelRow}><AppText variant="label">{label.toUpperCase()}</AppText><AppText color={colors.textSecondary} variant="caption">{value.length}/{maxLength}</AppText></View>
    <TextInput maxLength={maxLength} multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.textSecondary} style={[styles.input, multiline && styles.multiline]} value={value} />
  </View>;
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.canvas, flex: 1 },
  content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxxl },
  notice: { backgroundColor: colors.goldSoft, borderRadius: radii.lg, gap: spacing.sm, padding: spacing.lg },
  field: { gap: spacing.sm },
  labelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  input: { backgroundColor: colors.raised, borderColor: colors.border, borderRadius: radii.md, borderWidth: 1, color: colors.text, fontFamily: 'Inter_400Regular', minHeight: 48, paddingHorizontal: spacing.md },
  multiline: { minHeight: 120, paddingTop: spacing.md, textAlignVertical: 'top' },
});
