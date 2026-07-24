import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';

interface RegisterScreenProps {
  onBackToLogin: () => void;
}

export function RegisterScreen({ onBackToLogin }: RegisterScreenProps) {
  const { register } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [secureEntry, setSecureEntry] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    const result = await register(username, password, passwordConfirmation);
    setLoading(false);

    if (result === 'duplicate') {
      Alert.alert('Tên đăng nhập đã tồn tại', 'Vui lòng chọn một tên đăng nhập khác.');
    } else if (result === 'invalid') {
      Alert.alert(
        'Thông tin chưa hợp lệ',
        'Tên đăng nhập cần ít nhất 4 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm hoặc gạch dưới. Mật khẩu cần ít nhất 6 ký tự và hai lần nhập phải trùng nhau.',
      );
    }
  };

  const renderPasswordField = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    confirmation = false,
  ) => (
    <View style={styles.fieldGroup}>
      <AppText variant="label">{label}</AppText>
      <View style={styles.inputShell}>
        <Ionicons color={colors.textSecondary} name="lock-closed-outline" size={19} />
        <TextInput
          autoComplete={confirmation ? 'off' : 'new-password'}
          onChangeText={onChangeText}
          placeholder={confirmation ? 'Nhập lại mật khẩu' : 'Tối thiểu 6 ký tự'}
          placeholderTextColor={colors.textSecondary}
          returnKeyType={confirmation ? 'done' : 'next'}
          secureTextEntry={secureEntry}
          style={styles.input}
          value={value}
          onSubmitEditing={confirmation ? handleRegister : undefined}
        />
        <Pressable
          accessibilityLabel={secureEntry ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
          hitSlop={10}
          onPress={() => setSecureEntry((current) => !current)}
        >
          <Ionicons
            color={colors.textSecondary}
            name={secureEntry ? 'eye-outline' : 'eye-off-outline'}
            size={20}
          />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityLabel="Quay lại đăng nhập"
            hitSlop={12}
            onPress={onBackToLogin}
            style={styles.back}
          >
            <Ionicons color={colors.text} name="chevron-back" size={25} />
          </Pressable>

          <View style={styles.heading}>
            <View style={styles.icon}>
              <Ionicons color={colors.brand} name="person-add-outline" size={30} />
            </View>
            <AppText variant="heading1">Tạo tài khoản</AppText>
            <AppText color={colors.textSecondary} style={styles.intro}>
              Bắt đầu lưu giữ và kết nối thông tin dòng họ của bạn.
            </AppText>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <AppText variant="label">Tên đăng nhập</AppText>
              <View style={styles.inputShell}>
                <Ionicons color={colors.textSecondary} name="person-outline" size={19} />
                <TextInput
                  autoCapitalize="none"
                  autoComplete="username-new"
                  onChangeText={setUsername}
                  placeholder="Ví dụ: nguyenvana"
                  placeholderTextColor={colors.textSecondary}
                  returnKeyType="next"
                  style={styles.input}
                  value={username}
                />
              </View>
              <AppText color={colors.textSecondary} variant="caption">
                Ít nhất 4 ký tự, không có khoảng trắng hoặc dấu tiếng Việt.
              </AppText>
            </View>

            {renderPasswordField('Mật khẩu', password, setPassword)}
            {renderPasswordField(
              'Xác nhận mật khẩu',
              passwordConfirmation,
              setPasswordConfirmation,
              true,
            )}

            <AppButton
              disabled={!username || !password || !passwordConfirmation}
              label="Tạo tài khoản"
              loading={loading}
              onPress={handleRegister}
            />

            <View style={styles.loginRow}>
              <AppText color={colors.textSecondary}>Đã có tài khoản?</AppText>
              <Pressable accessibilityRole="button" onPress={onBackToLogin}>
                <AppText color={colors.brand} variant="label">
                  Đăng nhập
                </AppText>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  back: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    height: 44,
    justifyContent: 'center',
    marginLeft: -spacing.sm,
    width: 44,
  },
  heading: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  icon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.round,
    height: 68,
    justifyContent: 'center',
    marginBottom: spacing.lg,
    width: 68,
  },
  intro: {
    marginTop: spacing.sm,
    maxWidth: 310,
    textAlign: 'center',
  },
  form: {
    gap: spacing.xl,
    marginTop: spacing.xxxl,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  inputShell: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.lg,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  loginRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
});
