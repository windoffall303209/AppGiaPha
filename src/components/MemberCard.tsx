import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '../theme/tokens';
import { Member } from '../types';
import { AppText } from './AppText';
import { Avatar } from './Avatar';

interface MemberCardProps {
  member: Member;
  onPress: (member: Member) => void;
}

export function MemberCard({ member, onPress }: MemberCardProps) {
  const years = member.deathYear
    ? `${member.birthYear} – ${member.deathYear}`
    : `${member.birthYear}`;

  return (
    <Pressable
      accessibilityHint="Mở hồ sơ thành viên"
      accessibilityRole="button"
      onPress={() => onPress(member)}
      style={({ pressed }) => [styles.container, pressed && styles.pressed]}
    >
      <Avatar initials={member.initials} size={56} />
      <View style={styles.info}>
        <AppText numberOfLines={1} variant="title">
          {member.fullName}
        </AppText>
        <AppText color={colors.textSecondary} numberOfLines={1} variant="caption">
          {years} · Đời thứ {member.generation} · {member.branch}
        </AppText>
      </View>
      <Ionicons color={colors.textSecondary} name="chevron-forward" size={20} />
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
    gap: spacing.md,
    minHeight: 88,
    paddingHorizontal: spacing.md,
  },
  info: {
    flex: 1,
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
});

