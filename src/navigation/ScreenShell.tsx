import { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme/tokens';

interface ScreenShellProps extends PropsWithChildren {
  withinTab?: boolean;
}

export function ScreenShell({
  children,
  withinTab = false,
}: ScreenShellProps) {
  return (
    <SafeAreaView
      edges={withinTab ? ['top'] : ['top', 'bottom']}
      style={styles.container}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
});
