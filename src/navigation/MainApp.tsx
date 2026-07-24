import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { BottomTabBar } from '../components/BottomTabBar';
import { AddMemberScreen } from '../screens/AddMemberScreen';
import { ActivitiesScreen } from '../screens/ActivitiesScreen';
import { FamilyScreen } from '../screens/FamilyScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { useApp } from '../state/AppContext';
import { colors, spacing } from '../theme/tokens';
import { MainTab, Member } from '../types';

const placeholderTitles: Record<Exclude<MainTab, 'home'>, string> = {
  family: 'Gia phả',
  activities: 'Hoạt động',
  notifications: 'Thông báo',
  account: 'Tài khoản',
};

export function MainApp() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [addingMember, setAddingMember] = useState(false);
  const { familyMembers, unreadCount } = useApp();

  if (addingMember) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <AddMemberScreen
          onBack={() => setAddingMember(false)}
          onCreated={(member) => {
            setAddingMember(false);
            setSelectedMember(member);
          }}
        />
      </SafeAreaView>
    );
  }

  if (selectedMember) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <MemberDetailScreen
          member={selectedMember}
          onBack={() => setSelectedMember(null)}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <View style={styles.content}>
        {activeTab === 'home' ? (
          <HomeScreen onNavigate={setActiveTab} />
        ) : activeTab === 'family' ? (
          <FamilyScreen
            familyMembers={familyMembers}
            onAddMember={() => setAddingMember(true)}
            onOpenMember={setSelectedMember}
          />
        ) : activeTab === 'activities' ? (
          <ActivitiesScreen />
        ) : activeTab === 'notifications' ? (
          <NotificationsScreen />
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
