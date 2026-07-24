import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Member, MemberEditProposal, MemberStatus } from '../types';

interface EditMemberProposalScreenProps {
  member: Member;
  onBack: () => void;
  onSubmitted: () => void;
}

export function EditMemberProposalScreen({
  member,
  onBack,
  onSubmitted,
}: EditMemberProposalScreenProps) {
  const {
    addNotification,
    createMemberEditProposal,
    currentUsername,
    familyMembers,
  } = useApp();
  const [fullName, setFullName] = useState(member.fullName);
  const [birthYear, setBirthYear] = useState(String(member.birthYear));
  const [deathYear, setDeathYear] = useState(
    member.deathYear ? String(member.deathYear) : '',
  );
  const [status, setStatus] = useState<MemberStatus>(member.status);
  const [hometown, setHometown] = useState(member.hometown);
  const [address, setAddress] = useState(member.address);
  const [occupation, setOccupation] = useState(member.occupation);
  const [biography, setBiography] = useState(member.biography);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const parsedBirthYear = Number(birthYear);
    const parsedDeathYear = deathYear ? Number(deathYear) : undefined;
    const currentYear = new Date().getFullYear();
    const parents = [member.fatherId, member.motherId]
      .map((id) => familyMembers.find((item) => item.id === id))
      .filter((parent): parent is Member => Boolean(parent));

    if (
      fullName.trim().length < 2 ||
      !Number.isInteger(parsedBirthYear) ||
      parsedBirthYear < 1800 ||
      parsedBirthYear > currentYear ||
      (parsedDeathYear !== undefined &&
        (!Number.isInteger(parsedDeathYear) ||
          parsedDeathYear < parsedBirthYear ||
          parsedDeathYear > currentYear)) ||
      parents.some((parent) => parsedBirthYear <= parent.birthYear)
    ) {
      Alert.alert(
        'Dữ liệu chưa hợp lệ',
        'Kiểm tra lại họ tên, năm sinh, năm mất. Năm sinh phải sau năm sinh của cha mẹ và năm mất không được trước năm sinh.',
      );
      return;
    }

    const changes: MemberEditProposal['changes'] = {};
    const nextValues = {
      fullName: fullName.trim(),
      birthYear: parsedBirthYear,
      deathYear: status === 'deceased' ? parsedDeathYear : undefined,
      status,
      hometown: hometown.trim() || 'Chưa cập nhật',
      address: address.trim() || 'Chưa cập nhật',
      occupation: occupation.trim() || 'Chưa cập nhật',
      biography: biography.trim() || 'Chưa cập nhật',
    };
    (Object.keys(nextValues) as Array<keyof typeof nextValues>).forEach((key) => {
      if (nextValues[key] !== member[key]) {
        Object.assign(changes, { [key]: nextValues[key] });
      }
    });
    if (!Object.keys(changes).length) {
      Alert.alert('Không có thay đổi', 'Hãy chỉnh sửa ít nhất một thông tin.');
      return;
    }

    const proposal: MemberEditProposal = {
      id: `proposal-${Date.now()}`,
      memberId: member.id,
      memberName: member.fullName,
      requestedBy: currentUsername,
      createdAt: new Date().toLocaleString('vi-VN'),
      status: 'pending',
      changes,
    };
    setSaving(true);
    await createMemberEditProposal(proposal);
    await addNotification({
      id: `proposal-created-${Date.now()}`,
      type: 'member',
      title: 'Đã gửi đề xuất chỉnh sửa',
      message: `Đề xuất cập nhật hồ sơ ${member.fullName} đang chờ xét duyệt.`,
      time: 'Vừa xong',
      unread: true,
    });
    setSaving(false);
    Alert.alert('Đã gửi đề xuất', 'Bạn có thể theo dõi trong mục Yêu cầu chỉnh sửa.', [
      { text: 'Xong', onPress: onSubmitted },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Đề xuất chỉnh sửa" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.notice}>
          <AppText color={colors.brand} variant="label">
            CHỜ CHỦ CÂY XÉT DUYỆT
          </AppText>
          <AppText color={colors.textSecondary}>
            Thay đổi sẽ không ghi đè hồ sơ cho đến khi được duyệt.
          </AppText>
        </View>

        <Field label="Họ và tên" onChangeText={setFullName} value={fullName} />
        <View style={styles.yearRow}>
          <Field
            keyboardType="number-pad"
            label="Năm sinh"
            maxLength={4}
            onChangeText={setBirthYear}
            value={birthYear}
          />
          <Field
            keyboardType="number-pad"
            label="Năm mất"
            maxLength={4}
            onChangeText={setDeathYear}
            value={deathYear}
          />
        </View>

        <View style={styles.field}>
          <AppText variant="label">Trạng thái</AppText>
          <View style={styles.choices}>
            {[
              ['living', 'Còn sống'],
              ['deceased', 'Đã khuất'],
            ].map(([value, label]) => {
              const selected = status === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setStatus(value as MemberStatus)}
                  style={[styles.choice, selected && styles.choiceSelected]}
                >
                  <AppText color={selected ? colors.inverse : colors.textSecondary}>
                    {label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Field label="Quê quán" onChangeText={setHometown} value={hometown} />
        <Field label="Địa chỉ" onChangeText={setAddress} value={address} />
        <Field label="Nghề nghiệp" onChangeText={setOccupation} value={occupation} />
        <Field
          label="Tiểu sử"
          multiline
          onChangeText={setBiography}
          value={biography}
        />

        <AppButton label="Gửi đề xuất" loading={saving} onPress={() => void submit()} />
      </ScrollView>
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'number-pad';
  maxLength?: number;
  multiline?: boolean;
}

function Field({
  label,
  value,
  onChangeText,
  keyboardType,
  maxLength,
  multiline,
}: FieldProps) {
  return (
    <View style={[styles.field, styles.flexField]}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder="Chưa cập nhật"
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, multiline && styles.multiline]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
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
  notice: {
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    gap: spacing.xs,
    padding: spacing.lg,
  },
  field: {
    gap: spacing.sm,
  },
  flexField: {
    flex: 1,
  },
  yearRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  input: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    height: 52,
    paddingHorizontal: spacing.lg,
  },
  multiline: {
    height: 116,
    paddingTop: spacing.md,
  },
  choices: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choice: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.round,
    borderWidth: 1,
    flex: 1,
    height: 44,
    justifyContent: 'center',
  },
  choiceSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
});
