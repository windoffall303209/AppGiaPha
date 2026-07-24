import { Member } from '../types';

export interface FamilyTreeLayoutOptions {
  nodeWidth?: number;
  nodeHeight?: number;
  horizontalGap?: number;
  verticalGap?: number;
  padding?: number;
  minWidth?: number;
  minHeight?: number;
}

export interface FamilyTreeNodeLayout {
  member: Member;
  x: number;
  y: number;
  width: number;
  height: number;
  depth: number;
}

export interface FamilyTreeConnectorSegment {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FamilyTreeLayout {
  nodes: FamilyTreeNodeLayout[];
  connectors: FamilyTreeConnectorSegment[];
  width: number;
  height: number;
  rootIds: string[];
  minGeneration?: number;
  maxGeneration?: number;
}

const defaultOptions: Required<FamilyTreeLayoutOptions> = {
  nodeWidth: 126,
  nodeHeight: 86,
  horizontalGap: 54,
  verticalGap: 98,
  padding: 32,
  minWidth: 620,
  minHeight: 570,
};

/**
 * Thành viên dâu/rể không có cha mẹ nằm trong cây được hiển thị qua hồ sơ
 * người phối ngẫu, thay vì tạo thêm một gốc rời rạc trên phả đồ huyết thống.
 */
function isStructuralMember(member: Member, memberIds: Set<string>) {
  const hasParentInFamily =
    (member.fatherId ? memberIds.has(member.fatherId) : false) ||
    (member.motherId ? memberIds.has(member.motherId) : false);
  return !member.relation || !member.spouseId || hasParentInFamily;
}

function compareMembers(left: Member, right: Member) {
  return (
    left.generation - right.generation ||
    left.birthYear - right.birthYear ||
    left.fullName.localeCompare(right.fullName, 'vi')
  );
}

/**
 * Tính bố cục cây theo thuật toán Reingold–Tilford đơn giản hóa:
 * - Lá được cấp một cột từ trái sang phải.
 * - Cha/mẹ nằm giữa tâm của người con đầu tiên và cuối cùng.
 * - Mỗi người chỉ có một "cha/mẹ cấu trúc" để đồ thị hai cha mẹ không tạo
 *   node trùng lặp. Ưu tiên fatherId, sau đó motherId và cuối cùng childIds.
 * - Chu trình và dữ liệu mồ côi được cô lập thành các gốc độc lập.
 */
export function calculateFamilyTreeLayout(
  members: Member[],
  customOptions: FamilyTreeLayoutOptions = {},
): FamilyTreeLayout {
  const options = { ...defaultOptions, ...customOptions };
  const allMemberIds = new Set(members.map((member) => member.id));
  const structuralMembers = members
    .filter((member) => isStructuralMember(member, allMemberIds))
    .sort(compareMembers);
  const memberById = new Map(
    structuralMembers.map((member) => [member.id, member]),
  );

  if (structuralMembers.length === 0) {
    return {
      nodes: [],
      connectors: [],
      width: options.minWidth,
      height: options.minHeight,
      rootIds: [],
    };
  }

  const reverseParents = new Map<string, string[]>();
  structuralMembers.forEach((parent) => {
    parent.childIds.forEach((childId) => {
      if (!memberById.has(childId)) return;
      const parentIds = reverseParents.get(childId) ?? [];
      if (!parentIds.includes(parent.id)) parentIds.push(parent.id);
      reverseParents.set(childId, parentIds);
    });
  });

  const parentByChild = new Map<string, string>();
  structuralMembers.forEach((member) => {
    const parentId =
      (member.fatherId && memberById.has(member.fatherId)
        ? member.fatherId
        : undefined) ??
      (member.motherId && memberById.has(member.motherId)
        ? member.motherId
        : undefined) ??
      reverseParents.get(member.id)?.sort((leftId, rightId) =>
        compareMembers(memberById.get(leftId)!, memberById.get(rightId)!),
      )[0];

    if (parentId && parentId !== member.id) {
      parentByChild.set(member.id, parentId);
    }
  });

  const childrenByParent = new Map<string, string[]>();
  parentByChild.forEach((parentId, childId) => {
    const childIds = childrenByParent.get(parentId) ?? [];
    childIds.push(childId);
    childrenByParent.set(parentId, childIds);
  });
  childrenByParent.forEach((childIds) =>
    childIds.sort((leftId, rightId) =>
      compareMembers(memberById.get(leftId)!, memberById.get(rightId)!),
    ),
  );

  const roots = structuralMembers
    .filter((member) => !parentByChild.has(member.id))
    .sort(compareMembers);
  const positions = new Map<
    string,
    { x: number; depth: number; member: Member }
  >();
  const visiting = new Set<string>();
  const visited = new Set<string>();
  let nextLeafX = options.padding;

  const layoutSubtree = (memberId: string, depth: number): number => {
    const member = memberById.get(memberId);
    if (!member) return nextLeafX;

    if (visiting.has(memberId)) {
      parentByChild.delete(memberId);
      return nextLeafX;
    }
    const existing = positions.get(memberId);
    if (existing) return existing.x + options.nodeWidth / 2;

    visiting.add(memberId);
    const childIds = (childrenByParent.get(memberId) ?? []).filter(
      (childId) => !visiting.has(childId),
    );
    const childCenters = childIds.map((childId) =>
      layoutSubtree(childId, depth + 1),
    );

    let x: number;
    if (childCenters.length === 0) {
      x = nextLeafX;
      nextLeafX += options.nodeWidth + options.horizontalGap;
    } else {
      const firstCenter = childCenters[0];
      const lastCenter = childCenters[childCenters.length - 1];
      x = (firstCenter + lastCenter) / 2 - options.nodeWidth / 2;
    }

    positions.set(memberId, { x, depth, member });
    visiting.delete(memberId);
    visited.add(memberId);
    return x + options.nodeWidth / 2;
  };

  roots.forEach((root) => layoutSubtree(root.id, 0));
  structuralMembers.forEach((member) => {
    if (!visited.has(member.id)) {
      roots.push(member);
      layoutSubtree(member.id, 0);
    }
  });

  const minGeneration = Math.min(
    ...structuralMembers.map((member) => member.generation),
  );
  const maxGeneration = Math.max(
    ...structuralMembers.map((member) => member.generation),
  );
  const rowHeight = options.nodeHeight + options.verticalGap;

  const nodes = Array.from(positions.values())
    .map(({ member, x, depth }) => {
      const generationDepth = Math.max(0, member.generation - minGeneration);
      return {
        member,
        x,
        y: options.padding + Math.max(depth, generationDepth) * rowHeight,
        width: options.nodeWidth,
        height: options.nodeHeight,
        depth: Math.max(depth, generationDepth),
      };
    })
    .sort(
      (left, right) =>
        left.y - right.y ||
        left.x - right.x ||
        compareMembers(left.member, right.member),
    );
  const nodeById = new Map(nodes.map((node) => [node.member.id, node]));
  const connectors: FamilyTreeConnectorSegment[] = [];

  parentByChild.forEach((parentId, childId) => {
    const parent = nodeById.get(parentId);
    const child = nodeById.get(childId);
    if (!parent || !child || child.y <= parent.y) return;

    const parentCenterX = parent.x + parent.width / 2;
    const childCenterX = child.x + child.width / 2;
    const startY = parent.y + parent.height;
    const endY = child.y;
    const middleY = startY + (endY - startY) / 2;
    const stroke = 2;

    connectors.push(
      {
        id: `${parentId}-${childId}-start`,
        x: parentCenterX - stroke / 2,
        y: startY,
        width: stroke,
        height: middleY - startY,
      },
      {
        id: `${parentId}-${childId}-bridge`,
        x: Math.min(parentCenterX, childCenterX),
        y: middleY - stroke / 2,
        width: Math.max(stroke, Math.abs(parentCenterX - childCenterX)),
        height: stroke,
      },
      {
        id: `${parentId}-${childId}-end`,
        x: childCenterX - stroke / 2,
        y: middleY,
        width: stroke,
        height: endY - middleY,
      },
    );
  });

  const contentWidth = Math.max(
    ...nodes.map((node) => node.x + node.width + options.padding),
  );
  const contentHeight = Math.max(
    ...nodes.map((node) => node.y + node.height + options.padding),
  );

  return {
    nodes,
    connectors,
    width: Math.max(options.minWidth, contentWidth),
    height: Math.max(options.minHeight, contentHeight),
    rootIds: roots.map((root) => root.id),
    minGeneration,
    maxGeneration,
  };
}
