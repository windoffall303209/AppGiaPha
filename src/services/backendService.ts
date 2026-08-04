import * as SecureStore from 'expo-secure-store';

import {
  Album,
  AppNotification,
  Article,
  Family,
  FamilyEvent,
  FamilyLinkRequest,
  FamilyRole,
  MediaAsset,
  Member,
  MemberEditProposal,
  UserProfile,
} from '../types';
import type { NotificationPreferences } from '../state/AppContext';
import {
  ApiError,
  ApiSession,
  ApiUser,
  apiRequest,
  clearApiSession,
  getApiSession,
  resolveApiAssetUrl,
  saveApiSession,
} from './apiClient';

export interface WorkspaceData {
  userId: string;
  username: string;
  profile: UserProfile;
  families: Family[];
  activeFamily?: Family;
  linkedMemberId?: string;
  members: Member[];
  notifications: AppNotification[];
  proposals: MemberEditProposal[];
  linkRequests: FamilyLinkRequest[];
  events: FamilyEvent[];
  articles: Article[];
  albums: Album[];
  notificationPreferences: NotificationPreferences;
}

interface FamilyWorkspaceResponse {
  family: Record<string, any>;
  members: Record<string, any>[];
  parentChildRelations: Record<string, any>[];
  marriages: Record<string, any>[];
}

const DEFAULT_FAMILY_ID =
  process.env.EXPO_PUBLIC_DEFAULT_FAMILY_ID?.trim() || '1';
const ACTIVE_FAMILY_KEY = 'gia-pha-viet-active-family';
const KNOWN_FAMILIES_KEY = 'gia-pha-viet-known-families';
const PROFILE_KEY = 'gia-pha-viet-local-profile';
const DASHBOARD_SETTINGS_KEY = 'gia-pha-viet-dashboard-settings';
const NOTIFICATIONS_KEY = 'gia-pha-viet-local-notifications';
const PREFERENCES_KEY = 'gia-pha-viet-notification-preferences';

const defaultPreferences: NotificationPreferences = {
  events: true,
  articles: true,
  memberChanges: true,
  sound: true,
};

function userStorageKey(prefix: string, userId: number | string) {
  return `${prefix}.${userId}`;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const value = await SecureStore.getItemAsync(key);
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown) {
  await SecureStore.setItemAsync(key, JSON.stringify(value));
}

async function requireSession() {
  const session = await getApiSession();
  if (!session) throw new Error('AUTH_REQUIRED');
  return session;
}

function roleForUser(user: ApiUser): FamilyRole {
  const identity = `${user.email} ${user.name ?? ''}`.toLowerCase();
  return identity.includes('admin') ? 'OWNER' : 'VIEWER';
}

function initials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
}

function yearOf(value?: string | null) {
  if (!value) return undefined;
  const year = new Date(value).getFullYear();
  return Number.isFinite(year) ? year : undefined;
}

function dateFromYear(value?: number) {
  return value ? `${value}-01-01` : null;
}

function mapFamily(row: Record<string, any>, role: FamilyRole): Family {
  return {
    id: String(row.id),
    code: String(row.id),
    name: row.name,
    origin: row.originPlace ?? '',
    description: row.description ?? '',
    role,
    dashboardTitle: row.name,
    dashboardMessage: row.description ?? '',
    dashboardImageUrl: resolveApiAssetUrl(row.coverImageUrl),
  };
}

function mapMembers(workspace: FamilyWorkspaceResponse): Member[] {
  const rows = workspace.members ?? [];
  const relations = workspace.parentChildRelations ?? [];
  const marriages = workspace.marriages ?? [];

  return rows.map((row) => {
    const rowId = String(row.id);
    const parents = relations
      .filter((relation) => String(relation.childId) === rowId)
      .map((relation) =>
        rows.find((candidate) => candidate.id === relation.parentId),
      )
      .filter(Boolean) as Record<string, any>[];
    const spouseRelation = marriages.find(
      (marriage) =>
        String(marriage.memberAId) === rowId ||
        String(marriage.memberBId) === rowId,
    );
    const spouseId = spouseRelation
      ? String(
          String(spouseRelation.memberAId) === rowId
            ? spouseRelation.memberBId
            : spouseRelation.memberAId,
        )
      : undefined;

    return {
      id: rowId,
      familyId: String(row.familyId),
      fullName: row.fullName,
      otherName: row.otherName ?? undefined,
      initials: initials(row.fullName),
      gender: row.gender === 'female' || row.gender === 'male' ? row.gender : 'unknown',
      birthYear: yearOf(row.dateOfBirth) ?? new Date().getFullYear(),
      dateOfBirth: row.dateOfBirth ?? undefined,
      deathYear: yearOf(row.dateOfDeath),
      dateOfDeath: row.dateOfDeath ?? undefined,
      generation: row.generation ?? 1,
      branch: row.isInLaw ? 'Dâu/rể' : row.role ?? '',
      role: row.role ?? undefined,
      isInLaw: Boolean(row.isInLaw),
      relation: row.otherName ?? row.role ?? undefined,
      status: row.isDeceased ? 'deceased' : 'living',
      hometown: row.placeOfBirth ?? '',
      address: row.currentAddress ?? '',
      education: row.education ?? undefined,
      occupation: row.occupation ?? '',
      biography: row.biography ?? '',
      note: row.note ?? undefined,
      fatherId: parents.find((parent) => parent.gender === 'male')
        ? String(parents.find((parent) => parent.gender === 'male')!.id)
        : undefined,
      motherId: parents.find((parent) => parent.gender === 'female')
        ? String(parents.find((parent) => parent.gender === 'female')!.id)
        : undefined,
      spouseId,
      avatarUrl: resolveApiAssetUrl(row.avatarUrl),
      childIds: relations
        .filter((relation) => String(relation.parentId) === rowId)
        .map((relation) => String(relation.childId)),
    };
  });
}

function recurrenceMetadata(row: Record<string, any>) {
  if (!row.recurrenceRule) return {};
  try {
    const value = JSON.parse(row.recurrenceRule);
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function mapEvent(row: Record<string, any>): FamilyEvent {
  const startsAt = new Date(row.startAt);
  const metadata = recurrenceMetadata(row) as Record<string, any>;
  return {
    id: String(row.id),
    title: row.title,
    day: String(startsAt.getDate()).padStart(2, '0'),
    month: `THÁNG ${startsAt.getMonth() + 1}`,
    dateLabel: startsAt.toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
    time: startsAt.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    location: row.location ?? '',
    description: row.description ?? '',
    visibility:
      row.visibility === 'PUBLIC' || row.visibility === 'ADMIN_ONLY'
        ? row.visibility
        : 'FAMILY',
    cancelled: row.status === 'CANCELLED',
    startsAt: row.startAt,
    endsAt: row.endAt ?? undefined,
    status: row.status,
    eventType: row.eventType ?? 'OTHER',
    inputCalendar: metadata.inputCalendar ?? 'SOLAR',
    recurrence: metadata.recurrence ?? {
      frequency: row.isRecurring ? 'YEARLY' : 'NONE',
      interval: 1,
    },
    reminders: Array.isArray(metadata.reminders) ? metadata.reminders : [],
    sendNotification: Boolean(metadata.sendNotification),
    cancelReason: metadata.cancelReason,
    coverUrl: resolveApiAssetUrl(row.coverImageUrl),
  };
}

function mapArticle(row: Record<string, any>): Article {
  const blocks = Array.isArray(row.content) ? row.content : [];
  const plainContent =
    typeof row.content === 'string'
      ? row.content
      : blocks
          .filter((block: any) => block.type !== 'IMAGE')
          .map((block: any) => block.text ?? '')
          .join('\n\n');

  return {
    id: String(row.id),
    title: row.title,
    summary: row.summary ?? '',
    category: row.category ?? '',
    publishedAt: row.publishedAt
      ? new Date(row.publishedAt).toLocaleDateString('vi-VN')
      : 'Bản nháp',
    visibility:
      row.visibility === 'PUBLIC' || row.visibility === 'ADMIN_ONLY'
        ? row.visibility
        : 'FAMILY',
    status: ['DRAFT', 'PENDING', 'PUBLISHED', 'REJECTED', 'ARCHIVED'].includes(
      row.status,
    )
      ? row.status
      : 'DRAFT',
    content: plainContent,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    coverUrl: resolveApiAssetUrl(row.thumbnailUrl),
    contentBlocks: blocks.map((block: any) => ({
      type:
        block.type === 'HEADING'
          ? ('heading' as const)
          : block.type === 'IMAGE'
            ? ('image' as const)
            : ('paragraph' as const),
      value: resolveApiAssetUrl(block.imageUrl) ?? block.text ?? '',
    })),
  };
}

function mapMedia(
  row: Record<string, any>,
  familyId: string,
  albumId: string,
): MediaAsset {
  const publicUrl = resolveApiAssetUrl(row.url) ?? row.url;
  return {
    id: String(row.id),
    familyId,
    albumId,
    ownerId: String(row.uploadedById ?? ''),
    bucket: 'family-media',
    path: publicUrl,
    kind: row.type === 'VIDEO' ? 'video' : 'image',
    mimeType: row.type === 'VIDEO' ? 'video/mp4' : 'image/jpeg',
    publicUrl,
    createdAt: row.uploadedAt ?? new Date().toISOString(),
    caption: row.description ?? undefined,
  };
}

function mapAlbum(row: Record<string, any>, mediaRows: Record<string, any>[]): Album {
  const familyId = String(row.familyId);
  const albumId = String(row.id);
  const media = mediaRows.map((item) => mapMedia(item, familyId, albumId));
  const albumColors = ['#7A1F2B', '#1F5D50', '#6B4E71', '#8A5A20'];
  return {
    id: albumId,
    title: row.title,
    description: row.description ?? '',
    itemCount: media.length,
    visibility: row.visibility === 'PUBLIC' ? 'PUBLIC' : 'INTERNAL',
    status: row.status === 'HIDDEN' ? 'HIDDEN' : 'VISIBLE',
    accent: albumColors[Number(row.id) % albumColors.length],
    coverUrl: resolveApiAssetUrl(row.coverImage),
    createdAt: row.createdAt,
    media,
  };
}

function memberPayload(member: Member) {
  const dateOfBirth =
    member.dateOfBirth && yearOf(member.dateOfBirth) === member.birthYear
      ? member.dateOfBirth
      : dateFromYear(member.birthYear);
  const dateOfDeath =
    member.dateOfDeath && yearOf(member.dateOfDeath) === member.deathYear
      ? member.dateOfDeath
      : dateFromYear(member.deathYear);

  return {
    fullName: member.fullName,
    otherName: member.otherName ?? member.relation ?? null,
    gender: member.gender,
    generation: member.generation,
    role: member.role ?? (member.isInLaw ? null : member.branch || null),
    dateOfBirth,
    isDeceased: member.status === 'deceased',
    isInLaw: member.isInLaw ?? member.branch === 'Dâu/rể',
    dateOfDeath,
    placeOfBirth: member.hometown || null,
    currentAddress: member.address || null,
    avatarUrl: member.avatarUrl || null,
    education: member.education || null,
    occupation: member.occupation || null,
    biography: member.biography || null,
    note: member.note || null,
  };
}

function eventPayload(event: Partial<FamilyEvent> & { title: string; startsAt: string }) {
  return {
    title: event.title,
    description: event.description ?? null,
    eventType: event.eventType ?? 'OTHER',
    status: event.cancelled ? 'CANCELLED' : event.status ?? 'UPCOMING',
    visibility: event.visibility ?? 'FAMILY',
    startAt: event.startsAt,
    endAt: event.endsAt ?? null,
    location: event.location ?? null,
    coverImageUrl: event.coverUrl ?? null,
    isRecurring: event.recurrence?.frequency !== 'NONE',
    recurrenceRule: JSON.stringify({
      inputCalendar: event.inputCalendar ?? 'SOLAR',
      recurrence: event.recurrence ?? { frequency: 'NONE', interval: 1 },
      reminders: event.reminders ?? [],
      sendNotification: Boolean(event.sendNotification),
      ...(event.cancelReason ? { cancelReason: event.cancelReason } : {}),
    }),
  };
}

function articlePayload(article: Partial<Article> & { title: string }) {
  const content =
    article.contentBlocks?.map((block, index) => ({
      id: `${Date.now()}-${index}`,
      type:
        block.type === 'heading'
          ? 'HEADING'
          : block.type === 'image'
            ? 'IMAGE'
            : 'PARAGRAPH',
      ...(block.type === 'image'
        ? { imageUrl: block.value }
        : { text: block.value }),
    })) ??
    [
      {
        id: `${Date.now()}-content`,
        type: 'PARAGRAPH',
        text: article.content ?? article.summary ?? '',
      },
    ];
  return {
    title: article.title,
    summary: article.summary ?? null,
    content,
    category: article.category ?? null,
    status: article.status ?? 'DRAFT',
    visibility: article.visibility ?? 'FAMILY',
    thumbnailUrl: article.coverUrl ?? null,
    publishedAt:
      article.status === 'PUBLISHED'
        ? article.publishedAt && !article.publishedAt.includes('/')
          ? article.publishedAt
          : new Date().toISOString()
        : null,
  };
}

async function knownFamilyIds(userId: number) {
  const stored = await readJson<string[]>(
    userStorageKey(KNOWN_FAMILIES_KEY, userId),
    [],
  );
  return Array.from(new Set([DEFAULT_FAMILY_ID, ...stored]));
}

async function rememberFamily(userId: number, familyId: string) {
  const ids = await knownFamilyIds(userId);
  if (!ids.includes(familyId)) ids.push(familyId);
  await writeJson(userStorageKey(KNOWN_FAMILIES_KEY, userId), ids);
}

async function getFamilies(user: ApiUser, activeFamilyId: string) {
  const ids = Array.from(
    new Set([activeFamilyId, ...(await knownFamilyIds(user.id))]),
  );
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        return await apiRequest<Record<string, any>>(`/families/${id}`);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    }),
  );
  const role = roleForUser(user);
  const dashboardSettings = await readJson<Record<string, Partial<Family>>>(
    userStorageKey(DASHBOARD_SETTINGS_KEY, user.id),
    {},
  );
  return results.filter(Boolean).map((row) => {
    const family = mapFamily(row!, role);
    return { ...family, ...dashboardSettings[family.id] };
  });
}

async function localProfile(user: ApiUser, familyId: string) {
  const saved = await readJson<Partial<UserProfile>>(
    userStorageKey(PROFILE_KEY, user.id),
    {},
  );
  return {
    id: String(user.id),
    username: user.email,
    fullName: user.name || user.email.split('@')[0],
    nickname: saved.nickname ?? '',
    gender: saved.gender,
    birthYear: saved.birthYear,
    hometown: saved.hometown ?? '',
    avatarUrl: saved.avatarUrl,
    activeFamilyId: familyId,
    linkedMemberId: saved.linkedMemberId,
    role: roleForUser(user),
  } satisfies UserProfile;
}

function proposalChanges(row: Record<string, any>) {
  const changes = row.changes ?? {};
  const result: MemberEditProposal['changes'] = {};
  const next = (key: string) => changes[key]?.new;
  if (next('fullName') !== undefined) result.fullName = next('fullName');
  if (next('dateOfBirth')) result.birthYear = yearOf(next('dateOfBirth'));
  if (next('dateOfDeath')) result.deathYear = yearOf(next('dateOfDeath'));
  if (next('placeOfBirth') !== undefined) result.hometown = next('placeOfBirth');
  if (next('currentAddress') !== undefined) result.address = next('currentAddress');
  if (next('occupation') !== undefined) result.occupation = next('occupation');
  if (next('biography') !== undefined) result.biography = next('biography');
  if (next('isDeceased') !== undefined) {
    result.status = next('isDeceased') ? 'deceased' : 'living';
  }
  return result;
}

export const backendService = {
  async getAccessToken() {
    return (await getApiSession())?.accessToken;
  },

  async login(email: string, password: string) {
    try {
      const session = await apiRequest<ApiSession>('/auth/login', {
        method: 'POST',
        auth: false,
        body: { email: email.trim().toLowerCase(), password },
      });
      await saveApiSession(session);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return false;
      throw error;
    }
  },

  async register(email: string, password: string) {
    try {
      const normalized = email.trim().toLowerCase();
      const session = await apiRequest<ApiSession>('/auth/register', {
        method: 'POST',
        auth: false,
        body: {
          email: normalized,
          password,
          name: normalized.split('@')[0],
        },
      });
      await saveApiSession(session);
      return 'success' as const;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return 'duplicate' as const;
      }
      if (error instanceof ApiError && error.status === 400) {
        return 'invalid' as const;
      }
      throw error;
    }
  },

  async logout() {
    const session = await getApiSession();
    try {
      if (session?.refreshToken) {
        await apiRequest('/auth/logout', {
          method: 'POST',
          auth: false,
          body: { refreshToken: session.refreshToken },
        });
      }
    } finally {
      await clearApiSession();
    }
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const session = await requireSession();
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        auth: false,
        body: {
          email: session.user.email,
          currentPassword,
          newPassword,
        },
      });
      await clearApiSession();
      return 'success' as const;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return 'wrong-password' as const;
      }
      throw error;
    }
  },

  async getWorkspace(): Promise<WorkspaceData | null> {
    const session = await getApiSession();
    if (!session) return null;
    const user = await apiRequest<ApiUser>('/auth/me');
    await saveApiSession({ ...session, user });

    const activeKey = userStorageKey(ACTIVE_FAMILY_KEY, user.id);
    const activeFamilyId =
      (await SecureStore.getItemAsync(activeKey)) || DEFAULT_FAMILY_ID;
    const families = await getFamilies(user, activeFamilyId);
    const activeFamily =
      families.find((family) => family.id === activeFamilyId) ?? families[0];
    if (!activeFamily) {
      throw new Error(
        `Không tìm thấy gia phả mặc định có mã ${DEFAULT_FAMILY_ID}.`,
      );
    }
    await SecureStore.setItemAsync(activeKey, activeFamily.id);
    await rememberFamily(user.id, activeFamily.id);

    const familyId = activeFamily.id;
    const [
      familyWorkspace,
      events,
      posts,
      albumRows,
      requests,
      notifications,
      preferences,
    ] = await Promise.all([
      apiRequest<FamilyWorkspaceResponse>(`/families/${familyId}/members`),
      apiRequest<Record<string, any>[]>(`/families/${familyId}/events`),
      apiRequest<Record<string, any>[]>(`/families/${familyId}/posts`),
      apiRequest<Record<string, any>[]>(`/families/${familyId}/albums`),
      apiRequest<Record<string, any>[]>(
        `/families/${familyId}/edit-requests`,
      ),
      readJson<AppNotification[]>(
        userStorageKey(NOTIFICATIONS_KEY, user.id),
        [],
      ),
      readJson<NotificationPreferences>(
        userStorageKey(PREFERENCES_KEY, user.id),
        defaultPreferences,
      ),
    ]);
    const albumDetails = await Promise.all(
      albumRows.map((album) =>
        apiRequest<Record<string, any>>(`/albums/${album.id}`),
      ),
    );
    const members = mapMembers(familyWorkspace);
    const profile = await localProfile(user, familyId);

    return {
      userId: String(user.id),
      username: user.email,
      profile,
      families,
      activeFamily,
      linkedMemberId: profile.linkedMemberId,
      members,
      notifications,
      proposals: requests.map((request) => ({
        id: String(request.id),
        familyId: String(request.familyId),
        memberId: String(request.targetMemberId),
        memberName:
          members.find(
            (member) => member.id === String(request.targetMemberId),
          )?.fullName ?? 'Thành viên',
        requestedBy: request.submittedByName,
        createdAt: new Date(request.createdAt).toLocaleString('vi-VN'),
        status: String(request.status).toLowerCase() as
          | 'pending'
          | 'approved'
          | 'rejected',
        changes: proposalChanges(request),
      })),
      linkRequests: [],
      events: events.map(mapEvent),
      articles: posts.map(mapArticle),
      albums: albumDetails.map((album) =>
        mapAlbum(album, album.media ?? []),
      ),
      notificationPreferences: preferences,
    };
  },

  async updateProfile(profile: UserProfile) {
    const session = await requireSession();
    const user = await apiRequest<ApiUser>(`/users/${session.user.id}`, {
      method: 'PATCH',
      body: { name: profile.fullName },
    });
    await saveApiSession({ ...session, user });
    await writeJson(userStorageKey(PROFILE_KEY, user.id), {
      nickname: profile.nickname,
      gender: profile.gender,
      birthYear: profile.birthYear,
      hometown: profile.hometown,
      avatarUrl: profile.avatarUrl,
      linkedMemberId: profile.linkedMemberId,
    });
  },

  async switchActiveFamily(familyId: string) {
    const session = await requireSession();
    await apiRequest(`/families/${familyId}`);
    await SecureStore.setItemAsync(
      userStorageKey(ACTIVE_FAMILY_KEY, session.user.id),
      familyId,
    );
    await rememberFamily(session.user.id, familyId);
  },

  async createFamily(
    input: Pick<Family, 'name' | 'code' | 'origin'> &
      Partial<Pick<Family, 'description' | 'foundedYear'>>,
  ) {
    const session = await requireSession();
    const row = await apiRequest<Record<string, any>>('/families', {
      method: 'POST',
      body: {
        name: input.name,
        originPlace: input.origin || null,
        description: input.description || null,
      },
    });
    const id = String(row.id);
    await rememberFamily(session.user.id, id);
    await this.switchActiveFamily(id);
    return mapFamily(row, roleForUser(session.user));
  },

  async updateFamily(family: Family) {
    const row = await apiRequest<Record<string, any>>(
      `/families/${family.id}`,
      {
        method: 'PATCH',
        body: {
          name: family.name,
          originPlace: family.origin || null,
          description: family.description || null,
          coverImageUrl: family.dashboardImageUrl || null,
        },
      },
    );
    return {
      ...mapFamily(row, family.role),
      dashboardTitle: family.dashboardTitle,
      dashboardMessage: family.dashboardMessage,
      marqueeMessage: family.marqueeMessage,
      dashboardImageUrl:
        family.dashboardImageUrl ?? resolveApiAssetUrl(row.coverImageUrl),
    };
  },

  async deleteFamily(familyId: string) {
    await apiRequest(`/families/${familyId}`, { method: 'DELETE' });
  },

  async updateFamilyDashboard(
    familyId: string,
    input: Pick<
      Family,
      | 'dashboardTitle'
      | 'dashboardMessage'
      | 'marqueeMessage'
      | 'dashboardImageUrl'
    >,
  ) {
    const session = await requireSession();
    const row = await apiRequest<Record<string, any>>(
      `/families/${familyId}`,
      {
        method: 'PATCH',
        body: {
          ...(input.dashboardTitle ? { name: input.dashboardTitle } : {}),
          description: input.dashboardMessage ?? null,
          coverImageUrl: input.dashboardImageUrl ?? null,
        },
      },
    );
    const family = {
      ...mapFamily(row, roleForUser(session.user)),
      ...input,
    };
    const key = userStorageKey(DASHBOARD_SETTINGS_KEY, session.user.id);
    const settings = await readJson<Record<string, Partial<Family>>>(key, {});
    settings[familyId] = {
      dashboardTitle: input.dashboardTitle,
      dashboardMessage: input.dashboardMessage,
      marqueeMessage: input.marqueeMessage,
      dashboardImageUrl: input.dashboardImageUrl,
    };
    await writeJson(key, settings);
    return family;
  },

  async addMember(familyId: string, member: Member) {
    const row = await apiRequest<Record<string, any>>(
      `/families/${familyId}/members`,
      { method: 'POST', body: memberPayload(member) },
    );
    const memberId = String(row.id);
    const parentIds = [member.fatherId, member.motherId].filter(
      Boolean,
    ) as string[];
    await Promise.all(
      parentIds.map((parentId) =>
        apiRequest('/parent-child-relations', {
          method: 'POST',
          body: {
            parentId: Number(parentId),
            childId: Number(memberId),
            relationType: 'biological_child',
          },
        }),
      ),
    );
    if (member.spouseId) {
      await apiRequest('/marriages', {
        method: 'POST',
        body: {
          memberAId: Number(memberId),
          memberBId: Number(member.spouseId),
          status: 'ACTIVE',
        },
      });
    }
    return {
      ...member,
      id: memberId,
      familyId,
      avatarUrl: resolveApiAssetUrl(row.avatarUrl),
    };
  },

  async updateMember(_familyId: string, member: Member) {
    const row = await apiRequest<Record<string, any>>(
      `/members/${member.id}`,
      { method: 'PATCH', body: memberPayload(member) },
    );
    return {
      ...member,
      avatarUrl: resolveApiAssetUrl(row.avatarUrl),
    };
  },

  async deleteMember(_familyId: string, memberId: string) {
    await apiRequest(`/members/${memberId}`, { method: 'DELETE' });
  },

  async saveEvent(
    familyId: string,
    event: Partial<FamilyEvent> & { title: string; startsAt: string },
  ) {
    const row = await apiRequest<Record<string, any>>(
      event.id ? `/events/${event.id}` : `/families/${familyId}/events`,
      {
        method: event.id ? 'PATCH' : 'POST',
        body: eventPayload(event),
      },
    );
    return mapEvent(row);
  },

  async saveArticle(
    familyId: string,
    article: Partial<Article> & { title: string },
  ) {
    const row = await apiRequest<Record<string, any>>(
      article.id ? `/posts/${article.id}` : `/families/${familyId}/posts`,
      {
        method: article.id ? 'PATCH' : 'POST',
        body: articlePayload(article),
      },
    );
    return mapArticle(row);
  },

  async saveAlbum(
    familyId: string,
    album: Partial<Album> & { title: string },
  ) {
    const row = await apiRequest<Record<string, any>>(
      album.id ? `/albums/${album.id}` : `/families/${familyId}/albums`,
      {
        method: album.id ? 'PATCH' : 'POST',
        body: {
          title: album.title,
          description: album.description ?? null,
          visibility: album.visibility ?? 'INTERNAL',
          status: album.status ?? 'VISIBLE',
          ...(album.coverUrl !== undefined
            ? { coverImage: album.coverUrl || null }
            : {}),
        },
      },
    );
    return mapAlbum(row, row.media ?? []);
  },

  async deleteActivity(kind: 'event' | 'article' | 'album', id: string) {
    const resource =
      kind === 'event' ? 'events' : kind === 'article' ? 'posts' : 'albums';
    await apiRequest(`/${resource}/${id}`, { method: 'DELETE' });
  },

  async deleteMedia(media: MediaAsset) {
    if (!media.albumId) throw new Error('Thiếu mã album của tệp.');
    await apiRequest(`/albums/${media.albumId}/media/${media.id}`, {
      method: 'DELETE',
    });
  },

  async updateMediaCaption(media: MediaAsset, caption: string) {
    if (!media.albumId) throw new Error('Thiếu mã album của tệp.');
    await apiRequest(`/albums/${media.albumId}/media/${media.id}`, {
      method: 'PATCH',
      body: { description: caption },
    });
  },

  async createMemberEditProposal(
    familyId: string,
    proposal: MemberEditProposal,
  ) {
    const session = await requireSession();
    const changes: Record<string, { old: null; new: unknown }> = {};
    const add = (key: string, value: unknown) => {
      if (value !== undefined) changes[key] = { old: null, new: value };
    };
    add('fullName', proposal.changes.fullName);
    add('dateOfBirth', dateFromYear(proposal.changes.birthYear));
    add('dateOfDeath', dateFromYear(proposal.changes.deathYear));
    add('placeOfBirth', proposal.changes.hometown);
    add('currentAddress', proposal.changes.address);
    add('occupation', proposal.changes.occupation);
    add('biography', proposal.changes.biography);
    add(
      'isDeceased',
      proposal.changes.status === undefined
        ? undefined
        : proposal.changes.status === 'deceased',
    );
    await apiRequest(`/families/${familyId}/edit-requests`, {
      method: 'POST',
      body: {
        targetMemberId: Number(proposal.memberId),
        requestType: 'edit_member',
        changes,
        reason: 'Đề xuất cập nhật thông tin từ ứng dụng Android',
        submittedByName: proposal.requestedBy || session.user.name || session.user.email,
      },
    });
  },

  async reviewMemberEditProposal(id: string, approve: boolean) {
    const session = await requireSession();
    await apiRequest(`/edit-requests/${id}/${approve ? 'approve' : 'reject'}`, {
      method: 'PATCH',
      body: { reviewedBy: session.user.name || session.user.email },
    });
  },

  async createFamilyLinkRequest(_familyId: string, _memberId: string) {
    throw new Error(
      'Tính năng liên kết tài khoản với thành viên chưa được hỗ trợ.',
    );
  },

  async reviewFamilyLinkRequest(_id: string, _approve: boolean) {
    throw new Error(
      'Tính năng duyệt liên kết tài khoản chưa được hỗ trợ.',
    );
  },

  async unlinkCurrentAccount(_familyId: string) {
    throw new Error(
      'Tính năng hủy liên kết tài khoản chưa được hỗ trợ.',
    );
  },

  async markNotificationRead(id: string) {
    const session = await requireSession();
    const key = userStorageKey(NOTIFICATIONS_KEY, session.user.id);
    const notifications = await readJson<AppNotification[]>(key, []);
    await writeJson(
      key,
      notifications.map((item) =>
        item.id === id ? { ...item, unread: false } : item,
      ),
    );
  },

  async markAllNotificationsRead() {
    const session = await requireSession();
    const key = userStorageKey(NOTIFICATIONS_KEY, session.user.id);
    const notifications = await readJson<AppNotification[]>(key, []);
    await writeJson(
      key,
      notifications.map((item) => ({ ...item, unread: false })),
    );
  },

  async addNotification(
    notification: AppNotification,
    _familyId?: string,
  ) {
    const session = await requireSession();
    const key = userStorageKey(NOTIFICATIONS_KEY, session.user.id);
    const notifications = await readJson<AppNotification[]>(key, []);
    await writeJson(key, [notification, ...notifications].slice(0, 100));
  },

  async updateNotificationPreferences(
    preferences: NotificationPreferences,
  ) {
    const session = await requireSession();
    await writeJson(
      userStorageKey(PREFERENCES_KEY, session.user.id),
      preferences,
    );
  },

  async searchFamilies(query: string) {
    const session = await requireSession();
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    const ids = await knownFamilyIds(session.user.id);
    if (/^\d+$/.test(normalized) && !ids.includes(normalized)) {
      ids.push(normalized);
    }
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          return await apiRequest<Record<string, any>>(`/families/${id}`);
        } catch (error) {
          if (error instanceof ApiError && error.status === 404) return null;
          throw error;
        }
      }),
    );
    return results
      .filter(Boolean)
      .map((family) => mapFamily(family!, 'VIEWER'))
      .filter(
        (family) =>
          family.id === normalized ||
          family.name.toLowerCase().includes(normalized) ||
          family.origin.toLowerCase().includes(normalized),
      );
  },

  async listFamilyCandidates(familyId: string) {
    const workspace = await apiRequest<FamilyWorkspaceResponse>(
      `/families/${familyId}/members`,
    );
    return mapMembers(workspace);
  },
};
