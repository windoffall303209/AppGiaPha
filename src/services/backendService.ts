import {
  AppNotification,
  Album,
  Article,
  Family,
  FamilyLinkRequest,
  FamilyRole,
  Member,
  MemberEditProposal,
  FamilyEvent,
  MediaAsset,
  UserProfile,
} from '../types';
import type { NotificationPreferences } from '../state/AppContext';
import { requireSupabase } from './supabaseClient';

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

const defaultPreferences: NotificationPreferences = {
  events: true,
  articles: true,
  memberChanges: true,
  sound: true,
};

function toAuthEmail(usernameOrEmail: string) {
  const normalized = usernameOrEmail.trim().toLowerCase();
  return normalized.includes('@')
    ? normalized
    : `${normalized}@app.giaphaviet.vn`;
}

function throwOnError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

function mapMember(row: Record<string, any>, rows: Record<string, any>[]): Member {
  return {
    id: row.id,
    familyId: row.family_id,
    fullName: row.full_name,
    initials: row.initials,
    gender: row.gender,
    birthYear: row.birth_year,
    deathYear: row.death_year ?? undefined,
    generation: row.generation,
    branch: row.branch,
    relation: row.relation_label ?? undefined,
    status: row.status,
    hometown: row.hometown,
    address: row.address,
    occupation: row.occupation,
    biography: row.biography,
    fatherId: row.father_id ?? undefined,
    motherId: row.mother_id ?? undefined,
    spouseId: row.spouse_id ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    childIds: rows
      .filter(
        (candidate) =>
          candidate.father_id === row.id || candidate.mother_id === row.id,
      )
      .map((candidate) => candidate.id),
  };
}

function mapFamily(row: Record<string, any>, role: FamilyRole): Family {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    origin: row.origin,
    foundedYear: row.founded_year ?? undefined,
    description: row.description,
    role,
    dashboardTitle: row.dashboard_title ?? undefined,
    dashboardMessage: row.dashboard_message ?? undefined,
    marqueeMessage: row.marquee_message ?? undefined,
    dashboardImageUrl: row.dashboard_image_url ?? undefined,
  };
}

function formatNotificationTime(createdAt: string) {
  const elapsedMinutes = Math.floor(
    (Date.now() - new Date(createdAt).getTime()) / 60_000,
  );
  if (elapsedMinutes < 1) return 'Vừa xong';
  if (elapsedMinutes < 60) return `${elapsedMinutes} phút trước`;
  if (elapsedMinutes < 1_440) {
    return `${Math.floor(elapsedMinutes / 60)} giờ trước`;
  }
  return new Date(createdAt).toLocaleDateString('vi-VN');
}

function mapEvent(row: Record<string, any>): FamilyEvent {
  const startsAt = new Date(row.starts_at);
  return {
    id: row.id,
    title: row.title,
    day: String(startsAt.getDate()).padStart(2, '0'),
    month: `THÁNG ${startsAt.getMonth() + 1}`,
    dateLabel: startsAt.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }),
    time: startsAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    location: row.location,
    description: row.description,
    visibility: row.visibility,
    cancelled: row.status === 'CANCELLED',
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at ?? undefined,
    eventType: row.event_type ?? 'OTHER',
    inputCalendar: row.input_calendar ?? 'SOLAR',
    recurrence: row.recurrence ?? { frequency: 'NONE', interval: 1 },
    reminders: Array.isArray(row.reminders) ? row.reminders : [],
    sendNotification: Boolean(row.send_notification),
    cancelReason: row.cancel_reason ?? undefined,
  };
}

function mapArticle(row: Record<string, any>): Article {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    category: row.category,
    publishedAt: row.published_at ? new Date(row.published_at).toLocaleDateString('vi-VN') : 'Bản nháp',
    visibility: row.visibility,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    coverUrl: row.cover_url ?? undefined,
    contentBlocks: Array.isArray(row.content_blocks) ? row.content_blocks : [],
  };
}

function mapAlbum(row: Record<string, any>, media: MediaAsset[] = []): Album {
  return { id: row.id, title: row.title, description: row.description, visibility: row.visibility, accent: row.accent, itemCount: media.length, createdAt: row.created_at, media };
}

export const backendService = {
  async getAccessToken() {
    const { data, error } = await requireSupabase().auth.getSession();
    throwOnError(error);
    return data.session?.access_token;
  },

  async login(username: string, password: string) {
    const { error } = await requireSupabase().auth.signInWithPassword({
      email: toAuthEmail(username),
      password,
    });
    return !error;
  },

  async register(username: string, password: string) {
    const normalizedUsername = username.trim().toLowerCase();
    const { data, error } = await requireSupabase().auth.signUp({
      email: toAuthEmail(normalizedUsername),
      password,
      options: { data: { username: normalizedUsername } },
    });
    if (error) {
      return error.message.toLowerCase().includes('already')
        ? ('duplicate' as const)
        : ('invalid' as const);
    }
    return data.user ? ('success' as const) : ('invalid' as const);
  },

  async logout() {
    const { error } = await requireSupabase().auth.signOut();
    throwOnError(error);
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    const email = userData.user?.email;
    if (!email) return 'wrong-password' as const;

    const { error: verifyError } = await client.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (verifyError) return 'wrong-password' as const;

    const { error } = await client.auth.updateUser({ password: newPassword });
    throwOnError(error);
    return 'success' as const;
  },

  async getWorkspace(): Promise<WorkspaceData | null> {
    const client = requireSupabase();
    const { data: authData, error: authError } = await client.auth.getUser();
    throwOnError(authError);
    const user = authData.user;
    if (!user) return null;

    const { data: profileRow, error: profileError } = await client
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    throwOnError(profileError);

    const { data: membershipRows, error: membershipError } = await client
      .from('family_memberships')
      .select('family_id, role, linked_member_id, families(*)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: true });
    throwOnError(membershipError);

    const memberships = membershipRows ?? [];
    const activeMembership =
      memberships.find((membership: any) => membership.family_id === profileRow.active_family_id) ??
      memberships[0];
    const families = memberships
      .map((membership: any) => {
        const familyRow = Array.isArray(membership.families)
          ? membership.families[0]
          : membership.families;
        return familyRow
          ? mapFamily(familyRow, membership.role as FamilyRole)
          : undefined;
      })
      .filter(Boolean) as Family[];
    const role = (activeMembership?.role ?? 'VIEWER') as FamilyRole;
    const activeFamily = families.find(
      (family) => family.id === activeMembership?.family_id,
    );
    const familyId = activeFamily?.id;

    const [
      membersResult,
      notificationsResult,
      proposalsResult,
      linkRequestsResult,
      preferencesResult,
      eventsResult,
      postsResult,
      albumsResult,
      mediaResult,
    ] = await Promise.all([
      familyId
        ? client.from('members').select('*').eq('family_id', familyId)
        : Promise.resolve({ data: [], error: null }),
      client
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
      familyId
        ? client
            .from('member_edit_requests')
            .select('*, members(full_name), profiles!member_edit_requests_requested_by_fkey(username)')
            .eq('family_id', familyId)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      familyId
        ? client
            .from('family_link_requests')
            .select('*, members(full_name), families(name), profiles!family_link_requests_user_id_fkey(username)')
            .eq('family_id', familyId)
            .order('created_at', { ascending: false })
        : client
            .from('family_link_requests')
            .select('*, members(full_name), families(name), profiles!family_link_requests_user_id_fkey(username)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
      client
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle(),
      familyId ? client.from('family_events').select('*').eq('family_id', familyId).order('starts_at') : Promise.resolve({ data: [], error: null }),
      familyId ? client.from('posts').select('*').eq('family_id', familyId).order('published_at', { ascending: false, nullsFirst: false }) : Promise.resolve({ data: [], error: null }),
      familyId ? client.from('albums').select('*').eq('family_id', familyId).order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
      familyId ? client.from('media_assets').select('*').eq('family_id', familyId).eq('entity_type', 'album').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
    ]);
    [
      membersResult,
      notificationsResult,
      proposalsResult,
      linkRequestsResult,
      preferencesResult,
      eventsResult,
      postsResult,
      albumsResult,
      mediaResult,
    ].forEach((result) => throwOnError(result.error));

    const memberRows = (membersResult.data ?? []) as Record<string, any>[];
    const mediaByAlbum = new Map<string, MediaAsset[]>();
    (mediaResult.data ?? []).forEach((row: any) => {
      const item: MediaAsset = { id: row.id, familyId: row.family_id ?? undefined, ownerId: row.owner_id, memberId: row.member_id ?? undefined, bucket: row.storage_bucket, path: row.storage_path, kind: row.kind, mimeType: row.mime_type, sizeBytes: row.size_bytes ?? undefined, publicUrl: row.public_url, createdAt: row.created_at, caption: row.caption ?? undefined };
      if (row.entity_id) mediaByAlbum.set(row.entity_id, [...(mediaByAlbum.get(row.entity_id) ?? []), item]);
    });
    const profile: UserProfile = {
      id: user.id,
      username: profileRow.username,
      fullName: profileRow.full_name,
      nickname: profileRow.nickname,
      gender: profileRow.gender ?? undefined,
      birthYear: profileRow.birth_year ?? undefined,
      hometown: profileRow.hometown,
      avatarUrl: profileRow.avatar_url ?? undefined,
      activeFamilyId: familyId,
      linkedMemberId: activeMembership?.linked_member_id ?? undefined,
      role,
    };

    return {
      userId: user.id,
      username: profileRow.username,
      profile,
      families,
      activeFamily,
      linkedMemberId: activeMembership?.linked_member_id ?? undefined,
      members: memberRows.map((row) => mapMember(row, memberRows)),
      notifications: (notificationsResult.data ?? []).map((row: any) => ({
        id: row.id,
        type: row.type,
        title: row.title,
        message: row.message,
        time: formatNotificationTime(row.created_at),
        unread: !row.read_at,
      })),
      proposals: (proposalsResult.data ?? []).map((row: any) => ({
        id: row.id,
        familyId: row.family_id,
        memberId: row.member_id,
        memberName: row.members?.full_name ?? 'Thành viên',
        requestedBy: row.profiles?.username ?? profileRow.username,
        createdAt: new Date(row.created_at).toLocaleString('vi-VN'),
        status: row.status,
        changes: row.changes,
      })),
      linkRequests: (linkRequestsResult.data ?? []).map((row: any) => ({
        id: row.id,
        familyId: row.family_id,
        userId: row.user_id,
        username: row.username || row.profiles?.username || profileRow.username,
        memberId: row.member_id,
        memberName: row.members?.full_name ?? 'Thành viên',
        familyName: row.families?.name ?? activeFamily?.name ?? 'Gia phả',
        createdAt: new Date(row.created_at).toLocaleString('vi-VN'),
        status: row.status,
      })),
      events: (eventsResult.data ?? []).map(mapEvent),
      articles: (postsResult.data ?? []).map(mapArticle),
      albums: (albumsResult.data ?? []).map((row: any) => mapAlbum(row, mediaByAlbum.get(row.id) ?? [])),
      notificationPreferences: preferencesResult.data
        ? {
            events: preferencesResult.data.events,
            articles: preferencesResult.data.articles,
            memberChanges: preferencesResult.data.member_changes,
            sound: preferencesResult.data.sound,
          }
        : defaultPreferences,
    };
  },

  async updateProfile(profile: UserProfile) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { error } = await client
      .from('profiles')
      .update({
        full_name: profile.fullName,
        nickname: profile.nickname,
        gender: profile.gender ?? null,
        birth_year: profile.birthYear ?? null,
        hometown: profile.hometown,
        avatar_url: profile.avatarUrl ?? null,
      })
      .eq('id', userData.user.id);
    throwOnError(error);
  },

  async switchActiveFamily(familyId: string) {
    const { error } = await requireSupabase().rpc('set_active_family', {
      target_family_id: familyId,
    });
    throwOnError(error);
  },

  async createFamily(input: Pick<Family, 'name' | 'code' | 'origin'> & Partial<Pick<Family, 'description' | 'foundedYear'>>) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('create_family', {
      family_name: input.name,
      family_code: input.code,
      family_origin: input.origin,
    });
    throwOnError(error);
    const created = Array.isArray(data) ? data[0] : data;
    if (!created) throw new Error('FAMILY_CREATE_FAILED');
    if (input.description || input.foundedYear) {
      return this.updateFamily({
        ...mapFamily(created, 'OWNER'),
        description: input.description ?? '',
        foundedYear: input.foundedYear,
      });
    }
    return mapFamily(created, 'OWNER');
  },

  async updateFamily(family: Family) {
    const { data, error } = await requireSupabase().rpc('update_owned_family', {
      target_family_id: family.id,
      family_name: family.name,
      family_code: family.code,
      family_origin: family.origin,
      family_description: family.description,
      family_founded_year: family.foundedYear ?? null,
    });
    throwOnError(error);
    const updated = Array.isArray(data) ? data[0] : data;
    if (!updated) throw new Error('FAMILY_UPDATE_FAILED');
    return mapFamily(updated, family.role);
  },

  async deleteFamily(familyId: string) {
    const { error } = await requireSupabase().rpc('delete_owned_family', {
      target_family_id: familyId,
    });
    throwOnError(error);
  },

  async updateFamilyDashboard(familyId: string, input: Pick<Family, 'dashboardTitle' | 'dashboardMessage' | 'marqueeMessage' | 'dashboardImageUrl'>) {
    const { data, error } = await requireSupabase().rpc('update_owned_family_dashboard_media', {
      target_family_id: familyId,
      new_dashboard_title: input.dashboardTitle ?? '',
      new_dashboard_message: input.dashboardMessage ?? '',
      new_marquee_message: input.marqueeMessage ?? '',
      new_dashboard_image_url: input.dashboardImageUrl ?? null,
    });
    throwOnError(error);
    const updated = Array.isArray(data) ? data[0] : data;
    if (!updated) throw new Error('FAMILY_DASHBOARD_UPDATE_FAILED');
    return mapFamily(updated, 'OWNER');
  },

  async addMember(familyId: string, member: Member) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { data, error } = await client
      .from('members')
      .insert({
        family_id: familyId,
        full_name: member.fullName,
        initials: member.initials,
        gender: member.gender,
        birth_year: member.birthYear,
        death_year: member.deathYear ?? null,
        generation: member.generation,
        branch: member.branch,
        relation_label: member.relation ?? null,
        status: member.status,
        hometown: member.hometown,
        address: member.address,
        occupation: member.occupation,
        biography: member.biography,
        father_id: member.fatherId ?? null,
        mother_id: member.motherId ?? null,
        spouse_id: member.spouseId ?? null,
        avatar_url: member.avatarUrl ?? null,
        created_by: userData.user.id,
      })
      .select('*')
      .single();
    throwOnError(error);
    return mapMember(data, [data]);
  },

  async updateMember(familyId: string, member: Member) {
    const { data, error } = await requireSupabase()
      .from('members')
      .update({
        full_name: member.fullName,
        initials: member.initials,
        gender: member.gender,
        birth_year: member.birthYear,
        death_year: member.deathYear ?? null,
        generation: member.generation,
        branch: member.branch,
        relation_label: member.relation ?? null,
        status: member.status,
        hometown: member.hometown,
        address: member.address,
        occupation: member.occupation,
        biography: member.biography,
        father_id: member.fatherId ?? null,
        mother_id: member.motherId ?? null,
        spouse_id: member.spouseId ?? null,
        avatar_url: member.avatarUrl ?? null,
      })
      .eq('id', member.id)
      .eq('family_id', familyId)
      .select('*')
      .single();
    throwOnError(error);
    return mapMember(data, [data]);
  },

  async deleteMember(familyId: string, memberId: string) {
    const { error } = await requireSupabase()
      .from('members')
      .delete()
      .eq('id', memberId)
      .eq('family_id', familyId);
    throwOnError(error);
  },

  async saveEvent(familyId: string, event: Partial<FamilyEvent> & { title: string; startsAt: string }) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const payload = { family_id: familyId, title: event.title.trim(), description: event.description?.trim() ?? '', location: event.location?.trim() ?? '', starts_at: event.startsAt, ends_at: event.endsAt ?? null, visibility: event.visibility ?? 'INTERNAL', status: event.status ?? (event.cancelled ? 'CANCELLED' : 'UPCOMING'), event_type: event.eventType ?? 'OTHER', input_calendar: event.inputCalendar ?? 'SOLAR', recurrence: event.recurrence ?? { frequency: 'NONE', interval: 1 }, reminders: event.reminders ?? [], send_notification: event.sendNotification ?? false, cancel_reason: event.cancelReason ?? null };
    const query = event.id ? client.from('family_events').update(payload).eq('id', event.id) : client.from('family_events').insert({ ...payload, created_by: userData.user.id });
    const { data, error } = await query.select('*').single();
    throwOnError(error);
    return mapEvent(data);
  },

  async saveArticle(familyId: string, article: Partial<Article> & { title: string }) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const status = article.status ?? 'DRAFT';
    const payload = { family_id: familyId, title: article.title.trim(), summary: article.summary?.trim() ?? '', content: article.content?.trim() ?? '', category: article.category?.trim() || 'Tin tức', visibility: article.visibility ?? 'INTERNAL', status, published_at: status === 'PUBLISHED' ? new Date().toISOString() : null, cover_url: article.coverUrl ?? null, content_blocks: article.contentBlocks ?? [] };
    const query = article.id ? client.from('posts').update(payload).eq('id', article.id) : client.from('posts').insert({ ...payload, author_id: userData.user.id });
    const { data, error } = await query.select('*').single();
    throwOnError(error);
    return mapArticle(data);
  },

  async saveAlbum(familyId: string, album: Partial<Album> & { title: string }) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const payload = { family_id: familyId, title: album.title.trim(), description: album.description?.trim() ?? '', visibility: album.visibility ?? 'INTERNAL', accent: album.accent ?? '#7A1F2B' };
    const query = album.id ? client.from('albums').update(payload).eq('id', album.id) : client.from('albums').insert({ ...payload, created_by: userData.user.id });
    const { data, error } = await query.select('*').single();
    throwOnError(error);
    return mapAlbum(data);
  },

  async deleteActivity(kind: 'event' | 'article' | 'album', id: string) {
    const table = kind === 'event' ? 'family_events' : kind === 'article' ? 'posts' : 'albums';
    const { error } = await requireSupabase().from(table).delete().eq('id', id);
    throwOnError(error);
  },

  async deleteMedia(media: MediaAsset) {
    const client = requireSupabase();
    const { error: storageError } = await client.storage.from(media.bucket).remove([media.path]);
    throwOnError(storageError);
    const { error: rowError } = await client.from('media_assets').delete().eq('id', media.id);
    throwOnError(rowError);
  },

  async updateMediaCaption(media: MediaAsset, caption: string) {
    const { error } = await requireSupabase()
      .from('media_assets')
      .update({ caption: caption.trim() })
      .eq('id', media.id);
    throwOnError(error);
  },

  async createMemberEditProposal(
    familyId: string,
    proposal: MemberEditProposal,
  ) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { error } = await client.from('member_edit_requests').insert({
      family_id: familyId,
      member_id: proposal.memberId,
      requested_by: userData.user.id,
      changes: proposal.changes,
    });
    throwOnError(error);
  },

  async reviewMemberEditProposal(id: string, approve: boolean) {
    const { error } = await requireSupabase().rpc(
      'review_member_edit_request',
      { request_id: id, approve },
    );
    throwOnError(error);
  },

  async createFamilyLinkRequest(
    familyId: string,
    memberId: string,
  ) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .select('username')
      .eq('id', userData.user.id)
      .single();
    throwOnError(profileError);
    if (!profile) throw new Error('PROFILE_NOT_FOUND');
    const { error } = await client.from('family_link_requests').insert({
      family_id: familyId,
      member_id: memberId,
      user_id: userData.user.id,
      username: profile.username,
    });
    throwOnError(error);
  },

  async reviewFamilyLinkRequest(id: string, approve: boolean) {
    const { error } = await requireSupabase().rpc(
      'review_family_link_request',
      { request_id: id, approve },
    );
    throwOnError(error);
  },

  async unlinkCurrentAccount(familyId: string) {
    const { error } = await requireSupabase().rpc('unlink_current_account', {
      target_family_id: familyId,
    });
    throwOnError(error);
  },

  async markNotificationRead(id: string) {
    const { error } = await requireSupabase()
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id);
    throwOnError(error);
  },

  async markAllNotificationsRead() {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userData.user.id)
      .is('read_at', null);
    throwOnError(error);
  },

  async addNotification(notification: AppNotification, familyId?: string) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { error } = await client.from('notifications').insert({
      user_id: userData.user.id,
      family_id: familyId ?? null,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      read_at: notification.unread ? null : new Date().toISOString(),
    });
    throwOnError(error);
  },

  async updateNotificationPreferences(
    preferences: NotificationPreferences,
  ) {
    const client = requireSupabase();
    const { data: userData, error: userError } = await client.auth.getUser();
    throwOnError(userError);
    if (!userData.user) throw new Error('AUTH_REQUIRED');
    const { error } = await client.from('notification_preferences').upsert({
      user_id: userData.user.id,
      events: preferences.events,
      articles: preferences.articles,
      member_changes: preferences.memberChanges,
      sound: preferences.sound,
    });
    throwOnError(error);
  },

  async searchFamilies(query: string) {
    const normalized = query.trim();
    if (!normalized) return [];
    const { data, error } = await requireSupabase().rpc('search_families', {
      search_term: normalized,
      result_limit: 10,
    });
    throwOnError(error);
    return (data ?? []).map((row: any) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      origin: row.origin,
      foundedYear: row.founded_year ?? undefined,
      description: row.description,
      role: 'VIEWER' as const,
    }));
  },

  async listFamilyCandidates(familyId: string) {
    const { data, error } = await requireSupabase().rpc(
      'search_family_candidates',
      { target_family_id: familyId },
    );
    throwOnError(error);
    return (data ?? []).map((row: any): Member => ({
      id: row.id,
      familyId,
      fullName: row.full_name,
      initials: row.initials,
      gender: row.gender,
      birthYear: row.birth_year,
      generation: row.generation,
      branch: row.branch,
      status: 'living',
      hometown: '',
      address: '',
      occupation: '',
      biography: '',
      childIds: [],
    }));
  },
};
