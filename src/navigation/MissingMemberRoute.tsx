import { StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { colors, spacing } from '../theme/tokens';
import { ScreenShell } from './ScreenShell';

export function MissingMemberRoute({ onBack }: { onBack: () => void }) {
  return (
    <ScreenShell>
      <View style={styles.content}>
        <AppText variant="heading2">Không tìm thấy thành viên</AppText>
        <AppText color={colors.textSecondary} style={styles.description}>
          Hồ sơ có thể đã bị xóa hoặc dữ liệu gia phả vừa được đồng bộ lại.
        </AppText>
        <AppButton label="Quay lại phả đồ" onPress={onBack} />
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
