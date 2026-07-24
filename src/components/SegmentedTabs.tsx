import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, shadow, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface Segment<T extends string> {
  key: T;
  label: string;
}

interface SegmentedTabsProps<T extends string> {
  value: T;
  segments: Array<Segment<T>>;
  onChange: (value: T) => void;
}

export function SegmentedTabs<T extends string>({
  value,
  segments,
  onChange,
}: SegmentedTabsProps<T>) {
  return (
    <View style={styles.container}>
      {segments.map((segment) => {
        const selected = value === segment.key;
        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={segment.key}
            onPress={() => {
              void Haptics.selectionAsync();
              onChange(segment.key);
            }}
            style={[styles.segment, selected && styles.selected]}
          >
            <AppText
              color={selected ? colors.brand : colors.textSecondary}
              variant="label"
            >
              {segment.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.muted,
    borderRadius: radii.lg,
    flexDirection: 'row',
    padding: spacing.xs,
  },
  segment: {
    alignItems: 'center',
    borderRadius: radii.md,
    flex: 1,
    height: 40,
    justifyContent: 'center',
  },
  selected: {
    ...shadow,
    backgroundColor: colors.raised,
  },
});

