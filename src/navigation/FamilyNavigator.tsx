import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AddMemberScreen } from '../screens/AddMemberScreen';
import { EditMemberProposalScreen } from '../screens/EditMemberProposalScreen';
import { FamilyScreen } from '../screens/FamilyScreen';
import { MemberDetailScreen } from '../screens/MemberDetailScreen';
import { RelationshipFinderScreen } from '../screens/RelationshipFinderScreen';
import { useApp } from '../state/AppContext';
import { AccessDeniedRoute } from './AccessDeniedRoute';
import { MissingMemberRoute } from './MissingMemberRoute';
import { ScreenShell } from './ScreenShell';
import { FamilyStackParamList, MainTabParamList } from './types';

const Stack = createNativeStackNavigator<FamilyStackParamList>();

export function FamilyNavigator() {
  const { canAddMember, currentProfile, familyMembers } = useApp();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Family">
        {({ navigation }) => (
          <ScreenShell withinTab>
            <FamilyScreen
              canAddMember={canAddMember}
              familyMembers={familyMembers}
              onAddMember={() => navigation.navigate('AddMember')}
              onOpenMember={(member) =>
                navigation.navigate('MemberDetail', { memberId: member.id })
              }
              onOpenRelationshipFinder={() =>
                navigation.navigate('RelationshipFinder')
              }
            />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="MemberDetail">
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
                onManage={() => navigation.navigate('ManageMember', { memberId: member.id })}
                onEdit={() =>
                  navigation.navigate('EditMemberProposal', {
                    memberId: member.id,
                  })
                }
              />
            </ScreenShell>
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="AddMember">
        {({ navigation }) =>
          canAddMember ? (
            <ScreenShell>
              <AddMemberScreen
                onBack={() => navigation.goBack()}
                onCreated={(member) =>
                  navigation.replace('MemberDetail', { memberId: member.id })
                }
              />
            </ScreenShell>
          ) : (
            <AccessDeniedRoute
              message="Chỉ Chủ cây và Biên tập viên mới được thêm thành viên."
              onBack={() => navigation.goBack()}
            />
          )
        }
      </Stack.Screen>
      <Stack.Screen name="ManageMember">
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
      <Stack.Screen name="EditMemberProposal">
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
                onSubmitted={() => {
                  const tabs = navigation.getParent() as
                    | BottomTabNavigationProp<MainTabParamList>
                    | undefined;
                  tabs?.navigate('AccountTab', { screen: 'EditRequests' });
                }}
              />
            </ScreenShell>
          );
        }}
      </Stack.Screen>
      <Stack.Screen name="RelationshipFinder">
        {({ navigation }) => (
          <ScreenShell>
            <RelationshipFinderScreen
              onBack={() => navigation.goBack()}
              onOpenMember={(member) =>
                navigation.navigate('MemberDetail', { memberId: member.id })
              }
            />
          </ScreenShell>
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
