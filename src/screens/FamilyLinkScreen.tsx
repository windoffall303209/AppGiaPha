import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Family, FamilyLinkRequest, Member } from '../types';

interface FamilyLinkScreenProps {
  onBack: () => void;
}

export function FamilyLinkScreen({ onBack }: FamilyLinkScreenProps) {
  const {
    createFamilyLinkRequest,
    currentLinkedMemberId,
    currentUsername,
    familyLinkRequests,
    familyMembers,
    listFamilyCandidates,
    searchFamilies,
    unlinkCurrentAccount,
  } = useApp();
  const [query, setQuery] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string>();
  const [sending, setSending] = useState(false);
  const [searching, setSearching] = useState(false);
  const [families, setFamilies] = useState<Family[]>([]);
  const [selectedFamily, setSelectedFamily] = useState<Family>();
  const [candidateMembers, setCandidateMembers] = useState<Member[]>([]);
  const currentRequest = useMemo(
    () => familyLinkRequests.find((item) => item.username === currentUsername),
    [currentUsername, familyLinkRequests],
  );
  const linkedMember = familyMembers.find(
    (member) => member.id === currentLinkedMemberId,
  );
  const selectedMember = candidateMembers.find(
    (member) => member.id === selectedMemberId,
  );

  useEffect(() => {
    const normalized = query.trim();
    if (normalized.length < 3) {
      setFamilies([]);
      setSelectedFamily(undefined);
      setCandidateMembers([]);
      return;
    }

    const timeout = setTimeout(() => {
      setSearching(true);
      void searchFamilies(normalized)
        .then(setFamilies)
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(timeout);
  }, [query, searchFamilies]);

  const selectFamily = async (family: Family) => {
    setSelectedFamily(family);
    setSelectedMemberId(undefined);
    setSearching(true);
    try {
      setCandidateMembers(await listFamilyCandidates(family.id));
    } finally {
      setSearching(false);
    }
  };

  const sendRequest = async () => {
    if (!selectedFamily || !selectedMember) return;
    const request: FamilyLinkRequest = {
      id: `link-${Date.now()}`,
      familyId: selectedFamily.id,
      username: currentUsername,
      memberId: selectedMember.id,
      memberName: selectedMember.fullName,
      familyName: selectedFamily.name,
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'pending',
    };
    setSending(true);
    await createFamilyLinkRequest(request);
    setSending(false);
    Alert.alert('Đã gửi yêu cầu', 'Chủ cây sẽ kiểm tra và phản hồi yêu cầu liên kết.');
  };

  if (linkedMember) {
    return (
      <View style={styles.container}>
        <ScreenHeader onBack={onBack} title="Liên kết gia phả" />
        <View style={styles.linkedContent}>
          <View style={styles.successIcon}>
            <Ionicons color={colors.success} name="checkmark-circle" size={46} />
          </View>
          <AppText style={styles.center} variant="heading2">
            Đã liên kết thành công
          </AppText>
          <AppText color={colors.textSecondary} style={styles.center}>
            Tài khoản @{currentUsername} đang đại diện cho hồ sơ:
          </AppText>
          <View style={styles.linkedMember}>
            <Avatar initials={linkedMember.initials} size={54} />
            <View style={styles.memberCopy}>
              <AppText variant="title">{linkedMember.fullName}</AppText>
              <AppText color={colors.textSecondary} variant="caption">
                Đời {linkedMember.generation} · {linkedMember.branch}
              </AppText>
            </View>
          </View>
          <AppButton
            label="Gỡ liên kết"
            onPress={() =>
              Alert.alert(
                'Gỡ liên kết hồ sơ?',
                'Bạn sẽ không còn truy cập được nội dung nội bộ theo hồ sơ này.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Gỡ liên kết',
                    style: 'destructive',
                    onPress: () => void unlinkCurrentAccount(),
                  },
                ],
              )
            }
            variant="outline"
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Liên kết gia phả" />
      <ScrollView contentContainerStyle={styles.content}>
        {currentRequest?.status === 'pending' ? (
          <View style={styles.pending}>
            <Ionicons color={colors.gold} name="time-outline" size={25} />
            <View style={styles.pendingCopy}>
              <AppText variant="title">Yêu cầu đang chờ duyệt</AppText>
              <AppText color={colors.textSecondary} variant="caption">
                {currentRequest.familyName} · {currentRequest.memberName}
              </AppText>
            </View>
          </View>
        ) : null}

        {currentRequest?.status === 'rejected' ? (
          <View style={styles.rejected}>
            <AppText color={colors.error} variant="label">
              Yêu cầu trước chưa được chấp nhận. Bạn có thể chọn lại hồ sơ.
            </AppText>
          </View>
        ) : null}

        <View style={styles.intro}>
          <AppText variant="heading2">Tìm cây gia phả</AppText>
          <AppText color={colors.textSecondary}>
            Nhập mã cây, tên dòng họ hoặc địa phương.
          </AppText>
        </View>
        <View style={styles.search}>
          <Ionicons color={colors.textSecondary} name="search" size={20} />
          <TextInput
            autoCapitalize="none"
            onChangeText={setQuery}
            placeholder="Ví dụ: NGUYEN-BN-1926"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            value={query}
          />
        </View>

        {searching ? (
          <View style={styles.noResult}>
            <AppText color={colors.textSecondary}>Đang tìm kiếm...</AppText>
          </View>
        ) : null}

        {!searching
          ? families.map((family) => (
              <Pressable
                key={family.id}
                onPress={() => void selectFamily(family)}
                style={[
                  styles.familyResult,
                  selectedFamily?.id === family.id && styles.memberSelected,
                ]}
              >
                <View style={styles.familyIcon}>
                  <Ionicons
                    color={colors.brand}
                    name="git-network-outline"
                    size={26}
                  />
                </View>
                <View style={styles.familyCopy}>
                  <AppText variant="title">{family.name}</AppText>
                  <AppText color={colors.textSecondary} variant="caption">
                    {family.origin || 'Chưa cập nhật địa phương'} · Mã {family.code}
                  </AppText>
                </View>
                <Ionicons
                  color={
                    selectedFamily?.id === family.id
                      ? colors.success
                      : colors.textSecondary
                  }
                  name={
                    selectedFamily?.id === family.id
                      ? 'checkmark-circle'
                      : 'chevron-forward'
                  }
                  size={20}
                />
              </Pressable>
            ))
          : null}

        {!searching &&
        query.trim().length >= 3 &&
        families.length === 0 ? (
          <View style={styles.noResult}>
            <AppText color={colors.textSecondary}>
              Không tìm thấy cây phù hợp.
            </AppText>
          </View>
        ) : null}

        {selectedFamily ? (
          <View style={styles.members}>
            <AppText variant="title">Chọn hồ sơ của bạn</AppText>
            <AppText color={colors.textSecondary} variant="caption">
              Chủ cây sẽ đối chiếu thông tin trước khi duyệt.
            </AppText>
            {candidateMembers.map((member) => {
              const selected = member.id === selectedMemberId;
              return (
                <Pressable
                  key={member.id}
                  onPress={() => setSelectedMemberId(member.id)}
                  style={[styles.member, selected && styles.memberSelected]}
                >
                  <Avatar initials={member.initials} size={42} />
                  <View style={styles.memberCopy}>
                    <AppText variant="bodyMedium">{member.fullName}</AppText>
                    <AppText color={colors.textSecondary} variant="caption">
                      {member.birthYear} · Đời {member.generation}
                    </AppText>
                  </View>
                  <Ionicons
                    color={selected ? colors.brand : colors.border}
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={21}
                  />
                </Pressable>
              );
            })}
            {candidateMembers.length === 0 && !searching ? (
              <View style={styles.noResult}>
                <AppText color={colors.textSecondary}>
                  Không còn hồ sơ trống để liên kết trong cây này.
                </AppText>
              </View>
            ) : null}
            <AppButton
              disabled={!selectedMemberId || currentRequest?.status === 'pending'}
              label="Gửi yêu cầu liên kết"
              loading={sending}
              onPress={() => void sendRequest()}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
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
  intro: {
    gap: spacing.xs,
  },
  search: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  familyResult: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  familyIcon: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  familyCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  noResult: {
    alignItems: 'center',
    padding: spacing.xl,
  },
  members: {
    gap: spacing.md,
  },
  member: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
  },
  memberSelected: {
    borderColor: colors.brand,
    borderWidth: 2,
  },
  memberCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  pending: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  pendingCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  rejected: {
    backgroundColor: colors.raised,
    borderColor: colors.error,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  linkedContent: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  successIcon: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
  },
  center: {
    textAlign: 'center',
  },
  linkedMember: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
});
