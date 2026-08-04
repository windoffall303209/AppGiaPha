import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, radii, spacing } from '../theme/tokens';
import { Member } from '../types';

interface MemberDetailScreenProps {
  member: Member;
  onBack: () => void;
  onEdit: () => void;
  canManage?: boolean;
  onManage?: () => void;
}

export function MemberDetailScreen({ member, onBack, onEdit, canManage = false, onManage }: MemberDetailScreenProps) {
  const { familyMembers } = useApp();
  const findName = (id?: string) =>
    id ? familyMembers.find((item) => item.id === id)?.fullName : undefined;

  const relationships = [
    ['Cha', findName(member.fatherId)],
    ['Mẹ', findName(member.motherId)],
    ['Vợ/chồng', findName(member.spouseId)],
  ].filter((relationship): relationship is [string, string] => Boolean(relationship[1]));

  const rows = [
    ['Tên gọi khác', member.otherName],
    [
      'Giới tính',
      member.gender === 'male' ? 'Nam' : member.gender === 'female' ? 'Nữ' : 'Chưa rõ',
    ],
    ['Ngày sinh', displayDate(member.dateOfBirth, member.birthYear)],
    ['Ngày mất', member.status === 'deceased' ? displayDate(member.dateOfDeath, member.deathYear) : undefined],
    ['Quê quán', member.hometown],
    ['Trình độ', member.education],
    ['Nghề nghiệp', member.occupation],
    ['Vai trò', member.role],
    ['Quan hệ dòng họ', member.isInLaw ? 'Dâu/Rể' : 'Huyết thống'],
    ['Tình trạng', member.status === 'living' ? 'Còn sống' : 'Đã khuất'],
    ['Địa chỉ', member.address],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Hồ sơ thành viên" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Avatar imageUrl={member.avatarUrl} initials={member.initials} size={104} />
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

        {member.note ? (
          <View style={styles.block}>
            <AppText variant="heading2">Ghi chú</AppText>
            <View style={styles.biography}>
              <Ionicons color={colors.gold} name="document-text-outline" size={23} />
              <AppText color={colors.textSecondary} style={styles.biographyText}>
                {member.note}
              </AppText>
            </View>
          </View>
        ) : null}

        <View style={styles.block}>
          <AppText variant="heading2">Tiểu sử</AppText>
          <View style={styles.biography}>
            <Ionicons color={colors.gold} name="book-outline" size={23} />
            <AppText color={colors.textSecondary} style={styles.biographyText}>
              {member.biography}
            </AppText>
          </View>
        </View>

        {canManage && onManage ? <AppButton icon="build-outline" label="Quản lý hồ sơ" onPress={onManage} /> : <><AppButton icon="create-outline" label="Đề xuất chỉnh sửa hồ sơ" onPress={onEdit} variant="outline" /><AppText color={colors.textSecondary} style={styles.note} variant="caption">Mọi thay đổi sẽ được chủ cây xét duyệt trước khi cập nhật.</AppText></>}
      </ScrollView>
    </View>
  );
}

function displayDate(value?: string, fallbackYear?: number) {
  if (!value) return fallbackYear ? String(fallbackYear) : 'Chưa cập nhật';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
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
