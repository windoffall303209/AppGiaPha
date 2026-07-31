import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  backendService,
  WorkspaceData,
} from '../services/backendService';
import {
  isSupabaseConfigured,
  supabase,
} from '../services/supabaseClient';
import {
  AppNotification,
  Album,
  Article,
  Family,
  FamilyLinkRequest,
  Member,
  MemberEditProposal,
  FamilyEvent,
  MediaAsset,
  UserProfile,
} from '../types';

export type RegisterResult = 'success' | 'duplicate' | 'invalid';
export type ChangePasswordResult = 'success' | 'wrong-password' | 'invalid';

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

const emptyProfile: UserProfile = {
  fullName: '',
  nickname: '',
  hometown: '',
  role: 'VIEWER',
};

interface AppContextValue {
  hydrated: boolean;
  authenticated: boolean;
  backendReady: boolean;
  backendError?: string;
  currentUserId?: string;
  currentUsername: string;
  currentProfile: UserProfile;
  families: Family[];
  activeFamily?: Family;
  notifications: AppNotification[];
  familyMembers: Member[];
  memberEditProposals: MemberEditProposal[];
  familyLinkRequests: FamilyLinkRequest[];
  events: FamilyEvent[];
  articles: Article[];
  albums: Album[];
  currentLinkedMemberId?: string;
  notificationPreferences: NotificationPreferences;
  unreadCount: number;
  canAddMember: boolean;
  canReviewRequests: boolean;
  canManageFamily: boolean;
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
  switchActiveFamily: (familyId: string) => Promise<void>;
  createFamily: (input: Pick<Family, 'name' | 'code' | 'origin'> & Partial<Pick<Family, 'description' | 'foundedYear'>>) => Promise<Family>;
  updateFamily: (family: Family) => Promise<Family>;
  deleteFamily: (familyId: string) => Promise<void>;
  updateFamilyDashboard: (input: Pick<Family, 'dashboardTitle' | 'dashboardMessage' | 'marqueeMessage' | 'dashboardImageUrl'>) => Promise<Family>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addNotification: (notification: AppNotification) => Promise<void>;
  addMember: (member: Member) => Promise<Member>;
  updateMember: (member: Member) => Promise<Member>;
  deleteMember: (memberId: string) => Promise<void>;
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
  searchFamilies: (query: string) => Promise<Family[]>;
  listFamilyCandidates: (familyId: string) => Promise<Member[]>;
  saveEvent: (event: Partial<FamilyEvent> & { title: string; startsAt: string }) => Promise<FamilyEvent>;
  saveArticle: (article: Partial<Article> & { title: string }) => Promise<Article>;
  saveAlbum: (album: Partial<Album> & { title: string }) => Promise<Album>;
  deleteActivity: (kind: 'event' | 'article' | 'album', id: string) => Promise<void>;
  deleteMedia: (media: MediaAsset) => Promise<void>;
  updateMediaCaption: (media: MediaAsset, caption: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Không thể kết nối máy chủ.';
}

export function AppProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [backendError, setBackendError] = useState<string>();
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(null);

  const clearWorkspace = useCallback(() => {
    setWorkspace(null);
    setAuthenticated(false);
  }, []);

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setBackendError(
        'Ứng dụng chưa được cấu hình Supabase. Hãy khai báo biến môi trường trong tệp .env.',
      );
      return;
    }

    try {
      const nextWorkspace = await backendService.getWorkspace();
      setWorkspace(nextWorkspace);
      setAuthenticated(Boolean(nextWorkspace));
      setBackendError(undefined);
    } catch (error) {
      setBackendError(errorMessage(error));
      throw error;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const hydrate = async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (mounted) {
          setBackendError(
            'Thiếu cấu hình Supabase. Sao chép .env.example thành .env và điền URL cùng Publishable Key.',
          );
          setHydrated(true);
        }
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (data.session) {
          const nextWorkspace = await backendService.getWorkspace();
          if (mounted) {
            setWorkspace(nextWorkspace);
            setAuthenticated(Boolean(nextWorkspace));
          }
        }
      } catch (error) {
        if (mounted) {
          setBackendError(errorMessage(error));
          clearWorkspace();
        }
      } finally {
        if (mounted) setHydrated(true);
      }
    };

    void hydrate();
    const { data: authListener } = supabase?.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT' || !session) {
          clearWorkspace();
        } else {
          setAuthenticated(true);
        }
      },
    ) ?? { data: { subscription: undefined } };

    return () => {
      mounted = false;
      authListener.subscription?.unsubscribe();
    };
  }, [clearWorkspace]);

  const login = async (username: string, password: string) => {
    try {
      const success = await backendService.login(username, password);
      if (success) await refreshData();
      return success;
    } catch (error) {
      setBackendError(errorMessage(error));
      return false;
    }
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

    try {
      const result = await backendService.register(
        normalizedUsername,
        password,
      );
      if (result === 'success') await refreshData();
      return result;
    } catch (error) {
      setBackendError(errorMessage(error));
      return 'invalid';
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
    passwordConfirmation: string,
  ): Promise<ChangePasswordResult> => {
    if (newPassword.length < 6 || newPassword !== passwordConfirmation) {
      return 'invalid';
    }
    try {
      return await backendService.changePassword(
        currentPassword,
        newPassword,
      );
    } catch (error) {
      setBackendError(errorMessage(error));
      return 'invalid';
    }
  };

  const updateProfile = async (profile: UserProfile) => {
    await backendService.updateProfile(profile);
    await refreshData();
  };

  const switchActiveFamily = async (familyId: string) => {
    await backendService.switchActiveFamily(familyId);
    await refreshData();
  };

  const createFamily = async (input: Pick<Family, 'name' | 'code' | 'origin'> & Partial<Pick<Family, 'description' | 'foundedYear'>>) => {
    const family = await backendService.createFamily(input);
    await refreshData();
    return family;
  };

  const updateFamily = async (family: Family) => {
    const updated = await backendService.updateFamily(family);
    await refreshData();
    return updated;
  };

  const deleteFamily = async (familyId: string) => {
    await backendService.deleteFamily(familyId);
    await refreshData();
  };

  const updateFamilyDashboard = async (input: Pick<Family, 'dashboardTitle' | 'dashboardMessage' | 'marqueeMessage' | 'dashboardImageUrl'>) => {
    const familyId = requireFamilyId();
    const updated = await backendService.updateFamilyDashboard(familyId, input);
    await refreshData();
    return updated;
  };

  const logout = async () => {
    try {
      await backendService.logout();
    } finally {
      clearWorkspace();
    }
  };

  const markAllNotificationsRead = async () => {
    await backendService.markAllNotificationsRead();
    await refreshData();
  };

  const markNotificationRead = async (id: string) => {
    await backendService.markNotificationRead(id);
    await refreshData();
  };

  const addNotification = async (notification: AppNotification) => {
    const preferences =
      workspace?.notificationPreferences ?? defaultNotificationPreferences;
    const enabled =
      notification.type === 'event'
        ? preferences.events
        : notification.type === 'article'
          ? preferences.articles
          : notification.type === 'member'
            ? preferences.memberChanges
            : true;
    if (!enabled) return;
    await backendService.addNotification(
      notification,
      workspace?.activeFamily?.id,
    );
    await refreshData();
  };

  const requireFamilyId = () => {
    const familyId = workspace?.activeFamily?.id;
    if (!familyId) throw new Error('Bạn chưa chọn cây gia phả.');
    return familyId;
  };

  const addMember = async (member: Member) => {
    if (!workspace || !['OWNER', 'EDITOR'].includes(workspace.profile.role)) {
      throw new Error('Bạn không có quyền thêm thành viên.');
    }
    const created = await backendService.addMember(requireFamilyId(), member);
    await refreshData();
    return created;
  };

  const updateMember = async (member: Member) => {
    if (!workspace || !['OWNER', 'EDITOR'].includes(workspace.profile.role)) {
      throw new Error('Bạn không có quyền cập nhật thành viên.');
    }
    const updated = await backendService.updateMember(requireFamilyId(), member);
    await refreshData();
    return updated;
  };

  const deleteMember = async (memberId: string) => {
    if (workspace?.profile.role !== 'OWNER') {
      throw new Error('Chỉ Chủ cây được xóa thành viên.');
    }
    await backendService.deleteMember(requireFamilyId(), memberId);
    await refreshData();
  };

  const saveEvent = async (event: Partial<FamilyEvent> & { title: string; startsAt: string }) => {
    const result = await backendService.saveEvent(requireFamilyId(), event);
    await refreshData();
    return result;
  };

  const saveArticle = async (article: Partial<Article> & { title: string }) => {
    const result = await backendService.saveArticle(requireFamilyId(), article);
    await refreshData();
    return result;
  };

  const saveAlbum = async (album: Partial<Album> & { title: string }) => {
    const result = await backendService.saveAlbum(requireFamilyId(), album);
    await refreshData();
    return result;
  };

  const deleteActivity = async (kind: 'event' | 'article' | 'album', id: string) => {
    await backendService.deleteActivity(kind, id);
    await refreshData();
  };

  const deleteMedia = async (media: MediaAsset) => {
    await backendService.deleteMedia(media);
    await refreshData();
  };

  const updateMediaCaption = async (media: MediaAsset, caption: string) => {
    await backendService.updateMediaCaption(media, caption);
    await refreshData();
  };

  const createMemberEditProposal = async (
    proposal: MemberEditProposal,
  ) => {
    await backendService.createMemberEditProposal(
      requireFamilyId(),
      proposal,
    );
    await refreshData();
  };

  const reviewMemberEditProposal = async (id: string, approve: boolean) => {
    if (workspace?.profile.role !== 'OWNER') {
      throw new Error('Chỉ Chủ cây được duyệt yêu cầu.');
    }
    await backendService.reviewMemberEditProposal(id, approve);
    await refreshData();
  };

  const updateNotificationPreferences = async (
    preferences: NotificationPreferences,
  ) => {
    await backendService.updateNotificationPreferences(preferences);
    await refreshData();
  };

  const createFamilyLinkRequest = async (request: FamilyLinkRequest) => {
    const familyId = request.familyId;
    if (!familyId) throw new Error('Thiếu thông tin cây gia phả.');
    await backendService.createFamilyLinkRequest(familyId, request.memberId);
    await refreshData();
  };

  const reviewFamilyLinkRequest = async (id: string, approve: boolean) => {
    if (workspace?.profile.role !== 'OWNER') {
      throw new Error('Chỉ Chủ cây được duyệt yêu cầu.');
    }
    await backendService.reviewFamilyLinkRequest(id, approve);
    await refreshData();
  };

  const unlinkCurrentAccount = async () => {
    await backendService.unlinkCurrentAccount(requireFamilyId());
    await refreshData();
  };

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      authenticated,
      backendReady: isSupabaseConfigured,
      backendError,
      currentUserId: workspace?.userId,
      currentUsername: workspace?.username ?? '',
      currentProfile: workspace?.profile ?? emptyProfile,
      families: workspace?.families ?? [],
      activeFamily: workspace?.activeFamily,
      familyMembers: workspace?.members ?? [],
      familyLinkRequests: workspace?.linkRequests ?? [],
      events: workspace?.events ?? [],
      articles: workspace?.articles ?? [],
      albums: workspace?.albums ?? [],
      currentLinkedMemberId: workspace?.linkedMemberId,
      memberEditProposals: workspace?.proposals ?? [],
      notificationPreferences:
        workspace?.notificationPreferences ?? defaultNotificationPreferences,
      notifications: workspace?.notifications ?? [],
      unreadCount:
        workspace?.notifications.filter((notification) => notification.unread)
          .length ?? 0,
      canAddMember: ['OWNER', 'EDITOR'].includes(
        workspace?.profile.role ?? 'VIEWER',
      ),
      canReviewRequests: workspace?.profile.role === 'OWNER',
      canManageFamily: workspace?.profile.role === 'OWNER',
      login,
      register,
      changePassword,
      updateProfile,
      switchActiveFamily,
      createFamily,
      updateFamily,
      deleteFamily,
      updateFamilyDashboard,
      logout,
      refreshData,
      markAllNotificationsRead,
      markNotificationRead,
      addNotification,
      addMember,
      updateMember,
      deleteMember,
      createMemberEditProposal,
      approveMemberEditProposal: (id) =>
        reviewMemberEditProposal(id, true),
      rejectMemberEditProposal: (id) =>
        reviewMemberEditProposal(id, false),
      updateNotificationPreferences,
      createFamilyLinkRequest,
      approveFamilyLinkRequest: (id) =>
        reviewFamilyLinkRequest(id, true),
      rejectFamilyLinkRequest: (id) =>
        reviewFamilyLinkRequest(id, false),
      unlinkCurrentAccount,
      searchFamilies: backendService.searchFamilies,
      listFamilyCandidates: backendService.listFamilyCandidates,
      saveEvent,
      saveArticle,
      saveAlbum,
      deleteActivity,
      deleteMedia,
      updateMediaCaption,
    }),
    [
      authenticated,
      backendError,
      hydrated,
      workspace,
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
