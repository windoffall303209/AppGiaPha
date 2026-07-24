import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';

interface ChangePasswordScreenProps {
  onBack: () => void;
}

export function ChangePasswordScreen({ onBack }: ChangePasswordScreenProps) {
  const { changePassword } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [secureEntry, setSecureEntry] = useState(true);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const result = await changePassword(
      currentPassword,
      newPassword,
      passwordConfirmation,
    );
    setSaving(false);
    if (result === 'wrong-password') {
      Alert.alert('Mật khẩu chưa đúng', 'Mật khẩu hiện tại không chính xác.');
    } else if (result === 'invalid') {
      Alert.alert(
        'Mật khẩu mới chưa hợp lệ',
        'Mật khẩu mới cần ít nhất 6 ký tự và hai lần nhập phải trùng nhau.',
      );
    } else {
      Alert.alert('Đổi mật khẩu thành công', 'Hãy sử dụng mật khẩu mới ở lần đăng nhập sau.', [
        { text: 'Xong', onPress: onBack },
      ]);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Bảo mật & mật khẩu" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.securityIntro}>
          <Ionicons color={colors.brand} name="shield-checkmark-outline" size={28} />
          <View style={styles.securityCopy}>
            <AppText variant="title">Bảo vệ tài khoản</AppText>
            <AppText color={colors.textSecondary}>
              Không chia sẻ mật khẩu với người khác.
            </AppText>
          </View>
        </View>

        <PasswordField
          label="Mật khẩu hiện tại"
          onChangeText={setCurrentPassword}
          secure={secureEntry}
          value={currentPassword}
        />
        <PasswordField
          label="Mật khẩu mới"
          onChangeText={setNewPassword}
          secure={secureEntry}
          value={newPassword}
        />
        <PasswordField
          label="Xác nhận mật khẩu mới"
          onChangeText={setPasswordConfirmation}
          secure={secureEntry}
          value={passwordConfirmation}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => setSecureEntry((current) => !current)}
          style={styles.visibility}
        >
          <Ionicons
            color={colors.brand}
            name={secureEntry ? 'eye-outline' : 'eye-off-outline'}
            size={19}
          />
          <AppText color={colors.brand} variant="label">
            {secureEntry ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
          </AppText>
        </Pressable>

        <AppButton
          disabled={!currentPassword || !newPassword || !passwordConfirmation}
          label="Đổi mật khẩu"
          loading={saving}
          onPress={() => void save()}
        />
      </ScrollView>
    </View>
  );
}

interface PasswordFieldProps {
  label: string;
  value: string;
  secure: boolean;
  onChangeText: (value: string) => void;
}

function PasswordField({
  label,
  value,
  secure,
  onChangeText,
}: PasswordFieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        autoCapitalize="none"
        onChangeText={onChangeText}
        placeholder="••••••••"
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={secure}
        style={styles.input}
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
  securityIntro: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  securityCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  field: {
    gap: spacing.sm,
  },
  input: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    height: 52,
    paddingHorizontal: spacing.lg,
  },
  visibility: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
  },
});
