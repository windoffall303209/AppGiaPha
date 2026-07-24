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
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { ProfileSettingsScreen } from '../screens/ProfileSettingsScreen';
import { EditMemberProposalScreen } from '../screens/EditMemberProposalScreen';
import { EditRequestsScreen } from '../screens/EditRequestsScreen';
import { RelationshipFinderScreen } from '../screens/RelationshipFinderScreen';
import {
  ActivityDetailScreen,
  ActivitySelection,
} from '../screens/ActivityDetailScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { FamilyLinkScreen } from '../screens/FamilyLinkScreen';
import { DataManagementScreen } from '../screens/DataManagementScreen';
import { useApp } from '../state/AppContext';
import { colors } from '../theme/tokens';
import { MainTab, Member } from '../types';

export function MainApp() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [findingRelationship, setFindingRelationship] = useState(false);
  const [activitySelection, setActivitySelection] =
    useState<ActivitySelection | null>(null);
  const [addingMember, setAddingMember] = useState(false);
  const [accountScreen, setAccountScreen] = useState<
    | 'profile'
    | 'security'
    | 'requests'
    | 'notifications'
    | 'family-link'
    | 'data'
    | null
  >(null);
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

  if (editingMember) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <EditMemberProposalScreen
          member={editingMember}
          onBack={() => setEditingMember(null)}
          onSubmitted={() => {
            setEditingMember(null);
            setSelectedMember(null);
            setActiveTab('account');
            setAccountScreen('requests');
          }}
        />
      </SafeAreaView>
    );
  }

  if (findingRelationship) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <RelationshipFinderScreen
          onBack={() => setFindingRelationship(false)}
          onOpenMember={(member) => {
            setFindingRelationship(false);
            setSelectedMember(member);
          }}
        />
      </SafeAreaView>
    );
  }

  if (activitySelection) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        <ActivityDetailScreen
          onBack={() => setActivitySelection(null)}
          selection={activitySelection}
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
          onEdit={() => {
            setEditingMember(selectedMember);
            setSelectedMember(null);
          }}
        />
      </SafeAreaView>
    );
  }

  if (accountScreen) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
        {accountScreen === 'profile' ? (
          <ProfileSettingsScreen onBack={() => setAccountScreen(null)} />
        ) : accountScreen === 'security' ? (
          <ChangePasswordScreen onBack={() => setAccountScreen(null)} />
        ) : accountScreen === 'notifications' ? (
          <NotificationSettingsScreen onBack={() => setAccountScreen(null)} />
        ) : accountScreen === 'family-link' ? (
          <FamilyLinkScreen onBack={() => setAccountScreen(null)} />
        ) : accountScreen === 'data' ? (
          <DataManagementScreen onBack={() => setAccountScreen(null)} />
        ) : (
          <EditRequestsScreen onBack={() => setAccountScreen(null)} />
        )}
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
            onOpenRelationshipFinder={() => setFindingRelationship(true)}
          />
        ) : activeTab === 'activities' ? (
          <ActivitiesScreen
            onOpenAlbum={(item) => setActivitySelection({ kind: 'album', item })}
            onOpenArticle={(item) =>
              setActivitySelection({ kind: 'article', item })
            }
            onOpenEvent={(item) => setActivitySelection({ kind: 'event', item })}
          />
        ) : activeTab === 'notifications' ? (
          <NotificationsScreen />
        ) : (
          <AccountScreen
            onOpenNotificationSettings={() => setAccountScreen('notifications')}
            onOpenMember={setSelectedMember}
            onOpenProfile={() => setAccountScreen('profile')}
            onOpenSecurity={() => setAccountScreen('security')}
            onOpenRequests={() => setAccountScreen('requests')}
            onOpenFamilyLink={() => setAccountScreen('family-link')}
            onOpenData={() => setAccountScreen('data')}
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
