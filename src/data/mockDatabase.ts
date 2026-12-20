import { Activity, StudentAssignment, SystemSettings, User } from '../types';
import {
  ALL_STUDENTS_ROSTER,
  CLASS_MENTOR_CONFIGS,
  ClassCode,
} from './studentsRoster';

export const INITIAL_SYSTEM_SETTINGS: SystemSettings = {
  institutionName: 'Darul Huda Islamic University',
  academicYear: '2026–2027',
  coinLabel: 'Sanabil Coins',
  allowStudentLeaderboard: true,
};

const STUDENT_AVATAR_POOL = [
  'avatar-omar',
  'avatar-rafsan',
  'avatar-mizhab',
  'avatar-aminul',
  'avatar-abdullah',
  'avatar-samiul',
  'avatar-tajim',
  'avatar-nafis',
  'avatar-zayed',
  'avatar-farhan',
  'avatar-tanvir',
  'avatar-ashraf',
  'avatar-ibrahim',
  'avatar-mahfuz',
  'avatar-saiful',
  'avatar-yusuf',
];

function formatTitleCaseName(raw: string): string {
  const keepUpper = new Set(['MD', 'MD.', 'SK', 'SK.', 'SM', 'YM', 'JB', 'BM']);
  return raw
    .trim()
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (keepUpper.has(upper)) {
        if (upper === 'MD') return 'Md.';
        if (upper === 'MD.') return 'Md.';
        if (upper === 'SK') return 'Sk.';
        if (upper === 'SK.') return 'Sk.';
        return upper;
      }
      return word
        .split('-')
        .map((part) =>
          part.length > 0 ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part
        )
        .join('-');
    })
    .join(' ');
}

const MENTOR_BY_CLASS = new Map(
  CLASS_MENTOR_CONFIGS.map((cfg) => [cfg.classCode, cfg])
);

function parseSectionFromClass(classCode: ClassCode): string {
  if (classCode.endsWith('A')) return 'A';
  if (classCode.endsWith('B')) return 'B';
  return 'Main';
}

// Default Coin Award Activities
export const INITIAL_ACTIVITIES: Activity[] = [
  {
    activityId: 'ACT-01',
    activityName: 'Essay Publication',
    category: 'Academic',
    coinPoints: 10,
    description:
      'Publishing an original academic or reflective essay in the school journal or wall magazine.',
    status: 'Active',
    lastUpdated: '2026-11-15',
    iconType: 'essay',
  },
  {
    activityId: 'ACT-02',
    activityName: 'Story Publication',
    category: 'Literary',
    coinPoints: 7,
    description:
      'Writing and publishing a short story demonstrating creativity and strong narrative structure.',
    status: 'Active',
    lastUpdated: '2026-11-12',
    iconType: 'story',
  },
  {
    activityId: 'ACT-03',
    activityName: 'Poem Publication',
    category: 'Literary',
    coinPoints: 5,
    description: 'Composing original poetry featured in the monthly campus anthology.',
    status: 'Active',
    lastUpdated: '2026-11-10',
    iconType: 'poem',
  },
  {
    activityId: 'ACT-04',
    activityName: 'Picture/Painting',
    category: 'Creative',
    coinPoints: 5,
    description:
      'Submitting an original artwork, calligraphy, or illustration for campus exhibition.',
    status: 'Active',
    lastUpdated: '2026-11-08',
    iconType: 'painting',
  },
  {
    activityId: 'ACT-05',
    activityName: 'Class Magazine',
    category: 'Academic',
    coinPoints: 3,
    description:
      'Contributing editorial pieces, layouts, or research notes to the class magazine.',
    status: 'Active',
    lastUpdated: '2026-11-05',
    iconType: 'magazine',
  },
  {
    activityId: 'ACT-06',
    activityName: 'Class Participation',
    category: 'Co-Curricular',
    coinPoints: 10,
    description:
      'Outstanding engagement, peer support, and constructive discussion during mentoring sessions.',
    status: 'Active',
    lastUpdated: '2026-11-18',
    iconType: 'participation',
  },
  {
    activityId: 'ACT-07',
    activityName: 'Debate & Speech',
    category: 'Co-Curricular',
    coinPoints: 12,
    description:
      'Representing the class in inter-house debates, public speaking, or recitation events.',
    status: 'Active',
    lastUpdated: '2026-11-20',
    iconType: 'debate',
  },
  {
    activityId: 'ACT-08',
    activityName: 'Science Fair Model',
    category: 'Academic',
    coinPoints: 15,
    description:
      'Presenting an innovative working model or experiment during the seasonal science showcase.',
    status: 'Inactive',
    lastUpdated: '2026-10-28',
    iconType: 'science',
  },
];

// C. Student Assignments (All 301 students assigned strictly to their Class Mentor's Mentee Group)
export const INITIAL_STUDENT_ASSIGNMENTS: StudentAssignment[] = ALL_STUDENTS_ROSTER.map(
  (row, index) => {
    const mentorCfg = MENTOR_BY_CLASS.get(row.classCode)!;
    const adNo = `AD${row.rollNo}`;
    const formattedName = formatTitleCaseName(row.name);
    const avatarPreset =
      row.rollNo === '826'
        ? 'avatar-omar'
        : STUDENT_AVATAR_POOL[index % STUDENT_AVATAR_POOL.length];

    return {
      mentorId: mentorCfg.mentorId,
      studentAdNo: adNo,
      studentName: formattedName,
      className: row.classCode,
      section: parseSectionFromClass(row.classCode),
      menteeGroup: mentorCfg.menteeGroupName,
      profileImageUrl: avatarPreset,
      assignedDate: '2026-01-12',
      studentStatus: 'Active',
    };
  }
);

// A. Authentication (Super Admin + 12 Class Mentors + All 301 Student Mentees)
const ADMIN_USER: User = {
  userId: 'ADM-001',
  fullName: 'Super Admin',
  username: 'admin',
  password: 'password123',
  role: 'Admin',
  accountStatus: 'Active',
  profileImageUrl: 'avatar-admin',
  createdDate: '2025-01-10',
  email: 'admin@dhiu.edu',
  phone: '+91 98470-00101',
  department: 'System Administration',
};

const MENTOR_USERS: User[] = CLASS_MENTOR_CONFIGS.map((cfg) => ({
  userId: cfg.mentorId,
  fullName: cfg.mentorName,
  username: cfg.username,
  password: 'password123',
  role: 'Mentor',
  mentorId: cfg.mentorId,
  accountStatus: 'Active',
  profileImageUrl: cfg.avatarPreset,
  createdDate: '2025-02-14',
  email: cfg.email,
  phone: cfg.phone,
  department: `Class ${cfg.classCode} Mentor`,
  className: cfg.classCode,
  menteeGroup: cfg.menteeGroupName,
}));

const STUDENT_USERS: User[] = INITIAL_STUDENT_ASSIGNMENTS.map((s) => ({
  userId: `STU-${s.studentAdNo.replace('AD', '')}`,
  fullName: s.studentName,
  username: s.studentAdNo,
  password: 'password123',
  role: 'Student',
  mentorId: s.mentorId,
  studentAdNo: s.studentAdNo,
  accountStatus: s.studentStatus,
  profileImageUrl: s.profileImageUrl,
  createdDate: '2025-04-01',
  email: `${s.studentAdNo.toLowerCase()}@student.dhiu.edu`,
  phone: '+91 98471-00000',
  className: s.className,
  section: s.section,
  menteeGroup: s.menteeGroup,
}));

export const INITIAL_USERS: User[] = [ADMIN_USER, ...MENTOR_USERS, ...STUDENT_USERS];
