import { BottomTabNavigationProp, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BottomTabBar } from '../components/BottomTabBar';
import { ActivitiesScreen } from '../screens/ActivitiesScreen';
import { ActivityDetailScreen } from '../screens/ActivityDetailScreen';
import { ActivityEditorScreen } from '../screens/ActivityEditorScreen';
import { EventCalendarScreen } from '../screens/EventCalendarScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { AccountNavigator } from './AccountNavigator';
import { FamilyNavigator } from './FamilyNavigator';
import { ScreenShell } from './ScreenShell';
import {
  ActivitiesStackParamList,
  HomeStackParamList,
  MainTabParamList,
  NotificationsStackParamList,
} from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const ActivitiesStack =
  createNativeStackNavigator<ActivitiesStackParamList>();
const NotificationsStack =
  createNativeStackNavigator<NotificationsStackParamList>();

function HomeNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home">
        {({ navigation }) => (
          <ScreenShell withinTab>
            <HomeScreen
              onNavigate={(tab) => {
                const tabs = navigation.getParent() as
                  | BottomTabNavigationProp<MainTabParamList>
                  | undefined;
                const target = {
                  home: 'HomeTab',
                  family: 'FamilyTab',
                  activities: 'ActivitiesTab',
                  notifications: 'NotificationsTab',
                  account: 'AccountTab',
                } as const;
                tabs?.navigate(target[tab]);
              }}
            />
          </ScreenShell>
        )}
      </HomeStack.Screen>
    </HomeStack.Navigator>
  );
}

function ActivitiesNavigator() {
  return (
    <ActivitiesStack.Navigator screenOptions={{ headerShown: false }}>
      <ActivitiesStack.Screen name="Activities">
        {({ navigation }) => (
          <ScreenShell withinTab>
            <ActivitiesScreen
              onCreate={(kind) =>
                navigation.navigate('ActivityEditor', { kind: kind === 'events' ? 'event' : kind === 'articles' ? 'article' : 'album' })
              }
              onOpenCalendar={() => navigation.navigate('EventCalendar')}
              onOpenAlbum={(item) =>
                navigation.navigate('ActivityDetail', {
                  selection: { kind: 'album', item },
                })
              }
              onOpenArticle={(item) =>
                navigation.navigate('ActivityDetail', {
                  selection: { kind: 'article', item },
                })
              }
              onOpenEvent={(item) =>
                navigation.navigate('ActivityDetail', {
                  selection: { kind: 'event', item },
                })
              }
            />
          </ScreenShell>
        )}
      </ActivitiesStack.Screen>
      <ActivitiesStack.Screen name="ActivityDetail">
        {({ navigation, route }) => (
          <ScreenShell>
            <ActivityDetailScreen
              onBack={() => navigation.goBack()}
              onEdit={(selection) => navigation.navigate('ActivityEditor', { kind: selection.kind, selection })}
              selection={route.params.selection}
            />
          </ScreenShell>
        )}
      </ActivitiesStack.Screen>
      <ActivitiesStack.Screen name="ActivityEditor">
        {({ navigation, route }) => (
          <ScreenShell>
            <ActivityEditorScreen
              kind={route.params.kind}
              selection={route.params.selection}
              onBack={() => navigation.goBack()}
              onSaved={() => navigation.popToTop()}
            />
          </ScreenShell>
        )}
      </ActivitiesStack.Screen>
      <ActivitiesStack.Screen name="EventCalendar">
        {({ navigation }) => (
          <ScreenShell>
            <EventCalendarScreen
              onBack={() => navigation.goBack()}
              onOpenEvent={(item) => navigation.navigate('ActivityDetail', { selection: { kind: 'event', item } })}
            />
          </ScreenShell>
        )}
      </ActivitiesStack.Screen>
    </ActivitiesStack.Navigator>
  );
}

function NotificationsNavigator() {
  return (
    <NotificationsStack.Navigator screenOptions={{ headerShown: false }}>
      <NotificationsStack.Screen name="Notifications">
        {() => (
          <ScreenShell withinTab>
            <NotificationsScreen />
          </ScreenShell>
        )}
      </NotificationsStack.Screen>
    </NotificationsStack.Navigator>
  );
}

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BottomTabBar {...props} />}
    >
      <Tab.Screen
        component={HomeNavigator}
        name="HomeTab"
        options={{ title: 'Trang chủ' }}
      />
      <Tab.Screen
        component={FamilyNavigator}
        name="FamilyTab"
        options={{ title: 'Gia phả' }}
      />
      <Tab.Screen
        component={ActivitiesNavigator}
        name="ActivitiesTab"
        options={{ title: 'Hoạt động' }}
      />
      <Tab.Screen
        component={NotificationsNavigator}
        name="NotificationsTab"
        options={{ title: 'Thông báo' }}
      />
      <Tab.Screen
        component={AccountNavigator}
        name="AccountTab"
        options={{ title: 'Tài khoản' }}
      />
    </Tab.Navigator>
  );
}
