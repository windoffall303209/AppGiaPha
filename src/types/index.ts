export type MainTab = 'home' | 'family' | 'activities' | 'notifications' | 'account';

export type ActivityTab = 'events' | 'articles' | 'albums';

export type Gender = 'male' | 'female';

export type MemberStatus = 'living' | 'deceased';

export type FamilyRole = 'OWNER' | 'EDITOR' | 'VIEWER';

export interface UserProfile {
  id?: string;
  username?: string;
  fullName: string;
  nickname: string;
  gender?: Gender;
  birthYear?: number;
  hometown: string;
  avatarUrl?: string;
  activeFamilyId?: string;
  linkedMemberId?: string;
  role: FamilyRole;
}

export interface Family {
  id: string;
  code: string;
  name: string;
  origin: string;
  foundedYear?: number;
  description: string;
  role: FamilyRole;
  dashboardTitle?: string;
  dashboardMessage?: string;
  marqueeMessage?: string;
  dashboardImageUrl?: string;
}

export interface Member {
  id: string;
  familyId?: string;
  fullName: string;
  initials: string;
  gender: Gender;
  birthYear: number;
  deathYear?: number;
  generation: number;
  branch: string;
  relation?: string;
  status: MemberStatus;
  hometown: string;
  address: string;
  occupation: string;
  biography: string;
  fatherId?: string;
  motherId?: string;
  spouseId?: string;
  avatarUrl?: string;
  childIds: string[];
}

export type RelationshipType =
  | 'PARENT'
  | 'SPOUSE'
  | 'ADOPTIVE_PARENT'
  | 'GUARDIAN';

export interface FamilyRelationship {
  id: string;
  familyId: string;
  fromMemberId: string;
  toMemberId: string;
  type: RelationshipType;
}

export interface MemberEditProposal {
  id: string;
  familyId?: string;
  memberId: string;
  memberName: string;
  requestedBy: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
  changes: Partial<
    Pick<
      Member,
      | 'fullName'
      | 'birthYear'
      | 'deathYear'
      | 'hometown'
      | 'address'
      | 'occupation'
      | 'biography'
      | 'status'
    >
  >;
}

export interface FamilyLinkRequest {
  id: string;
  familyId?: string;
  userId?: string;
  username: string;
  memberId: string;
  memberName: string;
  familyName: string;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface FamilyEvent {
  id: string;
  title: string;
  day: string;
  month: string;
  dateLabel: string;
  time: string;
  location: string;
  description: string;
  visibility: 'PUBLIC' | 'INTERNAL';
  cancelled?: boolean;
  startsAt?: string;
  endsAt?: string;
  status?: 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  eventType?: EventType;
  inputCalendar?: 'SOLAR' | 'LUNAR';
  recurrence?: EventRecurrence;
  reminders?: EventReminder[];
  sendNotification?: boolean;
  cancelReason?: string;
}

export type EventType =
  | 'DEATH_ANNIVERSARY'
  | 'FAMILY_MEETING'
  | 'WEDDING'
  | 'LONGEVITY_CELEBRATION'
  | 'ANNIVERSARY'
  | 'SCHOLARSHIP'
  | 'OTHER';

export interface EventRecurrence {
  frequency: 'NONE' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
  interval: number;
  endDate?: string;
}

export interface EventReminder {
  id: string;
  minutesBefore: number;
  label: string;
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  visibility: 'PUBLIC' | 'INTERNAL';
  status: 'DRAFT' | 'PUBLISHED' | 'HIDDEN';
  content?: string;
  createdAt?: string;
  updatedAt?: string;
  coverUrl?: string;
  contentBlocks?: Array<{ type: 'paragraph' | 'heading' | 'image'; value: string }>;
}

export interface Album {
  id: string;
  title: string;
  description: string;
  itemCount: number;
  visibility: 'PUBLIC' | 'INTERNAL';
  accent: string;
  coverUrl?: string;
  createdAt?: string;
  media?: MediaAsset[];
}

export interface AppNotification {
  id: string;
  type: 'link' | 'event' | 'article' | 'member';
  title: string;
  message: string;
  time: string;
  unread: boolean;
}

export interface MediaAsset {
  id: string;
  familyId?: string;
  albumId?: string;
  ownerId: string;
  memberId?: string;
  bucket: 'avatars' | 'family-media';
  path: string;
  kind: 'image' | 'video';
  mimeType: string;
  sizeBytes?: number;
  publicUrl: string;
  createdAt: string;
  caption?: string;
}
