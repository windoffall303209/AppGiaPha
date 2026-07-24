import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface ScreenHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  onBack?: () => void;
}

export function ScreenHeader({ title, actionLabel, onAction, onBack }: ScreenHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        {onBack ? (
          <Pressable accessibilityLabel="Quay lại" hitSlop={12} onPress={onBack}>
            <Ionicons color={colors.text} name="chevron-back" size={25} />
          </Pressable>
        ) : null}
        <AppText variant="heading2">{title}</AppText>
      </View>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={onAction}>
          <AppText color={colors.brand} variant="label">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    height: 64,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
});

