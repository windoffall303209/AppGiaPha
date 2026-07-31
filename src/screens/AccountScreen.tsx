import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, shadow, spacing } from '../theme/tokens';
import { Member } from '../types';

interface AccountScreenProps {
  canReviewRequests: boolean;
  onOpenNotificationSettings: () => void;
  onOpenMember: (member: Member) => void;
  onOpenProfile: () => void;
  onOpenSecurity: () => void;
  onOpenRequests: () => void;
  onOpenFamilyLink: () => void;
  onOpenFamilies: () => void;
  onOpenDashboardSettings: () => void;
  onOpenData: () => void;
}

const menuItems = [
  { id: 'families', icon: 'git-network-outline', label: 'Gia phả & quản trị' },
  { id: 'dashboard', icon: 'color-wand-outline', label: 'Cấu hình trang đầu' },
  { id: 'profile', icon: 'person-outline', label: 'Thông tin cá nhân' },
  { id: 'requests', icon: 'git-pull-request-outline', label: 'Yêu cầu của tôi' },
  { id: 'notifications', icon: 'notifications-outline', label: 'Cài đặt thông báo' },
  { id: 'security', icon: 'shield-checkmark-outline', label: 'Bảo mật & mật khẩu' },
  { id: 'data', icon: 'server-outline', label: 'Dữ liệu & sao lưu' },
  { id: 'help', icon: 'help-circle-outline', label: 'Trợ giúp' },
] as const;

export function AccountScreen({
  canReviewRequests,
  onOpenNotificationSettings,
  onOpenMember,
  onOpenProfile,
  onOpenSecurity,
  onOpenRequests,
  onOpenFamilyLink,
  onOpenFamilies,
  onOpenDashboardSettings,
  onOpenData,
}: AccountScreenProps) {
  const {
    activeFamily,
    canManageFamily,
    currentLinkedMemberId,
    currentProfile,
    currentUsername,
    familyLinkRequests,
    familyMembers,
    logout,
  } = useApp();
  const roleLabel = {
    OWNER: 'Chủ cây',
    EDITOR: 'Biên tập viên',
    VIEWER: 'Thành viên',
  }[currentProfile.role];
  const linkedMember = familyMembers.find(
    (member) => member.id === currentLinkedMemberId,
  );
  const pendingLink = familyLinkRequests.some(
    (request) =>
      request.username === currentUsername && request.status === 'pending',
  );
  const isDemoAccount = currentUsername === 'admin@test.com';
  const displayName = currentProfile.fullName || (isDemoAccount ? 'Nam Vũ' : currentUsername);
  const initials = isDemoAccount
    ? 'NV'
    : currentUsername.slice(0, 2).toUpperCase() || 'TV';

  const handleMenuPress = (id: (typeof menuItems)[number]['id']) => {
    if (id === 'families') {
      onOpenFamilies();
      return;
    }
    if (id === 'dashboard') {
      onOpenDashboardSettings();
      return;
    }
    if (id === 'profile') {
      onOpenProfile();
      return;
    }
    if (id === 'notifications') {
      onOpenNotificationSettings();
      return;
    }
    if (id === 'requests') {
      onOpenRequests();
      return;
    }
    if (id === 'security') {
      onOpenSecurity();
      return;
    }
    if (id === 'data') {
      onOpenData();
      return;
    }

    const messages: Partial<Record<(typeof menuItems)[number]['id'], string>> = {
      help: 'Vui lòng liên hệ ban quản trị dòng họ khi cần hỗ trợ.',
    };
    Alert.alert(
      menuItems.find((item) => item.id === id)?.label ?? 'Tài khoản',
      messages[id] ?? 'Nội dung đang được cập nhật.',
    );
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để tiếp tục sử dụng ứng dụng.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => void logout(),
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel="Cài đặt"
        onAction={onOpenSecurity}
        title="Tài khoản"
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <Avatar
            imageUrl={currentProfile.avatarUrl}
            initials={initials}
            inverse
            size={72}
          />
          <View style={styles.profileCopy}>
            <AppText color={colors.inverse} variant="heading2">
              {displayName}
            </AppText>
            <AppText color={colors.goldSoft}>
              @{currentUsername} · {roleLabel}
            </AppText>
            <View style={styles.linkedBadge}>
              <Ionicons
                color={colors.goldSoft}
                name={linkedMember ? 'checkmark-circle' : 'time-outline'}
                size={16}
              />
              <AppText color={colors.goldSoft} variant="caption">
                {linkedMember
                  ? 'Đã liên kết hồ sơ gia phả'
                  : pendingLink
                    ? 'Đang chờ duyệt liên kết'
                    : 'Chưa liên kết hồ sơ gia phả'}
              </AppText>
            </View>
          </View>
        </View>

        <AppText style={styles.sectionTitle} variant="title">
          Gia phả của tôi
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            linkedMember ? onOpenMember(linkedMember) : onOpenFamilyLink()
          }
          style={({ pressed }) => [styles.treeCard, pressed && styles.pressed]}
        >
          <View style={styles.treeIcon}>
            <Ionicons color={colors.brand} name="git-network-outline" size={24} />
          </View>
          <View style={styles.treeCopy}>
            <AppText variant="title">
              {linkedMember
                ? activeFamily?.name ?? 'Gia phả của tôi'
                : 'Tìm gia phả của bạn'}
            </AppText>
            <AppText color={colors.textSecondary} variant="caption">
              {linkedMember
                ? `${linkedMember.branch} · Đời thứ ${linkedMember.generation} · Đã xác thực`
                : pendingLink
                  ? 'Yêu cầu đang chờ Chủ cây xét duyệt'
                  : 'Tìm bằng mã cây, tên dòng họ hoặc địa phương'}
            </AppText>
          </View>
          <Ionicons color={colors.textSecondary} name="chevron-forward" size={20} />
        </Pressable>

        <AppText style={styles.sectionTitle} variant="title">
          Quản lý tài khoản
        </AppText>
        <View style={styles.menu}>
          {menuItems
            .filter((item) =>
              (item.id !== 'requests' || canReviewRequests) &&
              (item.id !== 'dashboard' || canManageFamily),
            )
            .map((item, index, visibleItems) => (
            <Pressable
              accessibilityRole="button"
              key={item.id}
              onPress={() => handleMenuPress(item.id)}
              style={({ pressed }) => [
                styles.menuItem,
                index < visibleItems.length - 1 && styles.menuDivider,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.menuIcon}>
                <Ionicons color={colors.brand} name={item.icon} size={21} />
              </View>
              <AppText style={styles.menuLabel} variant="bodyMedium">
                {item.label}
              </AppText>
              <Ionicons color={colors.textSecondary} name="chevron-forward" size={19} />
            </Pressable>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={handleLogout}
          style={({ pressed }) => [styles.logout, pressed && styles.pressed]}
        >
          <Ionicons color={colors.error} name="log-out-outline" size={21} />
          <AppText color={colors.error} variant="bodyMedium">
            Đăng xuất
          </AppText>
        </Pressable>

        <AppText color={colors.textSecondary} style={styles.version} variant="caption">
          Gia Phả Việt · Phiên bản 1.0.0
        </AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.xl,
    ...shadow,
  },
  profileCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  linkedBadge: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    marginBottom: spacing.md,
    marginTop: spacing.xxl,
  },
  treeCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  treeIcon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  treeCopy: {
    flex: 1,
    gap: 2,
  },
  menu: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuItem: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 58,
    paddingHorizontal: spacing.lg,
  },
  menuDivider: {
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuIcon: {
    alignItems: 'center',
    width: 36,
  },
  menuLabel: {
    flex: 1,
  },
  logout: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
    marginTop: spacing.xxl,
    minHeight: 54,
  },
  version: {
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.68,
  },
});
