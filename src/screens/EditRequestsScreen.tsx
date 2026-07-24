import { Ionicons } from '@expo/vector-icons';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { MemberEditProposal } from '../types';

interface EditRequestsScreenProps {
  onBack: () => void;
}

const fieldLabels: Record<string, string> = {
  fullName: 'Họ và tên',
  birthYear: 'Năm sinh',
  deathYear: 'Năm mất',
  hometown: 'Quê quán',
  address: 'Địa chỉ',
  occupation: 'Nghề nghiệp',
  biography: 'Tiểu sử',
  status: 'Trạng thái',
};

export function EditRequestsScreen({ onBack }: EditRequestsScreenProps) {
  const {
    approveMemberEditProposal,
    approveFamilyLinkRequest,
    canReviewRequests,
    familyLinkRequests,
    memberEditProposals,
    rejectFamilyLinkRequest,
    rejectMemberEditProposal,
  } = useApp();

  if (!canReviewRequests) {
    return (
      <View style={styles.container}>
        <ScreenHeader onBack={onBack} title="Yêu cầu chỉnh sửa" />
        <View style={styles.forbidden}>
          <AppText variant="heading2">Chỉ Chủ cây được xét duyệt</AppText>
          <AppText color={colors.textSecondary}>
            Tài khoản của bạn không có quyền duyệt hoặc từ chối yêu cầu.
          </AppText>
        </View>
      </View>
    );
  }

  const confirmReview = (proposal: MemberEditProposal, approve: boolean) => {
    Alert.alert(
      approve ? 'Duyệt đề xuất?' : 'Từ chối đề xuất?',
      `${proposal.memberName} · ${proposal.requestedBy}`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: approve ? 'Duyệt' : 'Từ chối',
          style: approve ? 'default' : 'destructive',
          onPress: () =>
            void (approve
              ? approveMemberEditProposal(proposal.id)
              : rejectMemberEditProposal(proposal.id)),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Yêu cầu chỉnh sửa" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.ownerNotice}>
          <Ionicons color={colors.brand} name="shield-checkmark-outline" size={23} />
          <View style={styles.ownerCopy}>
            <AppText variant="title">Chế độ Chủ cây</AppText>
            <AppText color={colors.textSecondary} variant="caption">
              Xem dữ liệu thay đổi trước khi quyết định cập nhật hồ sơ.
            </AppText>
          </View>
        </View>

        {familyLinkRequests.length ? (
          <AppText variant="heading2">Yêu cầu liên kết</AppText>
        ) : null}
        {familyLinkRequests.map((request) => (
          <View key={request.id} style={styles.request}>
            <View style={styles.requestHeading}>
              <View style={styles.requestCopy}>
                <AppText variant="title">@{request.username}</AppText>
                <AppText color={colors.textSecondary} variant="caption">
                  Muốn liên kết với {request.memberName}
                </AppText>
              </View>
              <StatusBadge status={request.status} />
            </View>
            {request.status === 'pending' ? (
              <View style={styles.actions}>
                <AppButton
                  label="Từ chối"
                  onPress={() => void rejectFamilyLinkRequest(request.id)}
                  style={styles.action}
                  variant="outline"
                />
                <AppButton
                  label="Duyệt"
                  onPress={() => void approveFamilyLinkRequest(request.id)}
                  style={styles.action}
                />
              </View>
            ) : null}
          </View>
        ))}

        {memberEditProposals.length ? (
          <AppText variant="heading2">Đề xuất hồ sơ</AppText>
        ) : null}

        {memberEditProposals.map((proposal) => (
          <View key={proposal.id} style={styles.request}>
            <View style={styles.requestHeading}>
              <View style={styles.requestCopy}>
                <AppText variant="title">{proposal.memberName}</AppText>
                <AppText color={colors.textSecondary} variant="caption">
                  @{proposal.requestedBy} · {proposal.createdAt}
                </AppText>
              </View>
              <StatusBadge status={proposal.status} />
            </View>

            <View style={styles.changes}>
              {Object.entries(proposal.changes).map(([key, value]) => (
                <View key={key} style={styles.changeRow}>
                  <AppText color={colors.textSecondary} variant="caption">
                    {fieldLabels[key] ?? key}
                  </AppText>
                  <AppText style={styles.changeValue} variant="bodyMedium">
                    {value === 'living'
                      ? 'Còn sống'
                      : value === 'deceased'
                        ? 'Đã khuất'
                        : String(value ?? 'Bỏ trống')}
                  </AppText>
                </View>
              ))}
            </View>

            {proposal.status === 'pending' ? (
              <View style={styles.actions}>
                <AppButton
                  label="Từ chối"
                  onPress={() => confirmReview(proposal, false)}
                  style={styles.action}
                  variant="outline"
                />
                <AppButton
                  label="Duyệt"
                  onPress={() => confirmReview(proposal, true)}
                  style={styles.action}
                />
              </View>
            ) : null}
          </View>
        ))}

        {!memberEditProposals.length && !familyLinkRequests.length ? (
          <View style={styles.empty}>
            <Ionicons color={colors.gold} name="checkmark-done-circle-outline" size={44} />
            <AppText variant="title">Chưa có yêu cầu chỉnh sửa</AppText>
            <AppText color={colors.textSecondary} style={styles.emptyCopy}>
              Các đề xuất cập nhật hồ sơ sẽ xuất hiện tại đây.
            </AppText>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function StatusBadge({ status }: Pick<MemberEditProposal, 'status'>) {
  const content = {
    pending: ['Chờ duyệt', colors.gold],
    approved: ['Đã duyệt', colors.success],
    rejected: ['Từ chối', colors.error],
  } as const;
  return (
    <View style={styles.status}>
      <View style={[styles.statusDot, { backgroundColor: content[status][1] }]} />
      <AppText color={content[status][1]} variant="caption">
        {content[status][0]}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  forbidden: {
    gap: spacing.md,
    padding: spacing.xl,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  ownerNotice: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  ownerCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  request: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    gap: spacing.lg,
    padding: spacing.lg,
  },
  requestHeading: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
  },
  requestCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  status: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statusDot: {
    borderRadius: radii.round,
    height: 8,
    width: 8,
  },
  changes: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  changeRow: {
    gap: spacing.xs,
  },
  changeValue: {
    lineHeight: 21,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingTop: 80,
  },
  emptyCopy: {
    textAlign: 'center',
  },
});
