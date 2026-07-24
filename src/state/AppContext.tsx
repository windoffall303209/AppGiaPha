import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

import { initialNotifications } from '../data/mockData';
import { AppNotification } from '../types';

const AUTH_STORAGE_KEY = '@gia-pha-viet/authenticated';
const NOTIFICATION_STORAGE_KEY = '@gia-pha-viet/notifications';

interface AppContextValue {
  hydrated: boolean;
  authenticated: boolean;
  notifications: AppNotification[];
  unreadCount: number;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  addNotification: (notification: AppNotification) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const [storedAuth, storedNotifications] = await Promise.all([
          AsyncStorage.getItem(AUTH_STORAGE_KEY),
          AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY),
        ]);
        setAuthenticated(storedAuth === 'true');
        if (storedNotifications) {
          setNotifications(JSON.parse(storedNotifications) as AppNotification[]);
        }
      } catch {
        setAuthenticated(false);
        setNotifications(initialNotifications);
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

  const addNotification = async (notification: AppNotification) => {
    await persistNotifications([notification, ...notifications]);
  };

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      authenticated,
      notifications,
      unreadCount: notifications.filter((notification) => notification.unread).length,
      login,
      logout,
      markAllNotificationsRead,
      addNotification,
    }),
    [authenticated, hydrated, notifications],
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

