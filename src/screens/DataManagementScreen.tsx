import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

interface DataManagementScreenProps {
  onBack: () => void;
}

export function DataManagementScreen({ onBack }: DataManagementScreenProps) {
  const {
    currentUsername,
    familyLinkRequests,
    familyMembers,
    memberEditProposals,
    notifications,
    refreshData,
  } = useApp();

  const exportData = () =>
    Share.share({
      title: 'Sao lưu Gia Phả Việt',
      message: JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          exportedBy: currentUsername,
          version: 1,
          familyMembers,
          memberEditProposals,
          familyLinkRequests,
          notifications,
        },
        null,
        2,
      ),
    });

  const synchronizeData = () => {
    Alert.alert(
      'Làm mới dữ liệu?',
      'Ứng dụng sẽ đọc lại thành viên, yêu cầu và thông báo mới nhất từ database trên thiết bị.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Làm mới',
          onPress: async () => {
            await refreshData();
            Alert.alert('Đã làm mới', 'Dữ liệu mới nhất đã được đọc từ SQLite.');
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Dữ liệu & sao lưu" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summary}>
          <Ionicons color={colors.brand} name="server-outline" size={28} />
          <View style={styles.summaryCopy}>
            <AppText variant="title">Dữ liệu trên thiết bị</AppText>
            <AppText color={colors.textSecondary}>
              {familyMembers.length} thành viên · {memberEditProposals.length} yêu cầu
            </AppText>
          </View>
        </View>

        <View style={styles.actions}>
          <DataAction
            description="Chia sẻ bản sao JSON để lưu trữ hoặc gửi sang thiết bị khác."
            icon="download-outline"
            label="Xuất bản sao dữ liệu"
            onPress={() => void exportData()}
          />
          <DataAction
            description="Đọc lại thành viên, hoạt động và yêu cầu mới nhất từ database SQLite cục bộ."
            icon="refresh-outline"
            label="Làm mới dữ liệu"
            onPress={synchronizeData}
          />
        </View>

        <View style={styles.note}>
          <AppText color={colors.brand} variant="label">
            LƯU Ý
          </AppText>
          <AppText color={colors.textSecondary} variant="caption">
            Bản sao hiện dùng định dạng JSON. Nhập dữ liệu Excel, GEDCOM và đồng bộ
            đám mây chưa được hỗ trợ trong phiên bản độc lập này.
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

interface DataActionProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  description: string;
  onPress: () => void;
  destructive?: boolean;
}

function DataAction({
  icon,
  label,
  description,
  onPress,
  destructive = false,
}: DataActionProps) {
  const foreground = destructive ? colors.error : colors.brand;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <View style={styles.actionIcon}>
        <Ionicons color={foreground} name={icon} size={23} />
      </View>
      <View style={styles.actionCopy}>
        <AppText color={destructive ? colors.error : colors.text} variant="bodyMedium">
          {label}
        </AppText>
        <AppText color={colors.textSecondary} variant="caption">
          {description}
        </AppText>
      </View>
      <Ionicons color={colors.textSecondary} name="chevron-forward" size={19} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  summary: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  summaryCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  actions: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  action: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 92,
    padding: spacing.lg,
  },
  actionIcon: {
    alignItems: 'center',
    backgroundColor: colors.muted,
    borderRadius: radii.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  actionCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  note: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  pressed: {
    opacity: 0.7,
  },
});
