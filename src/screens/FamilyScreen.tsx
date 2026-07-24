import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppText } from '../components/AppText';
import { MemberCard } from '../components/MemberCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { colors, fonts, radii, shadow, spacing } from '../theme/tokens';
import { Member } from '../types';

type FamilyView = 'tree' | 'members';
type MemberFilter = 'all' | 'male' | 'female' | 'deceased' | 'inLaw';

interface FamilyScreenProps {
  familyMembers: Member[];
  onOpenMember: (member: Member) => void;
  onAddMember: () => void;
  onOpenRelationshipFinder: () => void;
}

export function FamilyScreen({
  familyMembers,
  onOpenMember,
  onAddMember,
  onOpenRelationshipFinder,
}: FamilyScreenProps) {
  const [view, setView] = useState<FamilyView>('tree');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<MemberFilter>('all');

  const filteredMembers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi');
    return familyMembers.filter((member) => {
      const matchesQuery =
        !normalizedQuery ||
        member.fullName.toLocaleLowerCase('vi').includes(normalizedQuery) ||
        member.branch.toLocaleLowerCase('vi').includes(normalizedQuery);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'male' && member.gender === 'male') ||
        (filter === 'female' && member.gender === 'female') ||
        (filter === 'deceased' && member.status === 'deceased') ||
        (filter === 'inLaw' && Boolean(member.relation));
      return matchesQuery && matchesFilter;
    });
  }, [familyMembers, filter, query]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={view === 'members' ? '+ Thêm' : undefined}
        onAction={view === 'members' ? onAddMember : undefined}
        title="Gia phả"
      />
      <View style={styles.tabs}>
        <SegmentedTabs
          onChange={setView}
          segments={[
            { key: 'tree', label: 'Phả đồ' },
            { key: 'members', label: 'Thành viên' },
          ]}
          value={view}
        />
      </View>
      {view === 'tree' ? (
        <FamilyTree
          familyMembers={familyMembers}
          onOpenMember={onOpenMember}
          onOpenRelationshipFinder={onOpenRelationshipFinder}
        />
      ) : (
        <MemberDirectory
          filter={filter}
          members={filteredMembers}
          onAddMember={onAddMember}
          onChangeFilter={setFilter}
          onChangeQuery={setQuery}
          onOpenMember={onOpenMember}
          onOpenRelationshipFinder={onOpenRelationshipFinder}
          query={query}
        />
      )}
    </View>
  );
}

function FamilyTree({
  familyMembers,
  onOpenMember,
  onOpenRelationshipFinder,
}: Pick<
  FamilyScreenProps,
  'familyMembers' | 'onOpenMember' | 'onOpenRelationshipFinder'
>) {
  const [zoom, setZoom] = useState(1);

  const findMember = (id: string) =>
    familyMembers.find((member) => member.id === id)!;

  return (
    <View style={styles.treeContainer}>
      <View style={styles.branchRow}>
        <Pressable style={styles.branchSelector}>
          <AppText variant="bodyMedium">Chi 1 · Nguyễn Văn An</AppText>
          <Ionicons color={colors.textSecondary} name="chevron-down" size={18} />
        </Pressable>
        <View style={styles.generationBadge}>
          <AppText color={colors.brand} variant="caption">
            ĐỜI THỨ 4–6
          </AppText>
        </View>
        <Pressable
          accessibilityLabel="Tra cứu mối quan hệ"
          onPress={onOpenRelationshipFinder}
          style={styles.relationshipButton}
        >
          <Ionicons color={colors.brand} name="git-compare-outline" size={20} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.treeScroller}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <View
            style={[
              styles.treeCanvas,
              { transform: [{ scale: zoom }] },
            ]}
          >
            <Connector left={299} top={118} vertical length={56} />
            <Connector left={120} top={172} length={360} />
            <Connector left={120} top={172} vertical length={44} />
            <Connector left={299} top={172} vertical length={44} />
            <Connector left={478} top={172} vertical length={44} />
            <Connector left={299} top={302} vertical length={58} />
            <Connector left={205} top={358} length={190} />
            <Connector left={205} top={358} vertical length={44} />
            <Connector left={393} top={358} vertical length={44} />

            <TreePerson
              member={findMember('an')}
              onPress={onOpenMember}
              selected
              x={236}
              y={32}
            />
            <TreePerson member={findMember('minh')} onPress={onOpenMember} x={56} y={216} />
            <TreePerson member={findMember('cuong')} onPress={onOpenMember} x={236} y={216} />
            <TreePerson member={findMember('dung')} onPress={onOpenMember} x={416} y={216} />
            <TreePerson member={findMember('nam')} onPress={onOpenMember} x={141} y={402} />
            <TreePerson member={findMember('mai')} onPress={onOpenMember} x={331} y={402} />
          </View>
        </ScrollView>
      </ScrollView>

      <View style={styles.zoomControls}>
        <Pressable
          accessibilityLabel="Phóng to phả đồ"
          onPress={() => setZoom((current) => Math.min(1.2, current + 0.1))}
          style={styles.zoomButton}
        >
          <Ionicons color={colors.brand} name="add" size={24} />
        </Pressable>
        <Pressable
          accessibilityLabel="Thu nhỏ phả đồ"
          onPress={() => setZoom((current) => Math.max(0.8, current - 0.1))}
          style={styles.zoomButton}
        >
          <Ionicons color={colors.brand} name="remove" size={24} />
        </Pressable>
      </View>
    </View>
  );
}

interface ConnectorProps {
  left: number;
  top: number;
  length: number;
  vertical?: boolean;
}

function Connector({ left, top, length, vertical = false }: ConnectorProps) {
  return (
    <View
      style={[
        styles.connector,
        {
          height: vertical ? length : 2,
          left,
          top,
          width: vertical ? 2 : length,
        },
      ]}
    />
  );
}

interface TreePersonProps {
  member: Member;
  onPress: (member: Member) => void;
  selected?: boolean;
  x: number;
  y: number;
}

function TreePerson({ member, onPress, selected = false, x, y }: TreePersonProps) {
  const shortName = member.fullName.split(' ').slice(-2).join(' ');

  return (
    <Pressable
      onPress={() => onPress(member)}
      style={[
        styles.treePerson,
        selected && styles.treePersonSelected,
        { left: x, top: y },
      ]}
    >
      <View style={[styles.treeAvatar, selected && styles.treeAvatarSelected]}>
        <AppText color={colors.brand} variant="label">
          {member.initials.slice(-1)}
        </AppText>
      </View>
      <AppText
        color={selected ? colors.inverse : colors.text}
        numberOfLines={1}
        variant="label"
      >
        {selected ? member.fullName : shortName}
      </AppText>
      <AppText
        color={selected ? colors.goldSoft : colors.textSecondary}
        variant="caption"
      >
        {member.birthYear}
        {member.deathYear ? ` – ${member.deathYear}` : ''}
      </AppText>
    </Pressable>
  );
}

interface MemberDirectoryProps {
  query: string;
  filter: MemberFilter;
  members: Member[];
  onChangeQuery: (value: string) => void;
  onChangeFilter: (value: MemberFilter) => void;
  onOpenMember: (member: Member) => void;
  onAddMember: () => void;
  onOpenRelationshipFinder: () => void;
}

function MemberDirectory({
  query,
  filter,
  members: filteredMembers,
  onChangeQuery,
  onChangeFilter,
  onOpenMember,
  onAddMember,
  onOpenRelationshipFinder,
}: MemberDirectoryProps) {
  const filters: Array<{ key: MemberFilter; label: string }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'male', label: 'Nam' },
    { key: 'female', label: 'Nữ' },
    { key: 'deceased', label: 'Đã khuất' },
    { key: 'inLaw', label: 'Dâu/Rể' },
  ];

  return (
    <View style={styles.directory}>
      <View style={styles.search}>
        <Ionicons color={colors.textSecondary} name="search" size={20} />
        <TextInput
          onChangeText={onChangeQuery}
          placeholder="Tìm theo họ tên, đời, chi..."
          placeholderTextColor={colors.textSecondary}
          style={styles.searchInput}
          value={query}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.filters}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        {filters.map((item) => {
          const selected = item.key === filter;
          return (
            <Pressable
              key={item.key}
              onPress={() => onChangeFilter(item.key)}
              style={[styles.filterChip, selected && styles.filterChipSelected]}
            >
              <AppText
                color={selected ? colors.inverse : colors.textSecondary}
                variant="caption"
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.directorySummary}>
        <AppText color={colors.textSecondary} variant="label">
          {filteredMembers.length} thành viên
        </AppText>
        <Pressable onPress={onOpenRelationshipFinder}>
          <AppText color={colors.brand} variant="label">
            Tra cứu quan hệ
          </AppText>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.memberList}
        showsVerticalScrollIndicator={false}
      >
        {filteredMembers.map((member) => (
          <MemberCard key={member.id} member={member} onPress={onOpenMember} />
        ))}
        {filteredMembers.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons color={colors.gold} name="people-outline" size={36} />
            <AppText variant="title">Không tìm thấy thành viên</AppText>
            <AppText color={colors.textSecondary} style={styles.emptyCopy}>
              Thử thay đổi từ khóa hoặc bộ lọc đang chọn.
            </AppText>
          </View>
        ) : null}
      </ScrollView>

      <Pressable
        accessibilityLabel="Thêm thành viên"
        onPress={onAddMember}
        style={styles.fab}
      >
        <Ionicons color={colors.inverse} name="add" size={28} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  tabs: {
    backgroundColor: colors.surface,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  treeContainer: {
    flex: 1,
  },
  branchRow: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  branchSelector: {
    alignItems: 'center',
    backgroundColor: colors.muted,
    borderRadius: radii.md,
    flex: 1,
    flexDirection: 'row',
    height: 44,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  generationBadge: {
    backgroundColor: colors.goldSoft,
    borderRadius: radii.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  relationshipButton: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radii.md,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  treeScroller: {
    minWidth: 620,
  },
  treeCanvas: {
    height: 570,
    transformOrigin: 'top left',
    width: 620,
  },
  connector: {
    backgroundColor: colors.gold,
    opacity: 0.65,
    position: 'absolute',
  },
  treePerson: {
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    height: 86,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    position: 'absolute',
    width: 126,
  },
  treePersonSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  treeAvatar: {
    alignItems: 'center',
    backgroundColor: colors.muted,
    borderRadius: radii.round,
    height: 34,
    justifyContent: 'center',
    marginBottom: spacing.xs,
    width: 34,
  },
  treeAvatarSelected: {
    backgroundColor: colors.goldSoft,
  },
  zoomControls: {
    bottom: spacing.lg,
    gap: spacing.sm,
    position: 'absolute',
    right: spacing.lg,
  },
  zoomButton: {
    ...shadow,
    alignItems: 'center',
    backgroundColor: colors.raised,
    borderRadius: radii.md,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  directory: {
    flex: 1,
    paddingHorizontal: spacing.lg,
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
  filters: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  filterChip: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: radii.round,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 9,
  },
  filterChipSelected: {
    backgroundColor: colors.brand,
    borderColor: colors.brand,
  },
  directorySummary: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  memberList: {
    gap: spacing.sm,
    paddingBottom: 90,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
    paddingTop: 70,
  },
  emptyCopy: {
    textAlign: 'center',
  },
  fab: {
    ...shadow,
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: radii.lg,
    bottom: spacing.lg,
    height: 56,
    justifyContent: 'center',
    position: 'absolute',
    right: spacing.lg,
    width: 56,
  },
});
