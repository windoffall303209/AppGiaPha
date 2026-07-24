import { Ionicons } from '@expo/vector-icons';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { members } from '../data/mockData';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { Member } from '../types';

interface MemberDetailScreenProps {
  member: Member;
  onBack: () => void;
}

export function MemberDetailScreen({ member, onBack }: MemberDetailScreenProps) {
  const { addNotification } = useApp();
  const findName = (id?: string) =>
    id ? members.find((item) => item.id === id)?.fullName : undefined;

  const relationships = [
    ['Cha', findName(member.fatherId)],
    ['Mẹ', findName(member.motherId)],
    ['Vợ/chồng', findName(member.spouseId)],
  ].filter((relationship): relationship is [string, string] => Boolean(relationship[1]));

  const sendEditRequest = async () => {
    await addNotification({
      id: `edit-${Date.now()}`,
      type: 'member',
      title: 'Đã gửi đề xuất chỉnh sửa',
      message: `Đề xuất cập nhật hồ sơ ${member.fullName} đang chờ chủ cây xét duyệt.`,
      time: 'Vừa xong',
      unread: true,
    });
    Alert.alert(
      'Đã gửi đề xuất',
      'Chủ cây sẽ nhận được thông báo và xem phần thông tin bạn đề xuất.',
    );
  };

  const rows = [
    ['Ngày sinh', `${member.birthYear}`],
    ['Quê quán', member.hometown],
    ['Nghề nghiệp', member.occupation],
    ['Tình trạng', member.status === 'living' ? 'Còn sống' : 'Đã khuất'],
    ['Địa chỉ', member.address],
  ];

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Hồ sơ thành viên" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Avatar initials={member.initials} size={104} />
          <AppText color={colors.inverse} style={styles.centered} variant="heading1">
            {member.fullName}
          </AppText>
          <AppText color={colors.goldSoft} variant="body">
            {member.birthYear}
            {member.deathYear ? ` – ${member.deathYear}` : ''} · Đời thứ{' '}
            {member.generation} · {member.branch}
          </AppText>
        </View>

        {relationships.length ? (
          <View style={styles.section}>
            <AppText color={colors.textSecondary} variant="label">
              Quan hệ trực hệ
            </AppText>
            <View style={styles.relationships}>
              {relationships.map(([label, value]) => (
                <View key={label} style={styles.relationship}>
                  <AppText color={colors.brand} variant="caption">
                    {label}
                  </AppText>
                  <AppText numberOfLines={1} variant="caption">
                    {value.split(' ').slice(-2).join(' ')}
                  </AppText>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.block}>
          <AppText variant="heading2">Thông tin cá nhân</AppText>
          <View style={styles.infoCard}>
            {rows.map(([label, value], index) => (
              <View
                key={label}
                style={[styles.infoRow, index < rows.length - 1 && styles.infoDivider]}
              >
                <AppText color={colors.textSecondary}>{label}</AppText>
                <AppText
                  color={label === 'Tình trạng' ? colors.success : colors.text}
                  numberOfLines={1}
                  style={styles.infoValue}
                  variant="bodyMedium"
                >
                  {value}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.block}>
          <AppText variant="heading2">Tiểu sử</AppText>
          <View style={styles.biography}>
            <Ionicons color={colors.gold} name="book-outline" size={23} />
            <AppText color={colors.textSecondary} style={styles.biographyText}>
              {member.biography}
            </AppText>
          </View>
        </View>

        <AppButton
          icon="create-outline"
          label="Đề xuất chỉnh sửa hồ sơ"
          onPress={() => void sendEditRequest()}
          variant="outline"
        />
        <AppText color={colors.textSecondary} style={styles.note} variant="caption">
          Mọi thay đổi sẽ được chủ cây xét duyệt trước khi cập nhật.
        </AppText>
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
    gap: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: colors.brandDark,
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingTop: spacing.xxl,
  },
  centered: {
    textAlign: 'center',
  },
  section: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
  },
  relationships: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  relationship: {
    backgroundColor: colors.muted,
    borderRadius: radii.md,
    flex: 1,
    gap: 2,
    padding: spacing.sm,
  },
  block: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.lg,
  },
  infoRow: {
    alignItems: 'center',
    flexDirection: 'row',
    minHeight: 48,
  },
  infoDivider: {
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoValue: {
    flex: 1,
    marginLeft: spacing.lg,
    textAlign: 'right',
  },
  biography: {
    alignItems: 'flex-start',
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.lg,
  },
  biographyText: {
    flex: 1,
  },
  note: {
    paddingHorizontal: spacing.xxl,
    textAlign: 'center',
  },
});

