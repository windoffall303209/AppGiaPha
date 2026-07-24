import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { AppText } from './AppText';

const tabs: Array<{
  key: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  activeIcon: React.ComponentProps<typeof Ionicons>['name'];
}> = [
  {
    key: 'HomeTab',
    label: 'Trang chủ',
    icon: 'home-outline',
    activeIcon: 'home',
  },
  {
    key: 'FamilyTab',
    label: 'Gia phả',
    icon: 'git-network-outline',
    activeIcon: 'git-network',
  },
  {
    key: 'ActivitiesTab',
    label: 'Hoạt động',
    icon: 'calendar-outline',
    activeIcon: 'calendar',
  },
  {
    key: 'NotificationsTab',
    label: 'Thông báo',
    icon: 'notifications-outline',
    activeIcon: 'notifications',
  },
  {
    key: 'AccountTab',
    label: 'Tài khoản',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

const rootRoutes = new Set([
  'Home',
  'Family',
  'Activities',
  'Notifications',
  'Account',
]);

export function BottomTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const { unreadCount } = useApp();
  const insets = useSafeAreaInsets();
  const activeRoute = state.routes[state.index];
  const focusedNestedRoute = getFocusedRouteNameFromRoute(activeRoute);

  if (focusedNestedRoute && !rootRoutes.has(focusedNestedRoute)) {
    return null;
  }

  const selectTab = (
    route: (typeof state.routes)[number],
    focused: boolean,
  ) => {
    void Haptics.selectionAsync();
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  return (
    <View
      style={[
        styles.container,
        { height: 78 + insets.bottom, paddingBottom: insets.bottom },
      ]}
    >
      {state.routes.map((route, index) => {
        const tab = tabs.find((item) => item.key === route.name);
        if (!tab) return null;

        const active = state.index === index;
        const showBadge =
          route.name === 'NotificationsTab' && unreadCount > 0;
        const options = descriptors[route.key].options;

        return (
          <Pressable
            accessibilityLabel={options.tabBarAccessibilityLabel}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            key={route.key}
            onLongPress={() =>
              navigation.emit({ type: 'tabLongPress', target: route.key })
            }
            onPress={() => selectTab(route, active)}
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
    minWidth: 17,
    position: 'absolute',
    right: -5,
    top: -5,
  },
  badgeText: {
    fontSize: 9,
    lineHeight: 11,
  },
});
