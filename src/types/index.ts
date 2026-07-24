export type MainTab = 'home' | 'family' | 'activities' | 'notifications' | 'account';

export type ActivityTab = 'events' | 'articles' | 'albums';

export type Gender = 'male' | 'female';

export type MemberStatus = 'living' | 'deceased';

export interface UserProfile {
  fullName: string;
  nickname: string;
  gender?: Gender;
  birthYear?: number;
  hometown: string;
}

export interface Member {
  id: string;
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
  childIds: string[];
}

export interface MemberEditProposal {
  id: string;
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
}

export interface Article {
  id: string;
  title: string;
  summary: string;
  category: string;
  publishedAt: string;
  visibility: 'PUBLIC' | 'INTERNAL';
  status: 'DRAFT' | 'PUBLISHED' | 'HIDDEN';
}

export interface Album {
  id: string;
  title: string;
  description: string;
  itemCount: number;
  visibility: 'PUBLIC' | 'INTERNAL';
  accent: string;
}

export interface AppNotification {
  id: string;
  type: 'link' | 'event' | 'article' | 'member';
  title: string;
  message: string;
  time: string;
  unread: boolean;
}
