import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ScreenShell } from './ScreenShell';
import { AuthStackParamList } from './types';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login">
        {({ navigation }) => (
          <ScreenShell>
            <LoginScreen onRegister={() => navigation.navigate('Register')} />
          </ScreenShell>
        )}
      </Stack.Screen>
      <Stack.Screen name="Register">
        {({ navigation }) => (
          <ScreenShell>
            <RegisterScreen onBackToLogin={() => navigation.goBack()} />
          </ScreenShell>
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
