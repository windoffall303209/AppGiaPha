import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { createExcelWorkbook } from '../utils/excelWorkbook';

interface DataManagementScreenProps {
  onBack: () => void;
}

const EXCEL_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const excelTemplateRows = [
  {
    'Mã (ID)': '1',
    'Họ và tên': 'Nguyễn Văn A',
    'Tên gọi khác': '',
    'Giới tính': 'Nam',
    'Đời thứ': 1,
    'Vai trò': 'Trưởng họ',
    'Dâu/Rể': 0,
    'Mã Cha': '',
    'Mã Mẹ': '',
    'Mã Vợ/Chồng': '',
    'Ngày sinh': '01/01/1950',
    'Nơi sinh': 'Hà Nội',
    'Ngày mất': '',
    'Ngày mất (Âm lịch)': '',
    'Còn sống': 1,
    'Nghề nghiệp': 'Giáo viên',
    'Trình độ': 'Đại học',
    'Địa chỉ hiện tại': 'Hà Nội',
    'Tiểu sử': '',
    'Ghi chú': '',
  },
  {
    'Mã (ID)': '2',
    'Họ và tên': 'Lê Thị B',
    'Tên gọi khác': '',
    'Giới tính': 'Nữ',
    'Đời thứ': 1,
    'Vai trò': '',
    'Dâu/Rể': 1,
    'Mã Cha': '',
    'Mã Mẹ': '',
    'Mã Vợ/Chồng': '1',
    'Ngày sinh': '02/02/1955',
    'Nơi sinh': 'Hưng Yên',
    'Ngày mất': '',
    'Ngày mất (Âm lịch)': '',
    'Còn sống': 1,
    'Nghề nghiệp': 'Nội trợ',
    'Trình độ': 'Phổ thông',
    'Địa chỉ hiện tại': 'Hà Nội',
    'Tiểu sử': '',
    'Ghi chú': '',
  },
];

async function shareWorkbook(
  rows: Array<Record<string, string | number>>,
  sheetName: string,
  fileName: string,
) {
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Không thể chia sẻ', 'Thiết bị này chưa hỗ trợ chia sẻ tệp Excel.');
    return;
  }

  const workbookBytes = createExcelWorkbook(rows, sheetName);

  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(workbookBytes);

  await Sharing.shareAsync(file.uri, {
    dialogTitle: fileName,
    mimeType: EXCEL_MIME_TYPE,
    UTI: 'org.openxmlformats.spreadsheetml.sheet',
  });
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

  const exportMembersToExcel = async () => {
    if (familyMembers.length === 0) {
      Alert.alert('Không có dữ liệu', 'Không có thành viên để xuất.');
      return;
    }

    const rows = familyMembers.map((member) => {
      const relation = `${member.relation ?? ''} ${member.branch}`.toLocaleLowerCase('vi');
      const isInLaw = relation.includes('dâu') || relation.includes('rể');

      return {
        'Mã (ID)': member.id,
        'Họ và tên': member.fullName,
        'Tên gọi khác': member.otherName ?? '',
        'Giới tính': member.gender === 'male' ? 'Nam' : member.gender === 'female' ? 'Nữ' : '',
        'Đời thứ': member.generation || 1,
        'Vai trò': member.role ?? member.branch,
        'Dâu/Rể': (member.isInLaw ?? isInLaw) ? 1 : 0,
        'Mã Cha': member.fatherId ?? '',
        'Mã Mẹ': member.motherId ?? '',
        'Mã Vợ/Chồng': member.spouseId ?? '',
        'Ngày sinh': member.dateOfBirth ?? (member.birthYear ? String(member.birthYear) : ''),
        'Nơi sinh': member.hometown,
        'Ngày mất': member.dateOfDeath ?? (member.deathYear ? String(member.deathYear) : ''),
        'Ngày mất (Âm lịch)': '',
        'Còn sống': member.status === 'deceased' ? 0 : 1,
        'Nghề nghiệp': member.occupation,
        'Trình độ': member.education ?? '',
        'Địa chỉ hiện tại': member.address,
        'Tiểu sử': member.biography,
        'Ghi chú': member.note ?? '',
      };
    });

    try {
      await shareWorkbook(rows, 'Danh_Sach_Thanh_Vien', 'Danh_Sach_Thanh_Vien.xlsx');
    } catch (error) {
      Alert.alert(
        'Không thể xuất Excel',
        error instanceof Error ? error.message : 'Đã xảy ra lỗi khi tạo tệp Excel.',
      );
    }
  };

  const downloadExcelTemplate = async () => {
    try {
      await shareWorkbook(excelTemplateRows, 'Mau_Nhap_Gia_Pha', 'Mau_Nhap_Gia_Pha.xlsx');
    } catch (error) {
      Alert.alert(
        'Không thể tạo file mẫu',
        error instanceof Error ? error.message : 'Đã xảy ra lỗi khi tạo tệp Excel.',
      );
    }
  };

  const synchronizeData = () => {
    Alert.alert(
      'Làm mới dữ liệu?',
      'Ứng dụng sẽ cập nhật lại danh sách thành viên, yêu cầu và thông báo mới nhất.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Làm mới',
          onPress: async () => {
            await refreshData();
            Alert.alert('Đã làm mới', 'Dữ liệu đã được cập nhật.');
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
            description="Xuất danh sách thành viên theo đúng 20 cột Excel đang dùng trên website."
            icon="grid-outline"
            label="Xuất danh sách Excel"
            onPress={() => void exportMembersToExcel()}
          />
          <DataAction
            description="Tải file mẫu tương thích với cấu trúc nhập thành viên của website."
            icon="document-attach-outline"
            label="Tải file Excel mẫu"
            onPress={() => void downloadExcelTemplate()}
          />
          <DataAction
            description="Chia sẻ bản sao JSON để lưu trữ hoặc gửi sang thiết bị khác."
            icon="download-outline"
            label="Xuất bản sao JSON"
            onPress={() => void exportData()}
          />
          <DataAction
            description="Cập nhật lại thành viên, hoạt động và các yêu cầu mới nhất."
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
            Xuất và tải file mẫu Excel đã dùng cùng cấu trúc với website. Nhập Excel hàng loạt
            hiện cũng đang được website tạm khóa để nâng cấp phía backend.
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
