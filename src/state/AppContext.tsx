import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

import { initialNotifications, members as initialMembers } from '../data/mockData';
import { AppNotification, Member } from '../types';

const AUTH_STORAGE_KEY = '@gia-pha-viet/authenticated';
const NOTIFICATION_STORAGE_KEY = '@gia-pha-viet/notifications';
const MEMBER_STORAGE_KEY = '@gia-pha-viet/members';

interface AppContextValue {
  hydrated: boolean;
  authenticated: boolean;
  notifications: AppNotification[];
  familyMembers: Member[];
  unreadCount: number;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  addNotification: (notification: AppNotification) => Promise<void>;
  addMember: (member: Member) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [familyMembers, setFamilyMembers] = useState(initialMembers);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const [storedAuth, storedNotifications, storedMembers] = await Promise.all([
          AsyncStorage.getItem(AUTH_STORAGE_KEY),
          AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY),
          AsyncStorage.getItem(MEMBER_STORAGE_KEY),
        ]);
        setAuthenticated(storedAuth === 'true');
        if (storedNotifications) {
          setNotifications(JSON.parse(storedNotifications) as AppNotification[]);
        }
        if (storedMembers) {
          setFamilyMembers(JSON.parse(storedMembers) as Member[]);
        }
      } catch {
        setAuthenticated(false);
        setNotifications(initialNotifications);
        setFamilyMembers(initialMembers);
      } finally {
        setHydrated(true);
      }
    };

    void hydrate();
  }, []);

  const login = async (username: string, password: string) => {
    if (!username.trim() || password.trim().length < 4) {
      return false;
    }

    await AsyncStorage.setItem(AUTH_STORAGE_KEY, 'true');
    setAuthenticated(true);
    return true;
  };

  const logout = async () => {
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, 'false');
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
    await persistNotifications([notification, ...notifications]);
  };

  const addMember = async (member: Member) => {
    const nextMembers = [member, ...familyMembers];
    setFamilyMembers(nextMembers);
    await AsyncStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(nextMembers));
  };

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      authenticated,
      familyMembers,
      notifications,
      unreadCount: notifications.filter((notification) => notification.unread).length,
      login,
      logout,
      markAllNotificationsRead,
      markNotificationRead,
      addNotification,
      addMember,
    }),
    [authenticated, familyMembers, hydrated, notifications],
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
