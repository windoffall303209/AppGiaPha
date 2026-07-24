import { StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { colors, spacing } from '../theme/tokens';
import { ScreenShell } from './ScreenShell';

export function AccessDeniedRoute({
  message,
  onBack,
}: {
  message: string;
  onBack: () => void;
}) {
  return (
    <ScreenShell>
      <View style={styles.content}>
        <AppText variant="heading2">Bạn không có quyền truy cập</AppText>
        <AppText color={colors.textSecondary} style={styles.description}>
          {message}
        </AppText>
        <AppButton label="Quay lại" onPress={onBack} />
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    gap: spacing.lg,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  description: {
    marginBottom: spacing.md,
  },
});
