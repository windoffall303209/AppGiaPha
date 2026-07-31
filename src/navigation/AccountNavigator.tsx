import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AccountScreen } from '../screens/AccountScreen';
import { AddMemberScreen } from '../screens/AddMemberScreen';
import { ChangePasswordScreen } from '../screens/ChangePasswordScreen';
import { DataManagementScreen } from '../screens/DataManagementScreen';
import { EditMemberProposalScreen } from '../screens/EditMemberProposalScreen';
import { EditRequestsScreen } from '../screens/EditRequestsScreen';
import { FamilyLinkScreen } from '../screens/FamilyLinkScreen';
import { FamilyDashboardSettingsScreen } from '../screens/FamilyDashboardSettingsScreen';
import { FamilyManagementScreen } from '../screens/FamilyManagementScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { ProfileSettingsScreen } from '../screens/ProfileSettingsScreen';
import { useApp } from '../state/AppContext';
import { AccessDeniedRoute } from './AccessDeniedRoute';
import { MissingMemberRoute } from './MissingMemberRoute';
import { ScreenShell } from './ScreenShell';
import { AccountStackParamList } from './types';

const Stack = createNativeStackNavigator<AccountStackParamList>();

export function AccountNavigator() {
  const { canAddMember, canManageFamily, canReviewRequests, currentProfile, familyMembers } = useApp();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Account">
        {({ navigation }) => (
          <ScreenShell withinTab>
            <AccountScreen
              canReviewRequests={canReviewRequests}
              onOpenData={() => navigation.navigate('DataManagement')}
              onOpenDashboardSettings={() => navigation.navigate('FamilyDashboardSettings')}
              onOpenFamilyLink={() => navigation.navigate('FamilyLink')}
              onOpenFamilies={() => navigation.navigate('FamilyManagement')}
              onOpenMember={(member) =>
                navigation.navigate('AccountMemberDetail', {
                  memberId: member.id,
                })
              }
              onOpenNotificationSettings={() =>
                navigation.navigate('NotificationSettings')
              }
              onOpenProfile={() => navigation.navigate('Profile')}
              onOpenRequests={() => navigation.navigate('EditRequests')}
              onOpenSecurity={() => navigation.navigate('Security')}
            />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="Profile">
        {({ navigation }) => (
          <ScreenShell>
            <ProfileSettingsScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="Security">
        {({ navigation }) => (
          <ScreenShell>
            <ChangePasswordScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="EditRequests">
        {({ navigation }) =>
          canReviewRequests ? (
            <ScreenShell>
              <EditRequestsScreen onBack={() => navigation.goBack()} />
            </ScreenShell>
          ) : (
            <AccessDeniedRoute
              message="Chỉ Chủ cây mới được duyệt yêu cầu liên kết và đề xuất chỉnh sửa."
              onBack={() => navigation.goBack()}
            />
          )
        }
      </Stack.Screen>
      <Stack.Screen name="NotificationSettings">
        {({ navigation }) => (
          <ScreenShell>
            <NotificationSettingsScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="FamilyLink">
        {({ navigation }) => (
          <ScreenShell>
            <FamilyLinkScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="FamilyManagement">
        {({ navigation }) => (
          <ScreenShell>
            <FamilyManagementScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="FamilyDashboardSettings">
        {({ navigation }) => canManageFamily ? (
          <ScreenShell>
            <FamilyDashboardSettingsScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        ) : (
          <AccessDeniedRoute message="Chỉ Chủ cây mới có thể thay đổi nội dung trang đầu của gia phả." onBack={() => navigation.goBack()} />
        )}
      </Stack.Screen>
      <Stack.Screen name="DataManagement">
        {({ navigation }) => (
          <ScreenShell>
            <DataManagementScreen onBack={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="AccountMemberDetail">
        {({ navigation, route }) => {
          const member = familyMembers.find(
            (item) => item.id === route.params.memberId,
          );
          if (!member) {
            return <MissingMemberRoute onBack={() => navigation.goBack()} />;
          }
          return (
            <ScreenShell>
              <MemberDetailScreen
                canManage={canAddMember}
                member={member}
                onBack={() => navigation.goBack()}
                onManage={() => navigation.navigate('AccountManageMember', { memberId: member.id })}
                onEdit={() =>
                  navigation.navigate('AccountEditMemberProposal', {
                    memberId: member.id,
                  })
                }
              />
            </ScreenShell>
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="AccountEditMemberProposal">
        {({ navigation, route }) => {
          const member = familyMembers.find(
            (item) => item.id === route.params.memberId,
          );
          if (!member) {
            return <MissingMemberRoute onBack={() => navigation.goBack()} />;
          }
          return (
            <ScreenShell>
              <EditMemberProposalScreen
                member={member}
                onBack={() => navigation.goBack()}
                onSubmitted={() =>
                  navigation.reset({
                    index: 1,
                    routes: [{ name: 'Account' }, { name: 'EditRequests' }],
                  })
                }
              />
            </ScreenShell>
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="AccountManageMember">
        {({ navigation, route }) => {
          const member = familyMembers.find((item) => item.id === route.params.memberId);
          if (!member) return <MissingMemberRoute onBack={() => navigation.goBack()} />;
          return canAddMember ? (
            <ScreenShell>
              <AddMemberScreen
                member={member}
                onBack={() => navigation.goBack()}
                onCreated={() => navigation.goBack()}
                onDeleted={currentProfile.role === 'OWNER' ? () => navigation.popToTop() : undefined}
              />
            </ScreenShell>
          ) : <AccessDeniedRoute message="Bạn không có quyền quản lý thành viên." onBack={() => navigation.goBack()} />;
        }}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
