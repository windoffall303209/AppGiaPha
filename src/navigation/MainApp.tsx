import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar } from '../components/BottomTabBar';
import { AddMemberScreen } from '../screens/AddMemberScreen';
import { ActivitiesScreen } from '../screens/ActivitiesScreen';
import { FamilyScreen } from '../screens/FamilyScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { AccountScreen } from '../screens/AccountScreen';
import { useApp } from '../state/AppContext';
import { colors } from '../theme/tokens';
import { MainTab, Member } from '../types';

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
          <AccountScreen
            onNavigateNotifications={() => setActiveTab('notifications')}
            onOpenMember={setSelectedMember}
          />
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
});
