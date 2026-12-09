import { Activity, ActivityIconType, CoinRecord, StudentAssignment, User } from '../types';

export interface StudentLeaderboardEntry {
  rank: number;
  studentAdNo: string;
  studentName: string;
  className: string;
  section: string;
  menteeGroup?: string;
  profileImageUrl: string;
  mentorId: string;
  studentStatus: 'Active' | 'Inactive';
  totalCoins: number;
  thisMonthCoins: number;
  activitiesCompleted: number;
}

export interface MentorStatsEntry {
  rank: number;
  mentorId: string;
  fullName: string;
  profileImageUrl: string;
  department: string;
  className: string;
  menteeGroup: string;
  assignedStudentsCount: number;
  activeStudentsCount: number;
  inactiveStudentsCount: number;
  totalCoinsGiven: number;
  totalTransactions: number;
}

export interface MonthlySeriesPoint {
  monthKey: string; // YYYY-MM
  label: string; // e.g., Jul, Aug, Sep, Oct, Nov, Dec
  coins: number;
  count: number;
}

export function getApprovedRecords(records: CoinRecord[]): CoinRecord[] {
  return records.filter((r) => r.status === 'Approved');
}

export function getCurrentMonthPrefix(): string {
  // Returns YYYY-MM based on the latest transaction date or current date (2026-12)
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getStudentTotalCoins(records: CoinRecord[], studentAdNo: string): number {
  return getApprovedRecords(records)
    .filter((r) => r.studentAdNo === studentAdNo)
    .reduce((sum, r) => sum + r.coinPoints, 0);
}

export function getStudentMonthCoins(
  records: CoinRecord[],
  studentAdNo: string,
  monthPrefix = getCurrentMonthPrefix()
): number {
  return getApprovedRecords(records)
    .filter((r) => r.studentAdNo === studentAdNo && r.transactionDate.startsWith(monthPrefix))
    .reduce((sum, r) => sum + r.coinPoints, 0);
}

export function getStudentActivitiesCount(records: CoinRecord[], studentAdNo: string): number {
  return getApprovedRecords(records).filter((r) => r.studentAdNo === studentAdNo).length;
}

export function buildStudentLeaderboard(
  assignments: StudentAssignment[],
  records: CoinRecord[]
): StudentLeaderboardEntry[] {
  const monthPrefix = getCurrentMonthPrefix();
  const approved = getApprovedRecords(records);

  const raw = assignments.map((s) => {
    const studentRecs = approved.filter((r) => r.studentAdNo === s.studentAdNo);
    const totalCoins = studentRecs.reduce((sum, r) => sum + r.coinPoints, 0);
    const thisMonthCoins = studentRecs
      .filter((r) => r.transactionDate.startsWith(monthPrefix))
      .reduce((sum, r) => sum + r.coinPoints, 0);

    return {
      rank: 0,
      studentAdNo: s.studentAdNo,
      studentName: s.studentName,
      className: s.className,
      section: s.section,
      menteeGroup: s.menteeGroup || `${s.className} Mentee Group`,
      profileImageUrl: s.profileImageUrl,
      mentorId: s.mentorId,
      studentStatus: s.studentStatus,
      totalCoins,
      thisMonthCoins,
      activitiesCompleted: studentRecs.length,
    };
  });

  raw.sort((a, b) => {
    if (b.totalCoins !== a.totalCoins) return b.totalCoins - a.totalCoins;
    if (b.activitiesCompleted !== a.activitiesCompleted) {
      return b.activitiesCompleted - a.activitiesCompleted;
    }
    return a.studentName.localeCompare(b.studentName);
  });

  return raw.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function buildMentorStats(
  users: User[],
  assignments: StudentAssignment[],
  records: CoinRecord[]
): MentorStatsEntry[] {
  const mentors = users.filter((u) => u.role === 'Mentor');
  const approved = getApprovedRecords(records);

  const raw = mentors.map((m) => {
    const mId = m.mentorId || m.userId;
    const assigned = assignments.filter((a) => a.mentorId === mId);
    const mentorRecs = approved.filter((r) => r.mentorId === mId);
    const cls = m.className || assigned[0]?.className || 'General';
    return {
      rank: 0,
      mentorId: mId,
      fullName: m.fullName,
      profileImageUrl: m.profileImageUrl,
      department: m.department || `Class ${cls} Mentor`,
      className: cls,
      menteeGroup: m.menteeGroup || `${cls} Mentee Group`,
      assignedStudentsCount: assigned.length,
      activeStudentsCount: assigned.filter((a) => a.studentStatus === 'Active').length,
      inactiveStudentsCount: assigned.filter((a) => a.studentStatus === 'Inactive').length,
      totalCoinsGiven: mentorRecs.reduce((sum, r) => sum + r.coinPoints, 0),
      totalTransactions: mentorRecs.length,
    };
  });

  raw.sort((a, b) => b.totalCoinsGiven - a.totalCoinsGiven);
  return raw.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}

export function getMonthlySeries(
  records: CoinRecord[],
  filterFn?: (r: CoinRecord) => boolean
): MonthlySeriesPoint[] {
  const months: { monthKey: string; label: string }[] = [
    { monthKey: '2026-07', label: 'Jul' },
    { monthKey: '2026-08', label: 'Aug' },
    { monthKey: '2026-09', label: 'Sep' },
    { monthKey: '2026-10', label: 'Oct' },
    { monthKey: '2026-11', label: 'Nov' },
    { monthKey: '2026-12', label: 'Dec' },
  ];

  const approved = getApprovedRecords(records).filter((r) => (filterFn ? filterFn(r) : true));

  return months.map((m) => {
    const mRecs = approved.filter((r) => r.transactionDate.startsWith(m.monthKey));
    return {
      monthKey: m.monthKey,
      label: m.label,
      coins: mRecs.reduce((sum, r) => sum + r.coinPoints, 0),
      count: mRecs.length,
    };
  });
}

export function getActivityDistribution(
  records: CoinRecord[],
  activities: Activity[]
): { activityName: string; totalCoins: number; count: number; iconType: ActivityIconType }[] {
  const approved = getApprovedRecords(records);
  const map = new Map<string, { activityName: string; totalCoins: number; count: number; iconType: ActivityIconType }>();

  approved.forEach((rec) => {
    const existing = map.get(rec.activityName);
    const matchedAct = activities.find((a) => a.activityId === rec.activityId || a.activityName === rec.activityName);
    const iconType: ActivityIconType = matchedAct?.iconType || 'essay';

    if (existing) {
      existing.totalCoins += rec.coinPoints;
      existing.count += 1;
    } else {
      map.set(rec.activityName, {
        activityName: rec.activityName,
        totalCoins: rec.coinPoints,
        count: 1,
        iconType,
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => b.totalCoins - a.totalCoins);
}

export function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const y = parts[0];
  const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  const d = parseInt(parts[2], 10);
  return `${d} ${monthNames[mIdx]} ${y}`;
}

export function getActivityIconType(activityId: string, activityName: string, activities: Activity[]): ActivityIconType {
  const act = activities.find((a) => a.activityId === activityId || a.activityName === activityName);
  if (act) return act.iconType;
  const lower = activityName.toLowerCase();
  if (lower.includes('story')) return 'story';
  if (lower.includes('particip')) return 'participation';
  if (lower.includes('paint') || lower.includes('picture')) return 'painting';
  if (lower.includes('poem')) return 'poem';
  if (lower.includes('magaz')) return 'magazine';
  if (lower.includes('debate') || lower.includes('speech')) return 'debate';
  if (lower.includes('science')) return 'science';
  return 'essay';
}
