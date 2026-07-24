import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import {
  NotificationPreferences,
  useApp,
} from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

interface NotificationSettingsScreenProps {
  onBack: () => void;
}

export function NotificationSettingsScreen({
  onBack,
}: NotificationSettingsScreenProps) {
  const { notificationPreferences, updateNotificationPreferences } = useApp();
  const [preferences, setPreferences] = useState(notificationPreferences);
  const [saving, setSaving] = useState(false);

  const toggle = (key: keyof NotificationPreferences) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const save = async () => {
    setSaving(true);
    await updateNotificationPreferences(preferences);
    setSaving(false);
    Alert.alert('Đã lưu cài đặt', 'Tùy chọn thông báo đã được cập nhật.', [
      { text: 'Xong', onPress: onBack },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Cài đặt thông báo" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.intro}>
          <Ionicons color={colors.brand} name="notifications-outline" size={27} />
          <View style={styles.introCopy}>
            <AppText variant="title">Nội dung bạn muốn nhận</AppText>
            <AppText color={colors.textSecondary}>
              Các thông báo liên kết tài khoản và bảo mật luôn được bật.
            </AppText>
          </View>
        </View>

        <View style={styles.settings}>
          <SettingRow
            description="Sự kiện mới, thay đổi lịch và nhắc trước ngày diễn ra."
            label="Sự kiện và nhắc lịch"
            onChange={() => toggle('events')}
            value={preferences.events}
          />
          <SettingRow
            description="Bài viết mới được đăng trong dòng họ."
            label="Tin tức và bài viết"
            onChange={() => toggle('articles')}
            value={preferences.articles}
          />
          <SettingRow
            description="Đề xuất, phê duyệt và cập nhật hồ sơ thành viên."
            label="Thay đổi thành viên"
            onChange={() => toggle('memberChanges')}
            value={preferences.memberChanges}
          />
          <SettingRow
            description="Phát âm báo khi có thông báo mới."
            label="Âm thanh"
            onChange={() => toggle('sound')}
            value={preferences.sound}
          />
        </View>

        <AppButton label="Lưu cài đặt" loading={saving} onPress={() => void save()} />
      </ScrollView>
    </View>
  );
}

interface SettingRowProps {
  label: string;
  description: string;
  value: boolean;
  onChange: () => void;
}

function SettingRow({
  label,
  description,
  value,
  onChange,
}: SettingRowProps) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingCopy}>
        <AppText variant="bodyMedium">{label}</AppText>
        <AppText color={colors.textSecondary} variant="caption">
          {description}
        </AppText>
      </View>
      <Switch
        onValueChange={onChange}
        thumbColor={colors.inverse}
        trackColor={{ false: colors.border, true: colors.brand }}
        value={value}
      />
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
  intro: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  introCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  settings: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
  },
  settingRow: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 84,
  },
  settingCopy: {
    flex: 1,
    gap: spacing.xs,
  },
});
