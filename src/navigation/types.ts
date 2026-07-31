import { NavigatorScreenParams } from '@react-navigation/native';

import { ActivitySelection } from '../screens/ActivityDetailScreen';
import { ActivityEditorKind } from '../screens/ActivityEditorScreen';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
};

export type FamilyStackParamList = {
  Family: undefined;
  MemberDetail: { memberId: string };
  AddMember: undefined;
  ManageMember: { memberId: string };
  EditMemberProposal: { memberId: string };
  RelationshipFinder: undefined;
};

export type ActivitiesStackParamList = {
  Activities: undefined;
  ActivityDetail: { selection: ActivitySelection };
  ActivityEditor: { kind: ActivityEditorKind; selection?: ActivitySelection };
  EventCalendar: undefined;
};

export type NotificationsStackParamList = {
  Notifications: undefined;
};

export type AccountStackParamList = {
  Account: undefined;
  Profile: undefined;
  Security: undefined;
  EditRequests: undefined;
  NotificationSettings: undefined;
  FamilyLink: undefined;
  DataManagement: undefined;
  FamilyManagement: undefined;
  FamilyDashboardSettings: undefined;
  AccountMemberDetail: { memberId: string };
  AccountManageMember: { memberId: string };
  AccountEditMemberProposal: { memberId: string };
};

export type MainTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList> | undefined;
  FamilyTab: NavigatorScreenParams<FamilyStackParamList> | undefined;
  ActivitiesTab: NavigatorScreenParams<ActivitiesStackParamList> | undefined;
  NotificationsTab:
    | NavigatorScreenParams<NotificationsStackParamList>
    | undefined;
  AccountTab: NavigatorScreenParams<AccountStackParamList> | undefined;
};
