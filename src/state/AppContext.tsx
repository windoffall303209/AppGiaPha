import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

import { initialNotifications, members as initialMembers } from '../data/mockData';
import {
  AppNotification,
  FamilyLinkRequest,
  Member,
  MemberEditProposal,
  UserProfile,
} from '../types';

const AUTH_STORAGE_KEY = '@gia-pha-viet/authenticated';
const ACCOUNT_STORAGE_KEY = '@gia-pha-viet/accounts';
const CURRENT_USERNAME_STORAGE_KEY = '@gia-pha-viet/current-username';
const AUTH_SECURE_KEY = 'gia-pha-viet.authenticated';
const ACCOUNT_SECURE_KEY = 'gia-pha-viet.accounts';
const CURRENT_USERNAME_SECURE_KEY = 'gia-pha-viet.current-username';
const NOTIFICATION_STORAGE_KEY = '@gia-pha-viet/notifications';
const MEMBER_STORAGE_KEY = '@gia-pha-viet/members';
const PROPOSAL_STORAGE_KEY = '@gia-pha-viet/member-edit-proposals';
const NOTIFICATION_PREFERENCE_STORAGE_KEY =
  '@gia-pha-viet/notification-preferences';
const LINK_REQUEST_STORAGE_KEY = '@gia-pha-viet/family-link-requests';

interface LocalAccount {
  username: string;
  password: string;
  profile?: UserProfile;
  linkedMemberId?: string;
}

type RegisterResult = 'success' | 'duplicate' | 'invalid';
type ChangePasswordResult = 'success' | 'wrong-password' | 'invalid';

export interface NotificationPreferences {
  events: boolean;
  articles: boolean;
  memberChanges: boolean;
  sound: boolean;
}

const defaultNotificationPreferences: NotificationPreferences = {
  events: true,
  articles: true,
  memberChanges: true,
  sound: true,
};

async function readSecureValueWithMigration(
  secureKey: string,
  legacyStorageKey: string,
) {
  const secureValue = await SecureStore.getItemAsync(secureKey);
  if (secureValue !== null) {
    return secureValue;
  }
  const legacyValue = await AsyncStorage.getItem(legacyStorageKey);
  if (legacyValue !== null) {
    await SecureStore.setItemAsync(secureKey, legacyValue);
    await AsyncStorage.removeItem(legacyStorageKey);
  }
  return legacyValue;
}

const demoAccount: LocalAccount = {
  username: 'namvu',
  password: '123456',
  profile: {
    fullName: 'Nam Vũ',
    nickname: 'Nam',
    gender: 'male',
    birthYear: 1994,
    hometown: 'Hà Nội',
    role: 'OWNER',
  },
  linkedMemberId: 'nam',
};

interface AppContextValue {
  hydrated: boolean;
  authenticated: boolean;
  currentUsername: string;
  currentProfile: UserProfile;
  notifications: AppNotification[];
  familyMembers: Member[];
  memberEditProposals: MemberEditProposal[];
  familyLinkRequests: FamilyLinkRequest[];
  currentLinkedMemberId?: string;
  notificationPreferences: NotificationPreferences;
  unreadCount: number;
  login: (username: string, password: string) => Promise<boolean>;
  register: (
    username: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<RegisterResult>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
    passwordConfirmation: string,
  ) => Promise<ChangePasswordResult>;
  updateProfile: (profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addNotification: (notification: AppNotification) => Promise<void>;
  addMember: (member: Member) => Promise<void>;
  createMemberEditProposal: (proposal: MemberEditProposal) => Promise<void>;
  approveMemberEditProposal: (id: string) => Promise<void>;
  rejectMemberEditProposal: (id: string) => Promise<void>;
  updateNotificationPreferences: (
    preferences: NotificationPreferences,
  ) => Promise<void>;
  createFamilyLinkRequest: (request: FamilyLinkRequest) => Promise<void>;
  approveFamilyLinkRequest: (id: string) => Promise<void>;
  rejectFamilyLinkRequest: (id: string) => Promise<void>;
  unlinkCurrentAccount: () => Promise<void>;
  resetLocalFamilyData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [accounts, setAccounts] = useState<LocalAccount[]>([demoAccount]);
  const [currentUsername, setCurrentUsername] = useState('');
  const [notifications, setNotifications] = useState(initialNotifications);
  const [familyMembers, setFamilyMembers] = useState(initialMembers);
  const [memberEditProposals, setMemberEditProposals] = useState<
    MemberEditProposal[]
  >([]);
  const [notificationPreferences, setNotificationPreferences] = useState(
    defaultNotificationPreferences,
  );
  const [familyLinkRequests, setFamilyLinkRequests] = useState<
    FamilyLinkRequest[]
  >([]);
  const currentAccount = accounts.find(
    (account) => account.username === currentUsername,
  );
  const currentProfile: UserProfile = currentAccount?.profile ?? {
    fullName: currentUsername,
    nickname: '',
    hometown: '',
    role: 'VIEWER',
  };
  const currentLinkedMemberId = currentAccount?.linkedMemberId;

  useEffect(() => {
    const hydrate = async () => {
      try {
        const [
          storedAuth,
          storedAccounts,
          storedCurrentUsername,
          storedNotifications,
          storedMembers,
          storedProposals,
          storedNotificationPreferences,
          storedLinkRequests,
        ] = await Promise.all([
          readSecureValueWithMigration(AUTH_SECURE_KEY, AUTH_STORAGE_KEY),
          readSecureValueWithMigration(ACCOUNT_SECURE_KEY, ACCOUNT_STORAGE_KEY),
          readSecureValueWithMigration(
            CURRENT_USERNAME_SECURE_KEY,
            CURRENT_USERNAME_STORAGE_KEY,
          ),
          AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY),
          AsyncStorage.getItem(MEMBER_STORAGE_KEY),
          AsyncStorage.getItem(PROPOSAL_STORAGE_KEY),
          AsyncStorage.getItem(NOTIFICATION_PREFERENCE_STORAGE_KEY),
          AsyncStorage.getItem(LINK_REQUEST_STORAGE_KEY),
        ]);
        setAuthenticated(storedAuth === 'true');
        setCurrentUsername(
          storedCurrentUsername ??
            (storedAuth === 'true' ? demoAccount.username : ''),
        );
        if (storedAccounts) {
          const parsedAccounts = JSON.parse(storedAccounts) as LocalAccount[];
          setAccounts(
            parsedAccounts.some((account) => account.username === demoAccount.username)
              ? parsedAccounts.map((account) =>
                  account.username === demoAccount.username
                    ? {
                        ...demoAccount,
                        ...account,
                        profile: account.profile ?? demoAccount.profile,
                        linkedMemberId:
                          account.linkedMemberId ?? demoAccount.linkedMemberId,
                      }
                    : account,
                )
              : [demoAccount, ...parsedAccounts],
          );
        }
        if (storedNotifications) {
          setNotifications(JSON.parse(storedNotifications) as AppNotification[]);
        }
        if (storedMembers) {
          setFamilyMembers(JSON.parse(storedMembers) as Member[]);
        }
        if (storedProposals) {
          setMemberEditProposals(
            JSON.parse(storedProposals) as MemberEditProposal[],
          );
        }
        if (storedNotificationPreferences) {
          setNotificationPreferences(
            JSON.parse(storedNotificationPreferences) as NotificationPreferences,
          );
        }
        if (storedLinkRequests) {
          setFamilyLinkRequests(
            JSON.parse(storedLinkRequests) as FamilyLinkRequest[],
          );
        }
      } catch {
        setAuthenticated(false);
        setAccounts([demoAccount]);
        setCurrentUsername('');
        setNotifications(initialNotifications);
        setFamilyMembers(initialMembers);
        setMemberEditProposals([]);
        setNotificationPreferences(defaultNotificationPreferences);
        setFamilyLinkRequests([]);
      } finally {
        setHydrated(true);
      }
    };

    void hydrate();
  }, []);

  const login = async (username: string, password: string) => {
    const normalizedUsername = username.trim().toLowerCase();
    const accountExists = accounts.some(
      (account) =>
        account.username.toLowerCase() === normalizedUsername &&
        account.password === password,
    );
    if (!accountExists) {
      return false;
    }

    await Promise.all([
      SecureStore.setItemAsync(AUTH_SECURE_KEY, 'true'),
      SecureStore.setItemAsync(CURRENT_USERNAME_SECURE_KEY, normalizedUsername),
    ]);
    setCurrentUsername(normalizedUsername);
    setAuthenticated(true);
    return true;
  };

  const register = async (
    username: string,
    password: string,
    passwordConfirmation: string,
  ): Promise<RegisterResult> => {
    const normalizedUsername = username.trim().toLowerCase();
    if (
      normalizedUsername.length < 4 ||
      !/^[a-z0-9._]+$/.test(normalizedUsername) ||
      password.length < 6 ||
      password !== passwordConfirmation
    ) {
      return 'invalid';
    }
    if (
      accounts.some(
        (account) => account.username.toLowerCase() === normalizedUsername,
      )
    ) {
      return 'duplicate';
    }

    const nextAccounts = [...accounts, { username: normalizedUsername, password }];
    await Promise.all([
      SecureStore.setItemAsync(ACCOUNT_SECURE_KEY, JSON.stringify(nextAccounts)),
      SecureStore.setItemAsync(AUTH_SECURE_KEY, 'true'),
      SecureStore.setItemAsync(CURRENT_USERNAME_SECURE_KEY, normalizedUsername),
    ]);
    setAccounts(nextAccounts);
    setCurrentUsername(normalizedUsername);
    setAuthenticated(true);
    return 'success';
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
    passwordConfirmation: string,
  ): Promise<ChangePasswordResult> => {
    const accountIndex = accounts.findIndex(
      (account) => account.username === currentUsername,
    );
    if (accountIndex < 0 || accounts[accountIndex].password !== currentPassword) {
      return 'wrong-password';
    }
    if (newPassword.length < 6 || newPassword !== passwordConfirmation) {
      return 'invalid';
    }

    const nextAccounts = accounts.map((account, index) =>
      index === accountIndex ? { ...account, password: newPassword } : account,
    );
    setAccounts(nextAccounts);
    await SecureStore.setItemAsync(
      ACCOUNT_SECURE_KEY,
      JSON.stringify(nextAccounts),
    );
    return 'success';
  };

  const updateProfile = async (profile: UserProfile) => {
    const nextAccounts = accounts.map((account) =>
      account.username === currentUsername ? { ...account, profile } : account,
    );
    setAccounts(nextAccounts);
    await SecureStore.setItemAsync(
      ACCOUNT_SECURE_KEY,
      JSON.stringify(nextAccounts),
    );
  };

  const logout = async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(AUTH_SECURE_KEY),
      SecureStore.deleteItemAsync(CURRENT_USERNAME_SECURE_KEY),
    ]);
    setCurrentUsername('');
    setAuthenticated(false);
  };

  const persistNotifications = async (nextNotifications: AppNotification[]) => {
    setNotifications(nextNotifications);
    await AsyncStorage.setItem(
      NOTIFICATION_STORAGE_KEY,
      JSON.stringify(nextNotifications),
    );
  };

  const markAllNotificationsRead = async () => {
    await persistNotifications(
      notifications.map((notification) => ({ ...notification, unread: false })),
    );
  };

  const markNotificationRead = async (id: string) => {
    await persistNotifications(
      notifications.map((notification) =>
        notification.id === id ? { ...notification, unread: false } : notification,
      ),
    );
  };

  const addNotification = async (notification: AppNotification) => {
    const preferenceEnabled =
      notification.type === 'event'
        ? notificationPreferences.events
        : notification.type === 'article'
          ? notificationPreferences.articles
          : notification.type === 'member'
            ? notificationPreferences.memberChanges
            : true;
    if (!preferenceEnabled) {
      return;
    }
    await persistNotifications([notification, ...notifications]);
  };

  const addMember = async (member: Member) => {
    const nextMembers = [
      member,
      ...familyMembers.map((existingMember) =>
        existingMember.id === member.fatherId ||
        existingMember.id === member.motherId
          ? {
              ...existingMember,
              childIds: existingMember.childIds.includes(member.id)
                ? existingMember.childIds
                : [...existingMember.childIds, member.id],
            }
          : existingMember,
      ),
    ];
    setFamilyMembers(nextMembers);
    await AsyncStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(nextMembers));
  };

  const persistProposals = async (proposals: MemberEditProposal[]) => {
    setMemberEditProposals(proposals);
    await AsyncStorage.setItem(PROPOSAL_STORAGE_KEY, JSON.stringify(proposals));
  };

  const createMemberEditProposal = async (proposal: MemberEditProposal) => {
    await persistProposals([proposal, ...memberEditProposals]);
  };

  const approveMemberEditProposal = async (id: string) => {
    const proposal = memberEditProposals.find((item) => item.id === id);
    if (!proposal || proposal.status !== 'pending') {
      return;
    }
    const nextMembers = familyMembers.map((member) =>
      member.id === proposal.memberId
        ? { ...member, ...proposal.changes }
        : member,
    );
    const nextProposals = memberEditProposals.map((item) =>
      item.id === id ? { ...item, status: 'approved' as const } : item,
    );
    setFamilyMembers(nextMembers);
    await Promise.all([
      AsyncStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(nextMembers)),
      persistProposals(nextProposals),
      addNotification({
        id: `proposal-approved-${Date.now()}`,
        type: 'member',
        title: 'Đề xuất đã được duyệt',
        message: `Hồ sơ ${proposal.memberName} đã được cập nhật.`,
        time: 'Vừa xong',
        unread: true,
      }),
    ]);
  };

  const rejectMemberEditProposal = async (id: string) => {
    const proposal = memberEditProposals.find((item) => item.id === id);
    if (!proposal || proposal.status !== 'pending') {
      return;
    }
    await Promise.all([
      persistProposals(
        memberEditProposals.map((item) =>
          item.id === id ? { ...item, status: 'rejected' as const } : item,
        ),
      ),
      addNotification({
        id: `proposal-rejected-${Date.now()}`,
        type: 'member',
        title: 'Đề xuất chưa được chấp nhận',
        message: `Đề xuất chỉnh sửa hồ sơ ${proposal.memberName} đã bị từ chối.`,
        time: 'Vừa xong',
        unread: true,
      }),
    ]);
  };

  const updateNotificationPreferences = async (
    preferences: NotificationPreferences,
  ) => {
    setNotificationPreferences(preferences);
    await AsyncStorage.setItem(
      NOTIFICATION_PREFERENCE_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  };

  const persistLinkRequests = async (requests: FamilyLinkRequest[]) => {
    setFamilyLinkRequests(requests);
    await AsyncStorage.setItem(LINK_REQUEST_STORAGE_KEY, JSON.stringify(requests));
  };

  const createFamilyLinkRequest = async (request: FamilyLinkRequest) => {
    const nextRequests = [
      request,
      ...familyLinkRequests.filter(
        (item) =>
          item.username !== request.username || item.status === 'approved',
      ),
    ];
    await Promise.all([
      persistLinkRequests(nextRequests),
      addNotification({
        id: `link-request-${Date.now()}`,
        type: 'link',
        title: 'Đã gửi yêu cầu liên kết',
        message: `Yêu cầu liên kết với hồ sơ ${request.memberName} đang chờ xét duyệt.`,
        time: 'Vừa xong',
        unread: true,
      }),
    ]);
  };

  const approveFamilyLinkRequest = async (id: string) => {
    const request = familyLinkRequests.find((item) => item.id === id);
    if (!request || request.status !== 'pending') return;
    const nextAccounts = accounts.map((account) =>
      account.username === request.username
        ? { ...account, linkedMemberId: request.memberId }
        : account,
    );
    const nextRequests = familyLinkRequests.map((item) =>
      item.id === id ? { ...item, status: 'approved' as const } : item,
    );
    setAccounts(nextAccounts);
    await Promise.all([
      SecureStore.setItemAsync(ACCOUNT_SECURE_KEY, JSON.stringify(nextAccounts)),
      persistLinkRequests(nextRequests),
      addNotification({
        id: `link-approved-${Date.now()}`,
        type: 'link',
        title: 'Yêu cầu liên kết đã được duyệt',
        message: `${request.username} đã liên kết với hồ sơ ${request.memberName}.`,
        time: 'Vừa xong',
        unread: true,
      }),
    ]);
  };

  const rejectFamilyLinkRequest = async (id: string) => {
    const request = familyLinkRequests.find((item) => item.id === id);
    if (!request || request.status !== 'pending') return;
    await Promise.all([
      persistLinkRequests(
        familyLinkRequests.map((item) =>
          item.id === id ? { ...item, status: 'rejected' as const } : item,
        ),
      ),
      addNotification({
        id: `link-rejected-${Date.now()}`,
        type: 'link',
        title: 'Yêu cầu liên kết bị từ chối',
        message: `Yêu cầu liên kết với ${request.memberName} chưa được chấp nhận.`,
        time: 'Vừa xong',
        unread: true,
      }),
    ]);
  };

  const unlinkCurrentAccount = async () => {
    const nextAccounts = accounts.map((account) =>
      account.username === currentUsername
        ? { ...account, linkedMemberId: undefined }
        : account,
    );
    setAccounts(nextAccounts);
    await SecureStore.setItemAsync(
      ACCOUNT_SECURE_KEY,
      JSON.stringify(nextAccounts),
    );
  };

  const resetLocalFamilyData = async () => {
    setFamilyMembers(initialMembers);
    setNotifications(initialNotifications);
    setMemberEditProposals([]);
    setFamilyLinkRequests([]);
    await Promise.all([
      AsyncStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(initialMembers)),
      AsyncStorage.setItem(
        NOTIFICATION_STORAGE_KEY,
        JSON.stringify(initialNotifications),
      ),
      AsyncStorage.removeItem(PROPOSAL_STORAGE_KEY),
      AsyncStorage.removeItem(LINK_REQUEST_STORAGE_KEY),
    ]);
  };

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      authenticated,
      currentUsername,
      currentProfile,
      familyMembers,
      familyLinkRequests,
      currentLinkedMemberId,
      memberEditProposals,
      notificationPreferences,
      notifications,
      unreadCount: notifications.filter((notification) => notification.unread).length,
      login,
      register,
      changePassword,
      updateProfile,
      logout,
      markAllNotificationsRead,
      markNotificationRead,
      addNotification,
      addMember,
      createMemberEditProposal,
      approveMemberEditProposal,
      rejectMemberEditProposal,
      updateNotificationPreferences,
      createFamilyLinkRequest,
      approveFamilyLinkRequest,
      rejectFamilyLinkRequest,
      unlinkCurrentAccount,
      resetLocalFamilyData,
    }),
    [
      accounts,
      authenticated,
      currentUsername,
      familyMembers,
      familyLinkRequests,
      hydrated,
      memberEditProposals,
      notificationPreferences,
      notifications,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp phải được sử dụng bên trong AppProvider.');
  }
  return context;
}
