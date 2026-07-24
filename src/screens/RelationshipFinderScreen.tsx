import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '../components/AppText';
import { Avatar } from '../components/Avatar';
import { MemberCard } from '../components/MemberCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { useApp } from '../state/AppContext';
import { colors, fonts, radii, spacing } from '../theme/tokens';
import { Member } from '../types';

interface RelationshipFinderScreenProps {
  onBack: () => void;
  onOpenMember: (member: Member) => void;
}

type SelectedSide = 'first' | 'second';

export function RelationshipFinderScreen({
  onBack,
  onOpenMember,
}: RelationshipFinderScreenProps) {
  const { familyMembers } = useApp();
  const [firstMemberId, setFirstMemberId] = useState(
    familyMembers.find((member) => member.id === 'nam')?.id ?? familyMembers[0]?.id,
  );
  const [secondMemberId, setSecondMemberId] = useState(
    familyMembers.find((member) => member.id === 'an')?.id ?? familyMembers[1]?.id,
  );
  const [selecting, setSelecting] = useState<SelectedSide | null>(null);
  const [query, setQuery] = useState('');

  const firstMember = familyMembers.find((member) => member.id === firstMemberId);
  const secondMember = familyMembers.find((member) => member.id === secondMemberId);
  const relationshipPath = useMemo(
    () =>
      firstMember && secondMember
        ? findRelationshipPath(firstMember.id, secondMember.id, familyMembers)
        : [],
    [familyMembers, firstMember, secondMember],
  );

  if (selecting) {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi');
    const filteredMembers = familyMembers.filter((member) =>
      member.fullName.toLocaleLowerCase('vi').includes(normalizedQuery),
    );
    return (
      <View style={styles.container}>
        <ScreenHeader
          onBack={() => {
            setSelecting(null);
            setQuery('');
          }}
          title={selecting === 'first' ? 'Chọn người thứ nhất' : 'Chọn người thứ hai'}
        />
        <View style={styles.search}>
          <Ionicons color={colors.textSecondary} name="search" size={20} />
          <TextInput
            autoFocus
            onChangeText={setQuery}
            placeholder="Tìm theo họ tên"
            placeholderTextColor={colors.textSecondary}
            style={styles.searchInput}
            value={query}
          />
        </View>
        <ScrollView contentContainerStyle={styles.memberList}>
          {filteredMembers.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              onPress={() => {
                if (selecting === 'first') {
                  setFirstMemberId(member.id);
                } else {
                  setSecondMemberId(member.id);
                }
                setSelecting(null);
                setQuery('');
              }}
            />
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader onBack={onBack} title="Tra cứu quan hệ" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppText color={colors.textSecondary}>
          Chọn hai thành viên để tìm đường liên kết ngắn nhất trong phả hệ.
        </AppText>

        <View style={styles.selectors}>
          <MemberSelector
            label="Người thứ nhất"
            member={firstMember}
            onPress={() => setSelecting('first')}
          />
          <View style={styles.swap}>
            <Pressable
              accessibilityLabel="Đổi vị trí hai thành viên"
              onPress={() => {
                setFirstMemberId(secondMemberId);
                setSecondMemberId(firstMemberId);
              }}
              style={styles.swapButton}
            >
              <Ionicons color={colors.brand} name="swap-vertical" size={22} />
            </Pressable>
          </View>
          <MemberSelector
            label="Người thứ hai"
            member={secondMember}
            onPress={() => setSelecting('second')}
          />
        </View>

        {firstMember && secondMember && relationshipPath.length ? (
          <>
            <View style={styles.result}>
              <AppText color={colors.goldSoft} variant="label">
                KẾT QUẢ
              </AppText>
              <AppText color={colors.inverse} variant="heading2">
                {describeRelationship(firstMember, secondMember, relationshipPath)}
              </AppText>
              <AppText color={colors.goldSoft} variant="caption">
                {relationshipPath.length - 1} liên kết trong phả hệ
              </AppText>
            </View>

            <View style={styles.pathSection}>
              <AppText variant="title">Đường liên kết</AppText>
              <View style={styles.path}>
                {relationshipPath.map((member, index) => (
                  <View key={member.id}>
                    <Pressable
                      onPress={() => onOpenMember(member)}
                      style={styles.pathMember}
                    >
                      <Avatar initials={member.initials} size={42} />
                      <View style={styles.pathCopy}>
                        <AppText variant="bodyMedium">{member.fullName}</AppText>
                        <AppText color={colors.textSecondary} variant="caption">
                          Đời {member.generation} · {member.branch}
                        </AppText>
                      </View>
                      <Ionicons
                        color={colors.textSecondary}
                        name="chevron-forward"
                        size={18}
                      />
                    </Pressable>
                    {index < relationshipPath.length - 1 ? (
                      <View style={styles.pathConnector} />
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          </>
        ) : (
          <View style={styles.empty}>
            <Ionicons color={colors.gold} name="git-compare-outline" size={42} />
            <AppText variant="title">Chưa tìm thấy liên kết</AppText>
            <AppText color={colors.textSecondary} style={styles.emptyCopy}>
              Hãy bổ sung thông tin cha, mẹ, vợ/chồng hoặc con trong hồ sơ.
            </AppText>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

interface MemberSelectorProps {
  label: string;
  member?: Member;
  onPress: () => void;
}

function MemberSelector({ label, member, onPress }: MemberSelectorProps) {
  return (
    <Pressable onPress={onPress} style={styles.selector}>
      <AppText color={colors.textSecondary} variant="caption">
        {label}
      </AppText>
      <View style={styles.selectorMain}>
        {member ? <Avatar initials={member.initials} size={46} /> : null}
        <View style={styles.selectorCopy}>
          <AppText numberOfLines={1} variant="bodyMedium">
            {member?.fullName ?? 'Chọn thành viên'}
          </AppText>
          {member ? (
            <AppText color={colors.textSecondary} variant="caption">
              Đời {member.generation}
            </AppText>
          ) : null}
        </View>
        <Ionicons color={colors.brand} name="chevron-down" size={19} />
      </View>
    </Pressable>
  );
}

function findRelationshipPath(
  startId: string,
  targetId: string,
  members: Member[],
) {
  const byId = new Map(members.map((member) => [member.id, member]));
  const neighbors = new Map<string, Set<string>>();
  const connect = (firstId: string, secondId?: string) => {
    if (!secondId || !byId.has(secondId)) return;
    if (!neighbors.has(firstId)) neighbors.set(firstId, new Set());
    if (!neighbors.has(secondId)) neighbors.set(secondId, new Set());
    neighbors.get(firstId)?.add(secondId);
    neighbors.get(secondId)?.add(firstId);
  };

  members.forEach((member) => {
    connect(member.id, member.fatherId);
    connect(member.id, member.motherId);
    connect(member.id, member.spouseId);
    member.childIds.forEach((childId) => connect(member.id, childId));
  });

  const queue: string[][] = [[startId]];
  const visited = new Set([startId]);
  while (queue.length) {
    const path = queue.shift()!;
    const currentId = path[path.length - 1];
    if (currentId === targetId) {
      return path.map((id) => byId.get(id)).filter((member): member is Member => Boolean(member));
    }
    neighbors.get(currentId)?.forEach((neighborId) => {
      if (!visited.has(neighborId)) {
        visited.add(neighborId);
        queue.push([...path, neighborId]);
      }
    });
  }
  return [];
}

function describeRelationship(first: Member, second: Member, path: Member[]) {
  if (first.id === second.id) return 'Đây là cùng một thành viên';
  if (first.fatherId === second.id) return `${second.fullName} là cha của ${first.fullName}`;
  if (first.motherId === second.id) return `${second.fullName} là mẹ của ${first.fullName}`;
  if (second.fatherId === first.id)
    return `${first.fullName} là cha của ${second.fullName}`;
  if (second.motherId === first.id)
    return `${first.fullName} là mẹ của ${second.fullName}`;
  if (first.spouseId === second.id)
    return `${first.fullName} và ${second.fullName} là vợ chồng`;
  if (
    first.fatherId &&
    first.fatherId === second.fatherId ||
    first.motherId &&
    first.motherId === second.motherId
  ) {
    return `${first.fullName} và ${second.fullName} là anh/chị/em`;
  }
  const generationGap = Math.abs(first.generation - second.generation);
  if (generationGap && path.length - 1 === generationGap) {
    return `${first.fullName} và ${second.fullName} có quan hệ trực hệ cách ${generationGap} đời`;
  }
  return `${first.fullName} và ${second.fullName} có quan hệ họ hàng`;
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
  selectors: {
    gap: spacing.sm,
  },
  selector: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  selectorMain: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  selectorCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  swap: {
    alignItems: 'center',
    height: 12,
    zIndex: 1,
  },
  swapButton: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.round,
    height: 40,
    justifyContent: 'center',
    position: 'absolute',
    top: -14,
    width: 40,
  },
  result: {
    backgroundColor: colors.brand,
    borderRadius: radii.xl,
    gap: spacing.sm,
    padding: spacing.xl,
  },
  pathSection: {
    gap: spacing.md,
  },
  path: {
    backgroundColor: colors.raised,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  pathMember: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 62,
  },
  pathCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  pathConnector: {
    backgroundColor: colors.gold,
    height: 18,
    marginLeft: 20,
    width: 2,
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
    margin: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  memberList: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingTop: 60,
  },
  emptyCopy: {
    textAlign: 'center',
  },
});
