import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Gift,
  Search,
  Trophy,
} from 'lucide-react';
import { Activity, CoinRecord, StudentAssignment, User } from '../../types';
import {
  buildStudentLeaderboard,
  formatDisplayDate,
  getActivityIconType,
  getApprovedRecords,
  getMonthlySeries,
  getStudentActivitiesCount,
  getStudentMonthCoins,
  getStudentTotalCoins,
} from '../../utils/calculations';
import { MonthlyBarChart } from '../charts/Charts';
import {
  ActivityIconBadge,
  Avatar,
  CampusBuildingSilhouette,
  HeroGoldCoin,
  RankMedal,
} from '../ui/Illustrations';

interface StudentViewsProps {
  activePage: string;
  onNavigate: (page: string) => void;
  currentUser: User;
  users: User[];
  coinRecords: CoinRecord[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
}

export function StudentViews({
  activePage,
  onNavigate,
  currentUser,
  users,
  coinRecords,
  studentAssignments,
  activities,
}: StudentViewsProps) {
  const [historySearch, setHistorySearch] = useState('');
  const [leaderboardSearch, setLeaderboardSearch] = useState('');

  const studentAdNo = currentUser.studentAdNo || currentUser.username;

  const studentRecords = useMemo(
    () =>
      getApprovedRecords(coinRecords)
        .filter((r) => r.studentAdNo === studentAdNo)
        .sort((a, b) =>
          `${b.transactionDate} ${b.transactionTime}`.localeCompare(
            `${a.transactionDate} ${a.transactionTime}`
          )
        ),
    [coinRecords, studentAdNo]
  );

  const totalCoins = useMemo(
    () => getStudentTotalCoins(coinRecords, studentAdNo),
    [coinRecords, studentAdNo]
  );

  const thisMonthCoins = useMemo(
    () => getStudentMonthCoins(coinRecords, studentAdNo),
    [coinRecords, studentAdNo]
  );

  const activitiesCompleted = useMemo(
    () => getStudentActivitiesCount(coinRecords, studentAdNo),
    [coinRecords, studentAdNo]
  );

  const leaderboard = useMemo(
    () => buildStudentLeaderboard(studentAssignments, coinRecords),
    [studentAssignments, coinRecords]
  );

  const myLeaderboardEntry = useMemo(
    () => leaderboard.find((e) => e.studentAdNo === studentAdNo),
    [leaderboard, studentAdNo]
  );

  const myRank = myLeaderboardEntry?.rank ?? 1;

  const monthlySeries = useMemo(
    () => getMonthlySeries(coinRecords, (r) => r.studentAdNo === studentAdNo),
    [coinRecords, studentAdNo]
  );

  const firstName = useMemo(() => {
    const parts = currentUser.fullName.split(' ');
    return parts.length > 2 ? parts[1] : parts[0];
  }, [currentUser.fullName]);

  if (activePage === 'my-history') {
    const filtered = studentRecords.filter((r) => {
      const q = historySearch.trim().toLowerCase();
      if (!q) return true;
      return (
        r.activityName.toLowerCase().includes(q) ||
        r.mentorName.toLowerCase().includes(q) ||
        r.remarks.toLowerCase().includes(q) ||
        r.transactionId.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              My Coin History
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Personal record of every Sanabil Coin awarded to {currentUser.fullName} ({studentAdNo}).
            </p>
          </div>
          <div className="card-surface px-4 py-2.5 flex items-center gap-3 self-start">
            <span className="text-xs font-semibold text-[#64748B]">Total Earned</span>
            <span className="text-lg font-extrabold text-[#172554] tabular-nums">
              {totalCoins.toLocaleString()} Coins
            </span>
          </div>
        </div>

        <div className="card-surface p-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search by activity, mentor, or remarks..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">Activity</th>
                <th className="py-3.5 px-4">Awarded By</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Remarks</th>
                <th className="py-3.5 px-5 text-right">Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rec) => (
                <tr key={rec.transactionId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <ActivityIconBadge
                        iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                        size="sm"
                      />
                      <div>
                        <div className="font-semibold text-[#172554]">{rec.activityName}</div>
                        <div className="text-xs text-[#64748B] font-mono">{rec.transactionId}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#1E293B] font-medium">
                    <div className="flex items-center gap-2">
                      <Avatar
                        preset={
                          users.find((u) => (u.mentorId || u.userId) === rec.mentorId)
                            ?.profileImageUrl || 'avatar-tareq'
                        }
                        name={rec.mentorName}
                        size="xs"
                      />
                      <span>{rec.mentorName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-[#64748B] whitespace-nowrap">
                    {formatDisplayDate(rec.transactionDate)} · {rec.transactionTime}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#64748B] max-w-xs">
                    {rec.remarks || '—'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span className="font-extrabold text-[#16A34A] tabular-nums">
                      +{rec.coinPoints}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-[#64748B]">
                    No coin history records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filtered.map((rec) => (
            <div key={rec.transactionId} className="card-surface p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ActivityIconBadge
                    iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#172554] truncate">
                      {rec.activityName}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      By {rec.mentorName} · {formatDisplayDate(rec.transactionDate)}
                    </div>
                  </div>
                </div>
                <span className="font-extrabold text-[#16A34A] text-base tabular-nums shrink-0">
                  +{rec.coinPoints}
                </span>
              </div>
              {rec.remarks && <p className="text-xs text-[#64748B]">{rec.remarks}</p>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activePage === 'leaderboard') {
    const filteredBoard = leaderboard.filter((entry) => {
      const q = leaderboardSearch.trim().toLowerCase();
      if (!q) return true;
      const bareRoll = entry.studentAdNo.replace(/^AD/i, '').toLowerCase();
      return (
        entry.studentName.toLowerCase().includes(q) ||
        entry.studentAdNo.toLowerCase().includes(q) ||
        bareRoll.includes(q) ||
        entry.className.toLowerCase().includes(q) ||
        (entry.menteeGroup || '').toLowerCase().includes(q)
      );
    });

    const top3 = leaderboard.slice(0, 3);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              Student Leaderboard
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Live rankings calculated automatically from verified Sanabil Coin awards.
            </p>
          </div>
          <div className="card-surface px-4 py-2.5 flex items-center gap-2.5 self-start">
            <Trophy className="w-4 h-4 text-[#EAB308]" />
            <span className="text-xs font-semibold text-[#64748B]">Your Current Rank:</span>
            <span className="text-base font-extrabold text-[#172554] tabular-nums">#{myRank}</span>
          </div>
        </div>

        {/* Top 3 Podium Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((student) => {
            const isMe = student.studentAdNo === studentAdNo;
            return (
              <div
                key={student.studentAdNo}
                className={`card-surface p-5 flex items-center gap-4 ${
                  isMe ? 'ring-2 ring-[#2563EB]' : ''
                }`}
              >
                <RankMedal rank={student.rank} />
                <Avatar preset={student.profileImageUrl} name={student.studentName} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#172554] truncate">
                    {student.studentName} {isMe ? '(You)' : ''}
                  </div>
                  <div className="text-xs text-[#64748B]">
                    Class {student.className} · {student.menteeGroup}
                  </div>
                  <div className="text-sm font-extrabold text-[#2563EB] mt-1 tabular-nums">
                    {student.totalCoins.toLocaleString()} Coins
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Full Leaderboard Table */}
        <div className="card-surface overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#172554]">All Ranked Students</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={leaderboardSearch}
                onChange={(e) => setLeaderboardSearch(e.target.value)}
                placeholder="Find student..."
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredBoard.map((entry) => {
              const isMe = entry.studentAdNo === studentAdNo;
              return (
                <div
                  key={entry.studentAdNo}
                  className={`px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isMe ? 'bg-[#EFF6FF]/80' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <RankMedal rank={entry.rank} />
                    <Avatar preset={entry.profileImageUrl} name={entry.studentName} size="sm" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#172554] truncate">
                        {entry.studentName}{' '}
                        {isMe && (
                          <span className="text-xs font-bold text-[#2563EB] ml-1">(You)</span>
                        )}
                      </div>
                      <div className="text-xs text-[#64748B]">
                        {entry.studentAdNo} · Class {entry.className} · {entry.activitiesCompleted}{' '}
                        activities
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-[#172554] tabular-nums">
                      {entry.totalCoins.toLocaleString()} Coins
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Default: STUDENT DASHBOARD (Faithful to Image 1 Desktop & Mobile!)
  const recentFour = studentRecords.slice(0, 4);
  const topThree = leaderboard.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Greeting Banner with Seamless Campus Illustration Backdrop */}
      <div className="relative overflow-hidden bg-[#F8FAFC] pt-1 pb-3 animate-fade-up">
        <div className="relative z-10 max-w-lg">
          <h1 className="text-2xl sm:text-[30px] font-extrabold text-[#172554] tracking-tight leading-tight">
            Assalamu Alaikum, {firstName}!
          </h1>
          <p className="text-sm sm:text-base text-[#334155] mt-1">
            {currentUser.className
              ? `${currentUser.menteeGroup || `${currentUser.className} Mentee Group`} · Here's your learning progress.`
              : "Here's your learning progress."}
          </p>
          <div className="w-14 h-1 rounded-full bg-[#2563EB] mt-3" />
        </div>
        <CampusBuildingSilhouette
          variant="header"
          className="absolute right-0 bottom-0 h-[88%] sm:h-[112%] w-48 sm:w-[440px] opacity-40 sm:opacity-100 pointer-events-none"
        />
      </div>

      {/* Hero Golden Coin Banner Card (matching Image 1) */}
      <div className="gold-banner-gradient rounded-2xl px-5 sm:px-8 py-5 sm:py-6 border border-[#F59E0B]/30 shadow-sm flex flex-col md:flex-row items-center justify-between gap-5 animate-fade-up-1 card-hover">
        <div className="flex items-center gap-5 sm:gap-7">
          <HeroGoldCoin className="w-20 h-20 sm:w-24 sm:h-24 animate-float-slow" />
          <div className="hidden sm:block w-px h-16 bg-[#D97706]/25" />
          <div>
            <div className="text-4xl sm:text-5xl font-extrabold text-[#172554] tracking-tight tabular-nums leading-none">
              {totalCoins.toLocaleString()}
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#172554]/85 tracking-wide mt-1.5 uppercase">
              Total Coins Earned
            </div>
          </div>
        </div>

        <div className="text-center md:text-right">
          <div className="text-lg sm:text-2xl font-extrabold italic text-[#172554] leading-snug">
            Keep learning,
            <br className="hidden md:block" /> keep earning!
          </div>
          <svg
            viewBox="0 0 180 14"
            fill="none"
            className="w-36 h-3.5 mx-auto md:ml-auto md:mr-0 mt-1"
            aria-hidden="true"
          >
            <path
              d="M4 11C48 3 125 2 176 7"
              stroke="#EAB308"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* 3 Stat Cards Row: This Month | Activities | Current Rank */}
      <div className="grid grid-cols-3 gap-3 sm:gap-5 animate-fade-up-2">
        <div className="card-surface card-hover p-3.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2.5 sm:gap-4 text-center sm:text-left">
          <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#64748B]">This Month</div>
            <div className="text-xl sm:text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {thisMonthCoins.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="card-surface card-hover p-3.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2.5 sm:gap-4 text-center sm:text-left">
          <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#64748B]">Activities</div>
            <div className="text-xl sm:text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {activitiesCompleted}
            </div>
          </div>
        </div>

        <div className="card-surface card-hover p-3.5 sm:p-5 flex flex-col sm:flex-row items-center sm:items-center gap-2.5 sm:gap-4 text-center sm:text-left">
          <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="text-[11px] sm:text-xs font-semibold text-[#64748B]">Current Rank</div>
            <div className="text-xl sm:text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              #{myRank}
            </div>
          </div>
        </div>
      </div>

      {/* Middle 2-Column Section: Recent Coin Activity | Your Progress Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Recent Coin Activity */}
        <div className="lg:col-span-6 card-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-[#2563EB]" />
              <h2 className="text-base font-bold text-[#172554]">Recent Coin Activity</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('my-history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {recentFour.map((rec) => (
              <div
                key={rec.transactionId}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <ActivityIconBadge
                    iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#172554] truncate">
                      {rec.activityName}
                    </div>
                    <div className="text-xs text-[#64748B] sm:hidden">
                      {formatDisplayDate(rec.transactionDate)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 sm:gap-6 shrink-0">
                  <span className="text-base font-extrabold text-[#16A34A] tabular-nums">
                    +{rec.coinPoints}
                  </span>
                  <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#64748B] min-w-[96px] justify-end">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{formatDisplayDate(rec.transactionDate)}</span>
                  </div>
                </div>
              </div>
            ))}
            {recentFour.length === 0 && (
              <div className="py-8 text-center text-sm text-[#64748B]">
                No coin activities recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Your Progress Chart.js Bar Chart */}
        <div className="lg:col-span-6 card-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-1 h-5 rounded-full bg-[#2563EB]" />
              <h2 className="text-base font-bold text-[#172554]">Your Progress</h2>
            </div>
            <span className="text-xs text-[#64748B] font-medium">Monthly Coins</span>
          </div>
          <div className="flex-1 flex items-center">
            <MonthlyBarChart data={monthlySeries} height={210} />
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Leaderboard Preview Card */}
      <div className="card-surface p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#EAB308]" />
            <h2 className="text-base font-bold text-[#172554]">Leaderboard</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            View Full Leaderboard
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry) => (
            <div
              key={entry.studentAdNo}
              className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50/80 border border-slate-100"
            >
              <RankMedal rank={entry.rank} />
              <Avatar preset={entry.profileImageUrl} name={entry.studentName} size="md" />
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#172554] truncate">
                  {entry.studentName}
                </div>
                <div className="text-xs font-semibold text-[#64748B] tabular-nums">
                  {entry.totalCoins.toLocaleString()} Coins
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
