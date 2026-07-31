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
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { useApp } from '../state/AppContext';

interface LoginScreenProps {
  onRegister: () => void;
}

export function LoginScreen({ onRegister }: LoginScreenProps) {
  const { login } = useApp();
  const [username, setUsername] = useState('admin@test.com');
  const [password, setPassword] = useState('123456');
  const [secureEntry, setSecureEntry] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    const success = await login(username, password);
    setLoading(false);
    if (!success) {
      Alert.alert(
        'Không thể đăng nhập',
        'Email hoặc mật khẩu không chính xác.',
      );
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={styles.halo}>
              <View style={styles.crest}>
                <AppText color={colors.goldSoft} variant="heading2">
                  GIA PHẢ
                </AppText>
                <AppText color={colors.inverse} variant="caption">
                  Gìn giữ cội nguồn
                </AppText>
              </View>
            </View>
            <AppText color={colors.inverse} style={styles.heroTitle} variant="heading1">
              Kết nối những thế hệ
            </AppText>
            <AppText color={colors.goldSoft} style={styles.heroCopy} variant="body">
              Lưu giữ câu chuyện gia đình và cùng nhau viết tiếp hành trình của dòng họ.
            </AppText>
          </View>

          <View style={styles.panel}>
            <AppText variant="heading1">Đăng nhập</AppText>
            <AppText color={colors.textSecondary}>Chào mừng bạn trở lại</AppText>

            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <AppText variant="label">Email</AppText>
                <View style={styles.inputShell}>
                  <Ionicons color={colors.textSecondary} name="person-outline" size={19} />
                  <TextInput
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    onChangeText={setUsername}
                    placeholder="Nhập email"
                    placeholderTextColor={colors.textSecondary}
                    returnKeyType="next"
                    style={styles.input}
                    value={username}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <AppText variant="label">Mật khẩu</AppText>
                <View style={styles.inputShell}>
                  <Ionicons color={colors.textSecondary} name="lock-closed-outline" size={19} />
                  <TextInput
                    autoComplete="password"
                    onChangeText={setPassword}
                    placeholder="Nhập mật khẩu"
                    placeholderTextColor={colors.textSecondary}
                    returnKeyType="done"
                    secureTextEntry={secureEntry}
                    style={styles.input}
                    value={password}
                    onSubmitEditing={handleLogin}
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

              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  Alert.alert(
                    'Khôi phục mật khẩu',
                    'Liên kết đặt lại mật khẩu sẽ được gửi tới email đã đăng ký.',
                  )
                }
                style={styles.forgot}
              >
                <AppText color={colors.brand} variant="label">
                  Quên mật khẩu?
                </AppText>
              </Pressable>

              <AppButton label="Đăng nhập" loading={loading} onPress={handleLogin} />
              <View style={styles.registerRow}>
                <AppText color={colors.textSecondary}>Chưa có tài khoản?</AppText>
                <Pressable accessibilityRole="button" onPress={onRegister}>
                  <AppText color={colors.brand} variant="label">
                    Tạo tài khoản
                  </AppText>
                </Pressable>
              </View>
            </View>

            <AppText color={colors.textSecondary} style={styles.demoHint} variant="caption">
              Tài khoản trải nghiệm đã được điền sẵn.
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.brandDark,
    flex: 1,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.brandDark,
    minHeight: 410,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
  },
  halo: {
    alignItems: 'center',
    borderColor: 'rgba(201, 151, 62, 0.45)',
    borderRadius: 125,
    borderWidth: 1,
    height: 250,
    justifyContent: 'center',
    width: 250,
  },
  crest: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderColor: colors.gold,
    borderRadius: 66,
    borderWidth: 2,
    gap: spacing.xs,
    height: 132,
    justifyContent: 'center',
    width: 132,
  },
  heroTitle: {
    marginTop: spacing.xl,
    textAlign: 'center',
  },
  heroCopy: {
    marginTop: spacing.sm,
    maxWidth: 320,
    textAlign: 'center',
  },
  panel: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    flex: 1,
    marginTop: -2,
    paddingBottom: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxxl,
  },
  form: {
    gap: spacing.lg,
    marginTop: spacing.xxl,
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
  forgot: {
    alignSelf: 'flex-end',
  },
  demoHint: {
    marginTop: spacing.xl,
    textAlign: 'center',
  },
  registerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
});
