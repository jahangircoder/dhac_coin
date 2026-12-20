export type UserRole = 'Admin' | 'Mentor' | 'Student';

export type AccountStatus = 'Active' | 'Inactive';

export type TransactionStatus = 'Approved' | 'Cancelled';

export const ACTIVITY_CATEGORIES = [
  'Publication',
  'Outer Activities',
  'Inner Campus Contests',
  'Sidra Programs',
  'Class Union Programs',
  'Examination',
  'Ibadat',
  'Special Appreciation',
  'Self Improvements',
  'Arts Fest',
  'Sibaq',
] as const;

export type ActivityCategory = string;

export type ActivityIconType =
  | 'essay'
  | 'story'
  | 'participation'
  | 'painting'
  | 'poem'
  | 'magazine'
  | 'debate'
  | 'science';

export interface User {
  userId: string;
  fullName: string;
  username: string;
  password?: string;
  role: UserRole;
  mentorId?: string; // Assigned mentor ID (for students) or own mentor ID (for mentors)
  studentAdNo?: string; // Admission number (for students)
  accountStatus: AccountStatus;
  profileImageUrl: string; // Avatar preset key for crisp local SVG portrait
  createdDate: string;
  email: string;
  phone: string;
  department?: string;
  className?: string;
  section?: string;
  menteeGroup?: string;
}

export interface CoinRecord {
  transactionId: string;
  transactionDate: string; // YYYY-MM-DD
  transactionTime: string; // HH:mm
  mentorId: string;
  mentorName: string;
  studentAdNo: string;
  studentName: string;
  activityId: string;
  activityName: string;
  coinPoints: number;
  remarks: string;
  status: TransactionStatus;
}

export interface StudentAssignment {
  mentorId: string;
  studentAdNo: string;
  studentName: string;
  className: string;
  section: string;
  menteeGroup?: string;
  profileImageUrl: string;
  assignedDate: string;
  studentStatus: AccountStatus;
}

export interface Activity {
  activityId: string;
  activityName: string;
  category: ActivityCategory;
  coinPoints: number;
  description: string;
  status: AccountStatus;
  lastUpdated: string;
  iconType: ActivityIconType;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'info' | 'error';
}

export interface SystemSettings {
  institutionName: string;
  academicYear: string;
  coinLabel: string;
  allowStudentLeaderboard: boolean;
}
