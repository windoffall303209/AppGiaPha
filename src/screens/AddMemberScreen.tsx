import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { useImageUpload } from '../hooks/useImageUpload';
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
  const { activeFamily, addMember, addNotification, deleteMember, familyMembers, updateMember } = useApp();
  const { error: uploadError, pickAndUpload, uploading } = useImageUpload();
  const [fullName, setFullName] = useState(existingMember?.fullName ?? '');
  const [otherName, setOtherName] = useState(existingMember?.otherName ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(
    existingMember?.dateOfBirth?.slice(0, 10) ??
      (existingMember ? `${existingMember.birthYear}-01-01` : ''),
  );
  const [dateOfDeath, setDateOfDeath] = useState(
    existingMember?.dateOfDeath?.slice(0, 10) ??
      (existingMember?.deathYear ? `${existingMember.deathYear}-01-01` : ''),
  );
  const [gender, setGender] = useState<Gender>(existingMember?.gender ?? 'male');
  const [status, setStatus] = useState<MemberStatus>(existingMember?.status ?? 'living');
  const [isInLaw, setIsInLaw] = useState(existingMember?.isInLaw ?? false);
  const [hometown, setHometown] = useState(existingMember?.hometown ?? '');
  const [address, setAddress] = useState(existingMember?.address ?? '');
  const [education, setEducation] = useState(existingMember?.education ?? '');
  const [occupation, setOccupation] = useState(existingMember?.occupation ?? '');
  const [biography, setBiography] = useState(existingMember?.biography ?? '');
  const [note, setNote] = useState(existingMember?.note ?? '');
  const [role, setRole] = useState(
    existingMember?.role ?? (existingMember?.isInLaw ? '' : existingMember?.branch) ?? '',
  );
  const [fatherId, setFatherId] = useState<string | undefined>(existingMember?.fatherId);
  const [motherId, setMotherId] = useState<string | undefined>(existingMember?.motherId);
  const [spouseId, setSpouseId] = useState<string | undefined>(existingMember?.spouseId);
  const [avatarUrl, setAvatarUrl] = useState(existingMember?.avatarUrl ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const birthDate = parseIsoDate(dateOfBirth);
    const deathDate = status === 'deceased' ? parseIsoDate(dateOfDeath) : undefined;
    const parsedYear = birthDate?.getUTCFullYear() ?? Number.NaN;
    const parsedDeathYear = deathDate?.getUTCFullYear();
    const currentYear = new Date().getFullYear();
    const parents = [fatherId, motherId]
      .map((id) => familyMembers.find((member) => member.id === id))
      .filter((parent): parent is Member => Boolean(parent));
    if (
      !fullName.trim() ||
      !birthDate ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 1800 ||
      parsedYear > currentYear ||
      parents.some((parent) => parsedYear <= parent.birthYear) ||
      (status === 'deceased' &&
        (!deathDate ||
          parsedDeathYear === undefined ||
          !Number.isInteger(parsedDeathYear) ||
          parsedDeathYear < parsedYear ||
          parsedDeathYear > currentYear ||
          deathDate < birthDate))
    ) {
      Alert.alert(
        'Thông tin chưa hợp lệ',
        'Kiểm tra họ tên, ngày sinh, ngày mất và quan hệ cha mẹ. Ngày dùng định dạng YYYY-MM-DD.',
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
      otherName: otherName.trim() || undefined,
      initials,
      gender,
      birthYear: parsedYear,
      dateOfBirth,
      deathYear: status === 'deceased' ? parsedDeathYear : undefined,
      dateOfDeath: status === 'deceased' ? dateOfDeath : undefined,
      generation,
      branch: isInLaw ? 'Dâu/rể' : role.trim() || 'Chưa xác định vai trò',
      role: role.trim() || undefined,
      isInLaw,
      status,
      hometown: hometown.trim() || 'Chưa cập nhật',
      address: address.trim() || 'Chưa cập nhật',
      education: education.trim() || undefined,
      occupation: occupation.trim() || 'Chưa cập nhật',
      biography:
        biography.trim() || 'Hồ sơ vừa được thêm và đang chờ bổ sung thông tin.',
      note: note.trim() || undefined,
      fatherId,
      motherId,
      spouseId,
      avatarUrl: avatarUrl || undefined,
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
        message: `${member.fullName} đã ${existingMember ? 'được cập nhật' : 'được thêm'} trong gia phả.`,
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

  const chooseAvatar = async () => {
    if (!activeFamily) return;
    const uploaded = await pickAndUpload({
      allowsEditing: true,
      bucket: 'avatars',
      entityId: existingMember?.id,
      entityType: 'member',
      familyId: activeFamily.id,
      memberId: existingMember?.id,
    });
    if (uploaded) setAvatarUrl(uploaded.publicUrl);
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

        <View style={styles.avatarSection}>
          <Avatar imageUrl={avatarUrl || undefined} initials={existingMember?.initials || fullName.trim().slice(0, 2).toUpperCase() || 'TV'} size={88} />
          <View style={styles.avatarActions}>
            <AppButton icon="camera-outline" label="Chọn ảnh đại diện" loading={uploading} onPress={() => void chooseAvatar()} variant="outline" />
            {avatarUrl ? <Pressable onPress={() => setAvatarUrl('')}><AppText color={colors.error} variant="caption">Xóa ảnh đã chọn</AppText></Pressable> : null}
          </View>
        </View>
        {uploadError ? <AppText color={colors.error} variant="caption">{uploadError}</AppText> : null}

        <Field
          label="Họ và tên *"
          onChangeText={setFullName}
          placeholder="Ví dụ: Nguyễn Văn Khánh"
          value={fullName}
        />
        <Field
          label="Tên gọi khác"
          onChangeText={setOtherName}
          placeholder="Tên thường gọi hoặc tên húy"
          value={otherName}
        />
        <Field
          label="Ngày sinh *"
          maxLength={10}
          onChangeText={setDateOfBirth}
          placeholder="YYYY-MM-DD"
          value={dateOfBirth}
        />

        <View style={styles.field}>
          <AppText variant="label">Giới tính</AppText>
          <View style={styles.genderRow}>
            {[
              ['male', 'Nam'],
              ['female', 'Nữ'],
              ['unknown', 'Chưa rõ'],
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
          <AppText variant="label">Quan hệ với dòng họ</AppText>
          <View style={styles.genderRow}>
            {[
              [false, 'Huyết thống'],
              [true, 'Dâu/Rể'],
            ].map(([key, label]) => {
              const selected = isInLaw === key;
              return (
                <Pressable
                  key={String(key)}
                  onPress={() => setIsInLaw(key as boolean)}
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
            label="Ngày mất *"
            maxLength={10}
            onChangeText={setDateOfDeath}
            placeholder="YYYY-MM-DD"
            value={dateOfDeath}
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
          label="Trình độ"
          onChangeText={setEducation}
          placeholder="Ví dụ: Đại học"
          value={education}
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
          label="Vai trò"
          onChangeText={setRole}
          placeholder="Ví dụ: Trưởng họ"
          value={role}
        />
        <Field
          label="Ghi chú"
          multiline
          onChangeText={setNote}
          placeholder="Thông tin bổ sung"
          value={note}
        />

        <AppButton label={existingMember ? 'Lưu thay đổi' : 'Lưu thành viên'} loading={saving} onPress={() => void save()} />
      </ScrollView>
    </View>
  );
}

function parseIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value
    ? undefined
    : date;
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
  avatarSection: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.lg,
  },
  avatarActions: {
    alignItems: 'flex-start',
    flex: 1,
    gap: spacing.sm,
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
