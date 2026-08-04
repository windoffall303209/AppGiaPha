import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '../theme/tokens';
import { FamilyEvent } from '../types';
import { AppText } from './AppText';

interface EventCardProps {
  event: FamilyEvent;
  onPress?: (event: FamilyEvent) => void;
}

export function EventCard({ event, onPress }: EventCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPress?.(event)}
      style={({ pressed }) => [styles.container, pressed && onPress && styles.pressed]}
    >
      <View style={styles.date}>
        <AppText color={colors.brand} variant="heading1">
          {event.day}
        </AppText>
        <AppText color={colors.brand} style={styles.month} variant="caption">
          {event.month}
        </AppText>
      </View>
      <View style={styles.content}>
        <AppText variant="title">{event.title}</AppText>
        <AppText color={colors.textSecondary} variant="caption">
          {event.time} · {event.location}
        </AppText>
        <View style={styles.visibility}>
          <AppText color={colors.textSecondary} variant="caption">
            {event.visibility === 'PUBLIC'
              ? 'Công khai'
              : event.visibility === 'ADMIN_ONLY'
                ? 'Chỉ quản trị'
                : 'Dòng họ'}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.lg,
    minHeight: 100,
    padding: spacing.md,
  },
  date: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 76,
    justifyContent: 'center',
    width: 68,
  },
  month: {
    fontSize: 11,
  },
  content: {
    alignItems: 'flex-start',
    flex: 1,
    gap: spacing.xs,
  },
  visibility: {
    backgroundColor: colors.muted,
    borderRadius: radii.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  pressed: {
    opacity: 0.78,
  },
});
