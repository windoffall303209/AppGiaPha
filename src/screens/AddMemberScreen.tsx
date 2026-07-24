import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Gender, Member } from '../types';

interface AddMemberScreenProps {
  onBack: () => void;
  onCreated: (member: Member) => void;
}

export function AddMemberScreen({ onBack, onCreated }: AddMemberScreenProps) {
  const { addMember, addNotification } = useApp();
  const [fullName, setFullName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [hometown, setHometown] = useState('');
  const [occupation, setOccupation] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsedYear = Number(birthYear);
    if (!fullName.trim() || !Number.isInteger(parsedYear) || parsedYear < 1900) {
      Alert.alert(
        'Thông tin chưa hợp lệ',
        'Vui lòng nhập họ tên và năm sinh hợp lệ.',
      );
      return;
    }

    const initials = fullName
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
    const member: Member = {
      id: `member-${Date.now()}`,
      fullName: fullName.trim(),
      initials,
      gender,
      birthYear: parsedYear,
      generation: 7,
      branch: 'Chi 1',
      status: 'living',
      hometown: hometown.trim() || 'Chưa cập nhật',
      address: 'Chưa cập nhật',
      occupation: occupation.trim() || 'Chưa cập nhật',
      biography: 'Hồ sơ vừa được thêm và đang chờ bổ sung thông tin.',
      childIds: [],
    };

    setSaving(true);
    await addMember(member);
    await addNotification({
      id: `member-added-${Date.now()}`,
      type: 'member',
      title: 'Đã thêm thành viên',
      message: `${member.fullName} đã được thêm vào ${member.branch}.`,
      time: 'Vừa xong',
      unread: true,
    });
    setSaving(false);
    onCreated(member);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Thêm thành viên" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <AppText variant="heading2">Thông tin cơ bản</AppText>
          <AppText color={colors.textSecondary}>
            Bạn có thể bổ sung quan hệ và tiểu sử sau khi tạo hồ sơ.
          </AppText>
        </View>

        <Field
          label="Họ và tên *"
          onChangeText={setFullName}
          placeholder="Ví dụ: Nguyễn Văn Khánh"
          value={fullName}
        />
        <Field
          keyboardType="number-pad"
          label="Năm sinh *"
          maxLength={4}
          onChangeText={setBirthYear}
          placeholder="Ví dụ: 2002"
          value={birthYear}
        />

        <View style={styles.field}>
          <AppText variant="label">Giới tính</AppText>
          <View style={styles.genderRow}>
            {[
              ['male', 'Nam'],
              ['female', 'Nữ'],
            ].map(([key, label]) => {
              const selected = gender === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setGender(key as Gender)}
                  style={[styles.gender, selected && styles.genderSelected]}
                >
                  <AppText color={selected ? colors.inverse : colors.textSecondary}>
                    {label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Field
          label="Quê quán"
          onChangeText={setHometown}
          placeholder="Tỉnh/thành phố"
          value={hometown}
        />
        <Field
          label="Nghề nghiệp"
          onChangeText={setOccupation}
          placeholder="Nghề nghiệp hiện tại"
          value={occupation}
        />

        <View style={styles.branch}>
          <View>
            <AppText variant="label">Chi/nhánh</AppText>
            <AppText color={colors.textSecondary}>Chi 1 · Đời thứ 7</AppText>
          </View>
          <AppText color={colors.brand} variant="label">
            Thay đổi
          </AppText>
        </View>

        <AppButton label="Lưu thành viên" loading={saving} onPress={() => void save()} />
      </ScrollView>
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'number-pad';
  maxLength?: number;
}

function Field({ label, value, placeholder, onChangeText, keyboardType, maxLength }: FieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        keyboardType={keyboardType}
        maxLength={maxLength}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={styles.input}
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
  intro: {
    gap: spacing.xs,
  },
  field: {
    gap: spacing.sm,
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
  genderRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  gender: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.round,
    borderWidth: 1,
    flex: 1,
    height: 44,
    justifyContent: 'center',
  },
  genderSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  branch: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
});
