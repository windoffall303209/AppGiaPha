import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { ScreenHeader } from '../components/ScreenHeader';
import { useImageUpload } from '../hooks/useImageUpload';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Gender, UserProfile } from '../types';

interface ProfileSettingsScreenProps {
  onBack: () => void;
}

export function ProfileSettingsScreen({ onBack }: ProfileSettingsScreenProps) {
  const { currentProfile, currentUsername, updateProfile } = useApp();
  const [fullName, setFullName] = useState(currentProfile.fullName);
  const [nickname, setNickname] = useState(currentProfile.nickname);
  const [gender, setGender] = useState<Gender | undefined>(currentProfile.gender);
  const [birthYear, setBirthYear] = useState(
    currentProfile.birthYear ? String(currentProfile.birthYear) : '',
  );
  const [hometown, setHometown] = useState(currentProfile.hometown);
  const [avatarUrl, setAvatarUrl] = useState(currentProfile.avatarUrl);
  const [saving, setSaving] = useState(false);
  const { error: uploadError, pickAndUpload, uploading } = useImageUpload();
  const initials = (fullName || currentUsername)
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const changeAvatar = async () => {
    const media = await pickAndUpload({
      bucket: 'avatars',
      entityType: 'profile',
      entityId: currentProfile.id,
      allowsEditing: true,
    });
    if (media) setAvatarUrl(media.publicUrl);
  };

  const save = async () => {
    const parsedBirthYear = birthYear ? Number(birthYear) : undefined;
    const currentYear = new Date().getFullYear();
    if (
      fullName.trim().length < 2 ||
      (parsedBirthYear !== undefined &&
        (!Number.isInteger(parsedBirthYear) ||
          parsedBirthYear < 1900 ||
          parsedBirthYear > currentYear))
    ) {
      Alert.alert(
        'Thông tin chưa hợp lệ',
        'Vui lòng nhập họ tên và năm sinh hợp lệ.',
      );
      return;
    }

    const profile: UserProfile = {
      ...currentProfile,
      fullName: fullName.trim(),
      nickname: nickname.trim(),
      gender,
      birthYear: parsedBirthYear,
      hometown: hometown.trim(),
      avatarUrl,
    };
    setSaving(true);
    await updateProfile(profile);
    setSaving(false);
    Alert.alert('Đã cập nhật', 'Thông tin tài khoản đã được lưu trên thiết bị.', [
      { text: 'Xong', onPress: onBack },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Thông tin cá nhân" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarSection}>
          <Avatar imageUrl={avatarUrl} initials={initials || 'TV'} size={88} />
          <AppButton
            label="Chọn ảnh đại diện"
            loading={uploading}
            onPress={() => void changeAvatar()}
            variant="outline"
          />
          {uploadError ? (
            <AppText color={colors.error} variant="caption">
              {uploadError}
            </AppText>
          ) : null}
        </View>
        <View style={styles.account}>
          <AppText color={colors.textSecondary} variant="caption">
            TÊN ĐĂNG NHẬP
          </AppText>
          <AppText variant="title">@{currentUsername}</AppText>
          <AppText color={colors.textSecondary} variant="caption">
            Tên đăng nhập không thể thay đổi.
          </AppText>
        </View>

        <Field
          label="Họ và tên *"
          onChangeText={setFullName}
          placeholder="Nhập họ và tên"
          value={fullName}
        />
        <Field
          label="Tên gọi khác"
          onChangeText={setNickname}
          placeholder="Biệt danh hoặc tên thường gọi"
          value={nickname}
        />

        <View style={styles.field}>
          <AppText variant="label">Giới tính</AppText>
          <View style={styles.choices}>
            {[
              ['male', 'Nam'],
              ['female', 'Nữ'],
            ].map(([value, label]) => {
              const selected = gender === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setGender(value as Gender)}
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

        <Field
          keyboardType="number-pad"
          label="Năm sinh"
          maxLength={4}
          onChangeText={setBirthYear}
          placeholder="Ví dụ: 1994"
          value={birthYear}
        />
        <Field
          label="Quê quán"
          onChangeText={setHometown}
          placeholder="Tỉnh/thành phố"
          value={hometown}
        />

        <AppButton label="Lưu thay đổi" loading={saving} onPress={() => void save()} />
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

function Field({
  label,
  value,
  placeholder,
  onChangeText,
  keyboardType,
  maxLength,
}: FieldProps) {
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
  account: {
    backgroundColor: colors.goldSoft,
    borderRadius: radii.lg,
    gap: spacing.xs,
    padding: spacing.lg,
  },
  avatarSection: {
    alignItems: 'center',
    gap: spacing.md,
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
