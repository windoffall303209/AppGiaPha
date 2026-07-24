import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { BottomTabBar } from '../components/BottomTabBar';
import { HomeScreen } from '../screens/HomeScreen';
import { useApp } from '../state/AppContext';
import { colors, spacing } from '../theme/tokens';
import { MainTab } from '../types';

const placeholderTitles: Record<Exclude<MainTab, 'home'>, string> = {
  family: 'Gia phả',
  activities: 'Hoạt động',
  notifications: 'Thông báo',
  account: 'Tài khoản',
};

export function MainApp() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const { unreadCount } = useApp();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <View style={styles.content}>
        {activeTab === 'home' ? (
          <HomeScreen onNavigate={setActiveTab} />
        ) : (
          <View style={styles.placeholder}>
            <AppText variant="heading1">{placeholderTitles[activeTab]}</AppText>
            <AppText color={colors.textSecondary} style={styles.placeholderCopy}>
              Nội dung màn hình đang được kết nối với dữ liệu gia phả.
            </AppText>
          </View>
        )}
      </View>
      <BottomTabBar
        activeTab={activeTab}
        onChange={setActiveTab}
        unreadCount={unreadCount}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.surface,
    flex: 1,
  },
  content: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  placeholder: {
    alignItems: 'center',
    flex: 1,
    gap: spacing.md,
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  placeholderCopy: {
    textAlign: 'center',
  },
});
