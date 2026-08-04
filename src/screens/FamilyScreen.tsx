import { Ionicons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { AppText } from '../components/AppText';
import { MemberCard } from '../components/MemberCard';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedTabs } from '../components/SegmentedTabs';
import { colors, fonts, radii, shadow, spacing } from '../theme/tokens';
import { Member } from '../types';
import {
  calculateFamilyTreeLayout,
  FamilyTreeConnectorSegment,
} from '../utils/familyTreeLayout';

type FamilyView = 'tree' | 'members';
type MemberFilter = 'all' | 'male' | 'female' | 'deceased' | 'inLaw';

interface FamilyScreenProps {
  familyMembers: Member[];
  onOpenMember: (member: Member) => void;
  onAddMember: () => void;
  onOpenRelationshipFinder: () => void;
  canAddMember: boolean;
}

export function FamilyScreen({
  familyMembers,
  onOpenMember,
  onAddMember,
  onOpenRelationshipFinder,
  canAddMember,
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
        (filter === 'inLaw' && Boolean(member.isInLaw));
      return matchesQuery && matchesFilter;
    });
  }, [familyMembers, filter, query]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        actionLabel={view === 'members' && canAddMember ? '+ Thêm' : undefined}
        onAction={view === 'members' && canAddMember ? onAddMember : undefined}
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
          canAddMember={canAddMember}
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
  const [exporting, setExporting] = useState(false);
  const treeCaptureRef = useRef<View>(null);
  const treeLayout = useMemo(
    () => calculateFamilyTreeLayout(familyMembers),
    [familyMembers],
  );
  const rootMember = familyMembers.find(
    (member) => member.id === treeLayout.rootIds[0],
  );
  const generationLabel =
    treeLayout.minGeneration === undefined
      ? 'CHƯA CÓ DỮ LIỆU'
      : treeLayout.minGeneration === treeLayout.maxGeneration
        ? `ĐỜI THỨ ${treeLayout.minGeneration}`
        : `ĐỜI THỨ ${treeLayout.minGeneration}–${treeLayout.maxGeneration}`;

  const exportTree = async () => {
    if (!treeCaptureRef.current || treeLayout.nodes.length === 0) {
      Alert.alert('Chưa có dữ liệu', 'Hãy thêm thành viên trước khi xuất phả đồ.');
      return;
    }

    setExporting(true);
    try {
      const temporaryUri = await captureRef(treeCaptureRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });
      const exportedFile = new File(Paths.cache, 'So_Do_Gia_Pha.png');
      if (exportedFile.exists) exportedFile.delete();
      new File(temporaryUri).copy(exportedFile);

      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Đã tạo ảnh', `Ảnh được lưu tạm tại ${exportedFile.uri}`);
        return;
      }
      await Sharing.shareAsync(exportedFile.uri, {
        dialogTitle: 'Xuất sơ đồ gia phả',
        mimeType: 'image/png',
        UTI: 'public.png',
      });
    } catch (error) {
      Alert.alert(
        'Không thể xuất phả đồ',
        error instanceof Error ? error.message : 'Đã xảy ra lỗi khi tạo ảnh PNG.',
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={styles.treeContainer}>
      <View style={styles.branchRow}>
        <Pressable style={styles.branchSelector}>
          <AppText numberOfLines={1} variant="bodyMedium">
            {rootMember
              ? `${rootMember.branch} · ${rootMember.fullName}`
              : 'Chưa có thành viên'}
          </AppText>
          <Ionicons color={colors.textSecondary} name="chevron-down" size={18} />
        </Pressable>
        <View style={styles.generationBadge}>
          <AppText color={colors.brand} variant="caption">
            {generationLabel}
          </AppText>
        </View>
        <Pressable
          accessibilityLabel="Tra cứu mối quan hệ"
          onPress={onOpenRelationshipFinder}
          style={styles.relationshipButton}
        >
          <Ionicons color={colors.brand} name="git-compare-outline" size={20} />
        </Pressable>
        <Pressable
          accessibilityLabel="Xuất phả đồ PNG"
          disabled={exporting}
          onPress={() => void exportTree()}
          style={styles.relationshipButton}
        >
          <Ionicons
            color={colors.brand}
            name={exporting ? 'hourglass-outline' : 'download-outline'}
            size={20}
          />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.treeScroller}
        horizontal
        showsHorizontalScrollIndicator={false}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <View
            collapsable={false}
            ref={treeCaptureRef}
            style={{
              backgroundColor: colors.canvas,
              height: treeLayout.height * zoom,
              width: treeLayout.width * zoom,
            }}
          >
            <View
              style={[
                styles.treeCanvas,
                {
                  height: treeLayout.height,
                  transform: [{ scale: zoom }],
                  width: treeLayout.width,
                },
              ]}
            >
              {treeLayout.connectors.map((segment) => (
                <Connector key={segment.id} segment={segment} />
              ))}
              {treeLayout.nodes.map((node) => (
                <TreePerson
                  key={node.member.id}
                  member={node.member}
                  onPress={onOpenMember}
                  selected={node.member.id === treeLayout.rootIds[0]}
                  x={node.x}
                  y={node.y}
                />
              ))}
              {treeLayout.nodes.length === 0 ? (
                <View style={styles.emptyTree}>
                  <Ionicons
                    color={colors.gold}
                    name="git-network-outline"
                    size={42}
                  />
                  <AppText variant="title">Chưa có dữ liệu phả đồ</AppText>
                </View>
              ) : null}
            </View>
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
          onPress={() => setZoom((current) => Math.max(0.5, current - 0.1))}
          style={styles.zoomButton}
        >
          <Ionicons color={colors.brand} name="remove" size={24} />
        </Pressable>
      </View>
    </View>
  );
}

function Connector({ segment }: { segment: FamilyTreeConnectorSegment }) {
  return (
    <View
      style={[
        styles.connector,
        {
          height: segment.height,
          left: segment.x,
          top: segment.y,
          width: segment.width,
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
  canAddMember: boolean;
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
  canAddMember,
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

      {canAddMember ? (
        <Pressable
          accessibilityLabel="Thêm thành viên"
          onPress={onAddMember}
          style={styles.fab}
        >
          <Ionicons color={colors.inverse} name="add" size={28} />
        </Pressable>
      ) : null}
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
    paddingBottom: spacing.xl,
  },
  treeCanvas: {
    transformOrigin: 'top left',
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
  emptyTree: {
    alignItems: 'center',
    gap: spacing.md,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 160,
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
