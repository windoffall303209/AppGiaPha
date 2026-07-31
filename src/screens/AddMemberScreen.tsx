import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Gender, Member, MemberStatus } from '../types';

interface AddMemberScreenProps {
  onBack: () => void;
  onCreated: (member: Member) => void;
  member?: Member;
  onDeleted?: () => void;
}

export function AddMemberScreen({ onBack, onCreated, member: existingMember, onDeleted }: AddMemberScreenProps) {
  const { addMember, addNotification, deleteMember, familyMembers, updateMember } = useApp();
  const [fullName, setFullName] = useState(existingMember?.fullName ?? '');
  const [birthYear, setBirthYear] = useState(existingMember ? String(existingMember.birthYear) : '');
  const [deathYear, setDeathYear] = useState(existingMember?.deathYear ? String(existingMember.deathYear) : '');
  const [gender, setGender] = useState<Gender>(existingMember?.gender ?? 'male');
  const [status, setStatus] = useState<MemberStatus>(existingMember?.status ?? 'living');
  const [hometown, setHometown] = useState(existingMember?.hometown ?? '');
  const [address, setAddress] = useState(existingMember?.address ?? '');
  const [occupation, setOccupation] = useState(existingMember?.occupation ?? '');
  const [biography, setBiography] = useState(existingMember?.biography ?? '');
  const [branch, setBranch] = useState(existingMember?.branch ?? 'Chi 1');
  const [fatherId, setFatherId] = useState<string | undefined>(existingMember?.fatherId);
  const [motherId, setMotherId] = useState<string | undefined>(existingMember?.motherId);
  const [spouseId, setSpouseId] = useState<string | undefined>(existingMember?.spouseId);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsedYear = Number(birthYear);
    const parsedDeathYear = deathYear ? Number(deathYear) : undefined;
    const currentYear = new Date().getFullYear();
    const parents = [fatherId, motherId]
      .map((id) => familyMembers.find((member) => member.id === id))
      .filter((parent): parent is Member => Boolean(parent));
    if (
      !fullName.trim() ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 1800 ||
      parsedYear > currentYear ||
      parents.some((parent) => parsedYear <= parent.birthYear) ||
      (status === 'deceased' &&
        (parsedDeathYear === undefined ||
          !Number.isInteger(parsedDeathYear) ||
          parsedDeathYear < parsedYear ||
          parsedDeathYear > currentYear))
    ) {
      Alert.alert(
        'Thông tin chưa hợp lệ',
        'Kiểm tra họ tên, năm sinh, năm mất và quan hệ cha mẹ. Năm sinh phải sau năm sinh của cha mẹ.',
      );
      return;
    }

    const initials = fullName
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
    const generation = parents.length
      ? Math.max(...parents.map((parent) => parent.generation)) + 1
      : existingMember?.generation ?? Math.max(...familyMembers.map((member) => member.generation), 0) + 1;
    const member: Member = {
      id: existingMember?.id ?? `member-${Date.now()}`,
      fullName: fullName.trim(),
      initials,
      gender,
      birthYear: parsedYear,
      deathYear: status === 'deceased' ? parsedDeathYear : undefined,
      generation,
      branch: branch.trim() || 'Chưa phân chi',
      status,
      hometown: hometown.trim() || 'Chưa cập nhật',
      address: address.trim() || 'Chưa cập nhật',
      occupation: occupation.trim() || 'Chưa cập nhật',
      biography:
        biography.trim() || 'Hồ sơ vừa được thêm và đang chờ bổ sung thông tin.',
      fatherId,
      motherId,
      spouseId,
      childIds: existingMember?.childIds ?? [],
    };

    setSaving(true);
    try {
      const savedMember = existingMember
        ? await updateMember(member)
        : await addMember(member);
      await addNotification({
        id: `member-${existingMember ? 'updated' : 'added'}-${Date.now()}`,
        type: 'member',
        title: existingMember ? 'Đã cập nhật thành viên' : 'Đã thêm thành viên',
        message: `${member.fullName} đã ${existingMember ? 'được cập nhật' : 'được thêm'} trong ${member.branch}.`,
        time: 'Vừa xong',
        unread: true,
      });
      onCreated(savedMember);
    } catch (error) {
      Alert.alert('Không thể lưu thành viên', error instanceof Error ? error.message : 'Đã có lỗi xảy ra.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existingMember || !onDeleted) return;
    Alert.alert(
      'Xóa thành viên?',
      'Hồ sơ và dữ liệu liên quan của thành viên sẽ bị xóa vĩnh viễn.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Xóa', style: 'destructive', onPress: () => void deleteMember(existingMember.id).then(onDeleted).catch((error) => Alert.alert('Không thể xóa', error.message)) },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader actionLabel={onDeleted ? 'Xóa' : undefined} onAction={onDeleted ? remove : undefined} onBack={onBack} title={existingMember ? 'Cập nhật thành viên' : 'Thêm thành viên'} />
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

        <View style={styles.field}>
          <AppText variant="label">Trạng thái</AppText>
          <View style={styles.genderRow}>
            {[
              ['living', 'Còn sống'],
              ['deceased', 'Đã khuất'],
            ].map(([key, label]) => {
              const selected = status === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => setStatus(key as MemberStatus)}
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

        {status === 'deceased' ? (
          <Field
            keyboardType="number-pad"
            label="Năm mất *"
            maxLength={4}
            onChangeText={setDeathYear}
            placeholder="Không được trước năm sinh"
            value={deathYear}
          />
        ) : null}

        <ParentSelector
          candidates={familyMembers.filter((member) => member.gender === 'male')}
          label="Cha"
          onChange={setFatherId}
          selectedId={fatherId}
        />
        <ParentSelector
          candidates={familyMembers.filter((candidate) => candidate.id !== existingMember?.id)}
          label="Vợ/chồng"
          onChange={setSpouseId}
          selectedId={spouseId}
        />
        <ParentSelector
          candidates={familyMembers.filter((member) => member.gender === 'female')}
          label="Mẹ"
          onChange={setMotherId}
          selectedId={motherId}
        />

        <Field
          label="Quê quán"
          onChangeText={setHometown}
          placeholder="Tỉnh/thành phố"
          value={hometown}
        />
        <Field
          label="Địa chỉ"
          onChangeText={setAddress}
          placeholder="Nơi đang sinh sống"
          value={address}
        />
        <Field
          label="Nghề nghiệp"
          onChangeText={setOccupation}
          placeholder="Nghề nghiệp hiện tại"
          value={occupation}
        />
        <Field
          label="Tiểu sử"
          multiline
          onChangeText={setBiography}
          placeholder="Thông tin, đóng góp hoặc câu chuyện nổi bật"
          value={biography}
        />

        <Field
          label="Chi/nhánh"
          onChangeText={setBranch}
          placeholder="Ví dụ: Chi 1"
          value={branch}
        />

        <AppButton label={existingMember ? 'Lưu thay đổi' : 'Lưu thành viên'} loading={saving} onPress={() => void save()} />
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
  multiline?: boolean;
}

function Field({
  label,
  value,
  placeholder,
  onChangeText,
  keyboardType,
  maxLength,
  multiline,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, multiline && styles.multiline]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
    </View>
  );
}

interface ParentSelectorProps {
  label: string;
  candidates: Member[];
  selectedId?: string;
  onChange: (id?: string) => void;
}

function ParentSelector({
  label,
  candidates,
  selectedId,
  onChange,
}: ParentSelectorProps) {
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <ScrollView
        contentContainerStyle={styles.parentOptions}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <Pressable
          onPress={() => onChange(undefined)}
          style={[styles.parentChip, !selectedId && styles.parentChipSelected]}
        >
          <AppText
            color={!selectedId ? colors.inverse : colors.textSecondary}
            variant="caption"
          >
            Chưa xác định
          </AppText>
        </Pressable>
        {candidates.map((candidate) => {
          const selected = selectedId === candidate.id;
          return (
            <Pressable
              key={candidate.id}
              onPress={() => onChange(candidate.id)}
              style={[styles.parentChip, selected && styles.parentChipSelected]}
            >
              <AppText
                color={selected ? colors.inverse : colors.textSecondary}
                variant="caption"
              >
                {candidate.fullName}
              </AppText>
            </Pressable>
          );
        })}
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
  multiline: {
    height: 116,
    paddingTop: spacing.md,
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
  parentOptions: {
    gap: spacing.sm,
  },
  parentChip: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.round,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  parentChipSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
});
