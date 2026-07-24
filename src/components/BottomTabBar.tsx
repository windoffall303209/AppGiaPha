import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '../theme/tokens';
import { MainTab } from '../types';
import { AppText } from './AppText';

interface BottomTabBarProps {
  activeTab: MainTab;
  onChange: (tab: MainTab) => void;
  unreadCount: number;
}

const tabs: Array<{
  key: MainTab;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  activeIcon: React.ComponentProps<typeof Ionicons>['name'];
}> = [
  { key: 'home', label: 'Trang chủ', icon: 'home-outline', activeIcon: 'home' },
  { key: 'family', label: 'Gia phả', icon: 'git-network-outline', activeIcon: 'git-network' },
  { key: 'activities', label: 'Hoạt động', icon: 'calendar-outline', activeIcon: 'calendar' },
  {
    key: 'notifications',
    label: 'Thông báo',
    icon: 'notifications-outline',
    activeIcon: 'notifications',
  },
  { key: 'account', label: 'Tài khoản', icon: 'person-outline', activeIcon: 'person' },
];

export function BottomTabBar({ activeTab, onChange, unreadCount }: BottomTabBarProps) {
  const selectTab = (tab: MainTab) => {
    void Haptics.selectionAsync();
    onChange(tab);
  };

  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const active = tab.key === activeTab;
        const showBadge = tab.key === 'notifications' && unreadCount > 0;

        return (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            key={tab.key}
            onPress={() => selectTab(tab.key)}
            style={styles.item}
          >
            <View style={[styles.iconPill, active && styles.iconPillActive]}>
              <Ionicons
                color={active ? colors.brand : colors.textSecondary}
                name={active ? tab.activeIcon : tab.icon}
                size={19}
              />
              {showBadge ? (
                <View style={styles.badge}>
                  <AppText color={colors.inverse} style={styles.badgeText}>
                    {unreadCount}
                  </AppText>
                </View>
              ) : null}
            </View>
            <AppText
              color={active ? colors.brand : colors.textSecondary}
              style={styles.label}
              variant="caption"
            >
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.raised,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    height: 78,
  },
  item: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.xs,
    paddingTop: spacing.sm,
  },
  iconPill: {
    alignItems: 'center',
    borderRadius: radii.round,
    height: 29,
    justifyContent: 'center',
    position: 'relative',
    width: 43,
  },
  iconPillActive: {
    backgroundColor: colors.goldSoft,
  },
  label: {
    fontSize: 11,
  },
  badge: {
    alignItems: 'center',
    backgroundColor: colors.error,
    borderColor: colors.raised,
    borderRadius: radii.round,
    borderWidth: 1.5,
    height: 17,
    justifyContent: 'center',
    position: 'absolute',
    right: -5,
    top: -5,
    minWidth: 17,
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 11,
  },
});

