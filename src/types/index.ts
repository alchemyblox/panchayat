export type LanguageCode = 'en' | 'kn' | 'hi';

export type IssueStatus = 'open' | 'overdue' | 'under_review' | 'closed';

export interface Panchayat {
  id: string;
  name: string;
  district: string;
  taluk: string;
  centerLat: number;
  centerLng: number;
  radiusMeters: number;
  isSample: boolean;
  isExactCoord?: boolean;
}

export interface Issue {
  id: string;
  panchayatId: string;
  reporterUid: string;
  photoUrl: string;
  audioUrl: string | null;
  description: string;
  language: LanguageCode;
  lat: number;
  lng: number;
  createdAt: number; // epoch ms
  dueAt: number; // epoch ms
  updatedAt: number; // epoch ms
  status: IssueStatus;
  supportCount: number;
  hidden: boolean;
  closingNote: string | null;
  closingPhotoUrl: string | null;
  closedBy: string | null;
  closedAt: number | null;
  // Volunteer Solution fields
  solutionNote?: string | null;
  solutionPhotoUrl?: string | null;
  solutionVolunteerUid?: string | null;
  solutionVolunteerName?: string | null;
  solutionSubmittedAt?: number | null;
  solutionReviewStatus?: 'pending' | 'approved' | 'rejected' | null;
  solutionReviewFeedback?: string | null;
}

export interface VolunteerScheme {
  id: string;
  code: string;
  title: {
    en: string;
    kn: string;
    hi: string;
  };
  department: {
    en: string;
    kn: string;
    hi: string;
  };
  description: {
    en: string;
    kn: string;
    hi: string;
  };
  objectives: {
    en: string[];
    kn: string[];
    hi: string[];
  };
  category: 'environment' | 'sanitation' | 'water_conservation' | 'rural_infrastructure' | 'youth_cadre' | 'disaster_relief';
  badge: string;
  portalUrl?: string;
}

export interface VolunteerRegistration {
  id: string;
  schemeId: string;
  schemeTitle: string;
  panchayatId: string;
  volunteerUid: string;
  volunteerName: string;
  contactNumber: string;
  notes?: string;
  registeredAt: number;
  status: 'registered' | 'verified' | 'active';
}

export interface OfficialAccount {
  uid: string;
  email: string;
  name: string;
  panchayatId: string;
  role: 'official' | 'admin';
}

export interface DeviceRecord {
  uid: string;
  panchayatId: string;
  blocked: boolean;
  blockedAt: number | null;
  blockedBy: string | null;
  lastReportAt: number | null;
}

export interface OfficialNotification {
  id: string;
  panchayatId: string;
  issueId: string;
  type: 'due_soon' | 'overdue';
  message: string;
  read: boolean;
  createdAt: number;
}

export interface SpamLimitStatus {
  allowed: boolean;
  reason?: 'blocked' | 'daily_limit' | 'cooldown' | 'open_limit';
  waitMinutes?: number;
  nextAllowedTimeLabel?: string;
}
