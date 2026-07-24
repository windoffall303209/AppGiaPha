import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppButton } from './src/components/AppButton';
import { AppText } from './src/components/AppText';
import { LoginScreen } from './src/screens/LoginScreen';
import { AppProvider, useApp } from './src/state/AppContext';
import { colors, spacing } from './src/theme/tokens';

void SplashScreen.preventAutoHideAsync();

function AppContent() {
  const { authenticated, hydrated, logout } = useApp();

  if (!hydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.brand} size="large" />
      </View>
    );
  }

  if (!authenticated) {
    return <LoginScreen />;
  }

  return (
    <View style={styles.placeholder}>
      <AppText variant="heading1">Gia Phả Việt</AppText>
      <AppText color={colors.textSecondary} style={styles.placeholderCopy}>
        Phiên đăng nhập đã được lưu. Các màn hình chính đang được kết nối.
      </AppText>
      <AppButton label="Đăng xuất" onPress={() => void logout()} variant="outline" />
    </View>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppProvider>
        <AppContent />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    flex: 1,
    justifyContent: 'center',
  },
  placeholder: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    flex: 1,
    gap: spacing.xl,
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  placeholderCopy: {
    textAlign: 'center',
  },
});
