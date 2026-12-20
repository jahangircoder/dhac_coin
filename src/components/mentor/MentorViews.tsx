import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Gift,
  Search,
  Star,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Activity, CoinRecord, StudentAssignment, User } from '../../types';
import {
  buildMentorStats,
  formatDisplayDate,
  getActivityIconType,
  getApprovedRecords,
  getStudentTotalCoins,
} from '../../utils/calculations';
import { StudentsDonutChart } from '../charts/Charts';
import {
  ActivityIconBadge,
  Avatar,
  CoinStackIcon,
  GoldStarCoinSvg,
  TrophyWreathIllustration,
} from '../ui/Illustrations';

interface MentorViewsProps {
  activePage: string;
  onNavigate: (page: string) => void;
  currentUser: User;
  users: User[];
  coinRecords: CoinRecord[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
  onAwardCoins: (payload: {
    studentAdNo: string;
    activityId: string;
    remarks: string;
  }) => Promise<boolean> | boolean;
  onAwardCoinsToAll: (payload: {
    activityId: string;
    remarks: string;
  }) => Promise<boolean> | boolean;
  preselectedStudentAdNo: string | null;
  onClearPreselectedStudent: () => void;
  onQuickGiveCoinsToStudent: (studentAdNo: string) => void;
}

export function GiveCoinsFormCard({
  assignedStudents,
  activities,
  coinRecords,
  onAwardCoins,
  onAwardCoinsToAll,
  preselectedStudentAdNo,
  onClearPreselectedStudent,
  compact = false,
}: {
  assignedStudents: StudentAssignment[];
  activities: Activity[];
  coinRecords: CoinRecord[];
  onAwardCoins: (payload: {
    studentAdNo: string;
    activityId: string;
    remarks: string;
  }) => Promise<boolean> | boolean;
  onAwardCoinsToAll: (payload: {
    activityId: string;
    remarks: string;
  }) => Promise<boolean> | boolean;
  preselectedStudentAdNo?: string | null;
  onClearPreselectedStudent?: () => void;
  compact?: boolean;
}) {
  const activeActivities = useMemo(
    () => activities.filter((a) => a.status === 'Active'),
    [activities]
  );

  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    activeActivities.forEach((a) => {
      if (a.category && !seen.has(a.category)) {
        seen.add(a.category);
        list.push(a.category);
      }
    });
    return list;
  }, [activeActivities]);

  const [awardMode, setAwardMode] = useState<'single' | 'all'>('single');
  const [studentQuery, setStudentQuery] = useState('');
  const [selectedStudentAdNo, setSelectedStudentAdNo] = useState<string>(
    preselectedStudentAdNo || ''
  );
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    availableCategories[0] || ''
  );
  const [selectedActivityId, setSelectedActivityId] = useState<string>(
    activeActivities[0]?.activityId || ''
  );
  const [remarks, setRemarks] = useState('');
  const [formError, setFormError] = useState('');

  React.useEffect(() => {
    if (preselectedStudentAdNo) {
      setAwardMode('single');
      setSelectedStudentAdNo(preselectedStudentAdNo);
      const found = assignedStudents.find((s) => s.studentAdNo === preselectedStudentAdNo);
      if (found) {
        setStudentQuery(`${found.studentAdNo} – ${found.studentName}`);
      }
      onClearPreselectedStudent?.();
    }
  }, [preselectedStudentAdNo, assignedStudents, onClearPreselectedStudent]);

  // Keep selectedCategory synced if categories change
  React.useEffect(() => {
    if (
      availableCategories.length > 0 &&
      !availableCategories.includes(selectedCategory)
    ) {
      setSelectedCategory(availableCategories[0]);
    } else if (availableCategories.length === 0 && selectedCategory !== '') {
      setSelectedCategory('');
    }
  }, [availableCategories, selectedCategory]);

  const filteredActivities = useMemo(
    () =>
      selectedCategory
        ? activeActivities.filter((a) => a.category === selectedCategory)
        : activeActivities,
    [activeActivities, selectedCategory]
  );

  // Keep selectedActivityId synced with selected category & active activities
  React.useEffect(() => {
    if (
      filteredActivities.length > 0 &&
      !filteredActivities.some((a) => a.activityId === selectedActivityId)
    ) {
      setSelectedActivityId(filteredActivities[0].activityId);
    } else if (filteredActivities.length === 0 && selectedActivityId !== '') {
      setSelectedActivityId('');
    }
  }, [filteredActivities, selectedActivityId]);

  const selectedActivity = useMemo(
    () =>
      filteredActivities.find((a) => a.activityId === selectedActivityId) ||
      filteredActivities[0],
    [filteredActivities, selectedActivityId]
  );

  const selectedStudent = useMemo(
    () => assignedStudents.find((s) => s.studentAdNo === selectedStudentAdNo) || null,
    [assignedStudents, selectedStudentAdNo]
  );

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return assignedStudents;
    return assignedStudents.filter((s) => {
      const bareRoll = s.studentAdNo.replace(/^AD/i, '').toLowerCase();
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.studentAdNo.toLowerCase().includes(q) ||
        bareRoll.includes(q) ||
        `${s.studentAdNo} – ${s.studentName}`.toLowerCase().includes(q)
      );
    });
  }, [assignedStudents, studentQuery]);

  const handleSelectStudent = (student: StudentAssignment) => {
    setSelectedStudentAdNo(student.studentAdNo);
    setStudentQuery(`${student.studentAdNo} – ${student.studentName}`);
    setShowDropdown(false);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) {
      setFormError('No active coin activity is currently available.');
      return;
    }
    if (awardMode === 'all') {
      if (assignedStudents.length === 0) {
        setFormError('No students are assigned to you.');
        return;
      }
      const ok = await onAwardCoinsToAll({
        activityId: selectedActivity.activityId,
        remarks: remarks.trim(),
      });
      if (ok) {
        setRemarks('');
        setFormError('');
      }
      return;
    }

    if (!selectedStudentAdNo) {
      setFormError('Please select a student assigned to you.');
      return;
    }
    const ok = await onAwardCoins({
      studentAdNo: selectedStudentAdNo,
      activityId: selectedActivity.activityId,
      remarks: remarks.trim(),
    });
    if (ok) {
      setRemarks('');
      setFormError('');
    }
  };

  return (
    <div className="card-surface p-5 flex flex-col h-full">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#2563EB] shrink-0">
          <Gift className="w-4 h-4" />
        </span>
        <h2 className="text-base font-bold text-[#172554]">Give Coins to Student</h2>
      </div>

      {/* Recipient Mode Toggle: Single Student vs All Students */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-3.5">
        <button
          type="button"
          onClick={() => {
            setAwardMode('single');
            setFormError('');
          }}
          className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer ${
            awardMode === 'single'
              ? 'bg-white text-[#172554] shadow-xs'
              : 'text-[#64748B] hover:text-[#172554]'
          }`}
        >
          Single Student
        </button>
        <button
          type="button"
          onClick={() => {
            setAwardMode('all');
            setShowDropdown(false);
            setFormError('');
          }}
          className={`py-1.5 px-2 text-xs font-bold rounded-md transition cursor-pointer flex items-center justify-center gap-1.5 ${
            awardMode === 'all'
              ? 'bg-[#2563EB] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#172554]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          All Students ({assignedStudents.length})
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 flex-1 flex flex-col">
        {awardMode === 'all' ? (
          <div className="rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-3.5 py-3 text-xs text-[#1E3A8A]">
            <div className="font-bold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span>Bulk Award Mode Active</span>
            </div>
            <p className="mt-1 text-[#334155]">
              All <span className="font-bold text-[#172554]">{assignedStudents.length}</span> assigned
              students will receive{' '}
              <span className="font-bold text-[#2563EB]">
                +{selectedActivity?.coinPoints ?? 0} Coins
              </span>{' '}
              each at once.
            </p>
          </div>
        ) : (
          <>
            {/* Field 1: Search Student by Name or AD No */}
        <div className="relative">
          <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            Search Student
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={studentQuery}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 160)}
              onChange={(e) => {
                setStudentQuery(e.target.value);
                setShowDropdown(true);
                if (!e.target.value.trim()) {
                  setSelectedStudentAdNo('');
                }
              }}
              placeholder="Search Mentee by Name or Roll/AD No..."
              className="w-full pl-9 pr-8 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
            />
            {studentQuery && (
              <button
                type="button"
                onClick={() => {
                  setStudentQuery('');
                  setSelectedStudentAdNo('');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {showDropdown && (
            <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto">
              {filteredStudents.length === 0 ? (
                <div className="px-3.5 py-3 text-xs text-[#64748B]">
                  No assigned student matches "{studentQuery}"
                </div>
              ) : (
                filteredStudents.map((s) => {
                  const total = getStudentTotalCoins(coinRecords, s.studentAdNo);
                  const isSelected = s.studentAdNo === selectedStudentAdNo;
                  return (
                    <button
                      type="button"
                      key={s.studentAdNo}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectStudent(s);
                      }}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#EFF6FF] transition-colors ${
                        isSelected ? 'bg-[#EFF6FF]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar preset={s.profileImageUrl} name={s.studentName} size="xs" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#172554] truncate">
                            {s.studentName}
                          </div>
                          <div className="text-xs text-[#64748B] font-mono">
                            {s.studentAdNo} · Class {s.className}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#16A34A] tabular-nums shrink-0">
                        {total} coins
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Field 2: Select Student Dropdown (strictly mentor's assigned students) */}
        <div>
          <label htmlFor="mentor-student-select" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            Select Student
          </label>
          <select
            id="mentor-student-select"
            value={selectedStudentAdNo}
            onChange={(e) => {
              const ad = e.target.value;
              setSelectedStudentAdNo(ad);
              const s = assignedStudents.find((item) => item.studentAdNo === ad);
              setStudentQuery(s ? `${s.studentAdNo} – ${s.studentName}` : '');
              setFormError('');
            }}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
          >
            <option value="">Choose mentee from your class...</option>
            {assignedStudents.map((s) => (
              <option key={s.studentAdNo} value={s.studentAdNo}>
                {s.studentAdNo} – {s.studentName} (Class {s.className})
              </option>
            ))}
          </select>
        </div>
          </>
        )}

        {/* Field 3: Select Category */}
        <div>
          <label htmlFor="mentor-category-select" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            Select Category
          </label>
          <select
            id="mentor-category-select"
            value={selectedCategory}
            onChange={(e) => {
              const nextCat = e.target.value;
              setSelectedCategory(nextCat);
              const firstInCat = activeActivities.find((a) => a.category === nextCat);
              setSelectedActivityId(firstInCat?.activityId || '');
              setFormError('');
            }}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
          >
            {availableCategories.length === 0 ? (
              <option value="">No active categories available</option>
            ) : (
              availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Field 4: Select Activity (filtered by selected category) */}
        <div>
          <label htmlFor="mentor-activity-select" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            Select Activity
          </label>
          <select
            id="mentor-activity-select"
            value={selectedActivity?.activityId || ''}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            disabled={filteredActivities.length === 0}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition disabled:bg-slate-100 disabled:text-slate-400"
          >
            {filteredActivities.length === 0 ? (
              <option value="">No active activities in this category</option>
            ) : (
              filteredActivities.map((act) => (
                <option key={act.activityId} value={act.activityId}>
                  {act.activityName} ({act.coinPoints} Coins)
                </option>
              ))
            )}
          </select>
        </div>

        {/* Field 4: Automatically Displayed Coin Value (read-only) */}
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-100/90 border border-slate-200/80">
          <div className="flex items-center gap-2">
            <GoldStarCoinSvg className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold text-[#172554]">
              Coin Value: <span className="tabular-nums">{selectedActivity?.coinPoints ?? 0} Coins</span>
            </span>
          </div>
          {awardMode === 'single' && selectedStudent && (
            <span className="text-xs text-[#64748B] truncate max-w-[130px]">
              Bal: {getStudentTotalCoins(coinRecords, selectedStudent.studentAdNo)}
            </span>
          )}
          {awardMode === 'all' && (
            <span className="text-xs font-semibold text-[#2563EB] tabular-nums">
              Total: {((selectedActivity?.coinPoints ?? 0) * assignedStudents.length).toLocaleString()} Coins
            </span>
          )}
        </div>

        {/* Field 5: Remarks (Optional) */}
        <div>
          <label htmlFor="mentor-remarks" className="block text-xs font-semibold text-[#1E293B] mb-1.5">
            Remarks (Optional)
          </label>
          <textarea
            id="mentor-remarks"
            rows={compact ? 2 : 3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Excellent essay..."
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition resize-none"
          />
        </div>

        {formError && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {formError}
          </p>
        )}

        {/* Field 6: Award Coins Button */}
        <button
          type="submit"
          disabled={!selectedActivity || (awardMode === 'all' && assignedStudents.length === 0)}
          className="mt-auto w-full py-3 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-50"
        >
          <Gift className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">
            {awardMode === 'all'
              ? `Award ${selectedActivity?.coinPoints ?? 0} Coins to All (${assignedStudents.length})`
              : `Award ${selectedActivity?.coinPoints ?? 0} Coins`}
          </span>
        </button>
      </form>
    </div>
  );
}

export function MentorViews({
  activePage,
  onNavigate,
  currentUser,
  users,
  coinRecords,
  studentAssignments,
  activities,
  onAwardCoins,
  onAwardCoinsToAll,
  preselectedStudentAdNo,
  onClearPreselectedStudent,
  onQuickGiveCoinsToStudent,
}: MentorViewsProps) {
  const mentorId = currentUser.mentorId || currentUser.userId;
  const [studentSearch, setStudentSearch] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'All' | 'Approved' | 'Cancelled'>('All');

  const assignedStudents = useMemo(
    () => studentAssignments.filter((s) => s.mentorId === mentorId),
    [studentAssignments, mentorId]
  );

  const activeStudentCount = useMemo(
    () => assignedStudents.filter((s) => s.studentStatus === 'Active').length,
    [assignedStudents]
  );

  const inactiveStudentCount = assignedStudents.length - activeStudentCount;

  const mentorAllRecords = useMemo(
    () =>
      coinRecords
        .filter((r) => r.mentorId === mentorId)
        .sort((a, b) =>
          `${b.transactionDate} ${b.transactionTime}`.localeCompare(
            `${a.transactionDate} ${a.transactionTime}`
          )
        ),
    [coinRecords, mentorId]
  );

  const mentorApprovedRecords = useMemo(
    () => getApprovedRecords(mentorAllRecords),
    [mentorAllRecords]
  );

  const totalCoinsGiven = useMemo(
    () => mentorApprovedRecords.reduce((sum, r) => sum + r.coinPoints, 0),
    [mentorApprovedRecords]
  );

  const mentorRank = useMemo(() => {
    const allStats = buildMentorStats(users, studentAssignments, coinRecords);
    return allStats.find((m) => m.mentorId === mentorId)?.rank ?? 1;
  }, [users, studentAssignments, coinRecords, mentorId]);

  const menteeGroupLabel =
    currentUser.menteeGroup ||
    (currentUser.className ? `${currentUser.className} Mentee Group` : 'Mentee Group');

  if (activePage === 'give-coins') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
            Give Coins to Mentees
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Award Sanabil Coins instantly to students in your{' '}
            <span className="font-semibold text-[#172554]">{menteeGroupLabel}</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <GiveCoinsFormCard
              assignedStudents={assignedStudents}
              activities={activities}
              coinRecords={coinRecords}
              onAwardCoins={onAwardCoins}
              onAwardCoinsToAll={onAwardCoinsToAll}
              preselectedStudentAdNo={preselectedStudentAdNo}
              onClearPreselectedStudent={onClearPreselectedStudent}
            />
          </div>

          <div className="lg:col-span-7 card-surface p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#172554]">
                  {menteeGroupLabel} — Quick Select
                </h2>
                <p className="text-xs text-[#64748B]">
                  Tap any mentee card to pre-fill the coin award form.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                {assignedStudents.length} mentees
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
              {assignedStudents.map((s) => {
                const coins = getStudentTotalCoins(coinRecords, s.studentAdNo);
                return (
                  <button
                    key={s.studentAdNo}
                    type="button"
                    onClick={() => onQuickGiveCoinsToStudent(s.studentAdNo)}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200/80 hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar preset={s.profileImageUrl} name={s.studentName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#172554] truncate">
                          {s.studentName}
                        </div>
                        <div className="text-xs text-[#64748B] font-mono">
                          {s.studentAdNo} · Class {s.className}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-[#172554] tabular-nums">
                        {coins}
                      </div>
                      <div className="text-[11px] text-[#64748B]">coins</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activePage === 'my-students') {
    const filtered = assignedStudents.filter((s) => {
      const matchesStatus =
        studentStatusFilter === 'All' || s.studentStatus === studentStatusFilter;
      const q = studentSearch.trim().toLowerCase();
      const bareRoll = s.studentAdNo.replace(/^AD/i, '').toLowerCase();
      const matchesQuery =
        !q ||
        s.studentName.toLowerCase().includes(q) ||
        s.studentAdNo.toLowerCase().includes(q) ||
        bareRoll.includes(q) ||
        s.className.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              My Mentees — {menteeGroupLabel}
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              All {assignedStudents.length} students in Class {currentUser.className || 'Group'}{' '}
              mentored by {currentUser.fullName}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('give-coins')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Gift className="w-4 h-4" />
            Award Coins
          </button>
        </div>

        <div className="card-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search by student name, AD No, or class..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['All', 'Active', 'Inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStudentStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer whitespace-nowrap ${
                  studentStatusFilter === status
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172554]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">Student (Mentee)</th>
                <th className="py-3.5 px-4">Roll / AD No</th>
                <th className="py-3.5 px-4">Class &amp; Mentee Group</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Total Coins Earned</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((s) => {
                const totalCoins = getStudentTotalCoins(coinRecords, s.studentAdNo);
                return (
                  <tr key={s.studentAdNo} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar preset={s.profileImageUrl} name={s.studentName} size="sm" />
                        <span className="font-semibold text-[#172554]">{s.studentName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#64748B]">{s.studentAdNo}</td>
                    <td className="py-3.5 px-4 text-[#1E293B]">
                      Class {s.className} · {s.menteeGroup || `${s.className} Mentee Group`}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          s.studentStatus === 'Active' ? 'text-[#16A34A]' : 'text-[#64748B]'
                        }`}
                      >
                        {s.studentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-extrabold text-[#172554] tabular-nums">
                        {totalCoins.toLocaleString()} Coins
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onQuickGiveCoinsToStudent(s.studentAdNo)}
                        className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#2563EB] text-[#2563EB] hover:text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                      >
                        Give Coins
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#64748B]">
                    No students match your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filtered.map((s) => {
            const totalCoins = getStudentTotalCoins(coinRecords, s.studentAdNo);
            return (
              <div key={s.studentAdNo} className="card-surface p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar preset={s.profileImageUrl} name={s.studentName} size="md" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#172554] truncate">{s.studentName}</div>
                    <div className="text-xs text-[#64748B] font-mono">
                      {s.studentAdNo} · {s.menteeGroup || `${s.className} Mentee Group`}
                    </div>
                    <div className="text-xs font-bold text-[#16A34A] mt-0.5 tabular-nums">
                      {totalCoins.toLocaleString()} Coins · {s.studentStatus}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickGiveCoinsToStudent(s.studentAdNo)}
                  className="px-3 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Award
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (activePage === 'history') {
    const filtered = mentorAllRecords.filter((r) => {
      const matchesStatus =
        historyStatusFilter === 'All' || r.status === historyStatusFilter;
      const q = historySearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentAdNo.toLowerCase().includes(q) ||
        r.activityName.toLowerCase().includes(q) ||
        r.transactionId.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">Award History</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Complete record of coin awards issued by {currentUser.fullName}.
          </p>
        </div>

        <div className="card-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search student, AD No, activity, or TXN ID..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['All', 'Approved', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setHistoryStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer whitespace-nowrap ${
                  historyStatusFilter === status
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172554]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">Date & Time</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4">Remarks</th>
                <th className="py-3.5 px-4 text-right">Coins</th>
                <th className="py-3.5 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rec) => (
                <tr key={rec.transactionId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="font-medium text-[#1E293B]">
                      {formatDisplayDate(rec.transactionDate)}
                    </div>
                    <div className="text-xs text-[#64748B] font-mono">
                      {rec.transactionTime} · {rec.transactionId}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        preset={
                          studentAssignments.find((s) => s.studentAdNo === rec.studentAdNo)
                            ?.profileImageUrl || 'avatar-omar'
                        }
                        name={rec.studentName}
                        size="xs"
                      />
                      <div>
                        <div className="font-semibold text-[#172554]">{rec.studentName}</div>
                        <div className="text-xs text-[#64748B] font-mono">{rec.studentAdNo}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <ActivityIconBadge
                        iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                        size="sm"
                      />
                      <span className="font-medium text-[#1E293B]">{rec.activityName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#64748B] max-w-xs truncate">
                    {rec.remarks || '—'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold text-xs tabular-nums">
                      +{rec.coinPoints}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span
                      className={`text-xs font-semibold ${
                        rec.status === 'Approved' ? 'text-[#16A34A]' : 'text-red-600'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filtered.map((rec) => (
            <div key={rec.transactionId} className="card-surface p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ActivityIconBadge
                    iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#172554] truncate">
                      {rec.studentName}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {rec.activityName} · {formatDisplayDate(rec.transactionDate)}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold text-xs tabular-nums shrink-0">
                  +{rec.coinPoints}
                </span>
              </div>
              {rec.remarks && <p className="text-xs text-[#64748B]">{rec.remarks}</p>}
              <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1 border-t border-slate-100">
                <span className="font-mono">{rec.transactionId}</span>
                <span className={rec.status === 'Approved' ? 'text-[#16A34A] font-semibold' : 'text-red-600 font-semibold'}>
                  {rec.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: MENTOR DASHBOARD (Faithful to Image 2 top panel)
  const recentMentorActivities = mentorApprovedRecords.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="animate-fade-up">
        <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#172554] tracking-tight">
          Assalamu Alaikum, {currentUser.fullName}!
        </h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Class {currentUser.className || ''} Mentor ·{' '}
          <span className="font-semibold text-[#2563EB]">{menteeGroupLabel}</span>
        </p>
        <div className="w-12 h-1 rounded-full bg-[#2563EB] mt-2.5" />
      </div>

      {/* Top Stats + Motivation Banner Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch animate-fade-up-1">
        <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Stat 1: Total Mentees */}
          <div className="card-surface card-hover p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#64748B]">
                Class {currentUser.className || ''} Mentees
              </div>
              <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
                {assignedStudents.length}
              </div>
            </div>
          </div>

          {/* Stat 2: Total Coins Given */}
          <div className="card-surface card-hover p-5 flex items-center gap-4">
            <CoinStackIcon className="w-12 h-12 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#64748B]">Total Coins Given</div>
              <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
                {totalCoinsGiven.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Stat 3: Total Transactions / Activities Done */}
          <div className="card-surface card-hover p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 fill-[#7C3AED]" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#64748B]">Total Transactions</div>
              <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
                {mentorApprovedRecords.length}
              </div>
            </div>
          </div>
        </div>

        {/* Motivation Trophy Banner Card */}
        <div className="xl:col-span-4 mentor-trophy-gradient rounded-xl border border-blue-200/70 px-5 py-4 flex items-center justify-between gap-3 overflow-hidden shadow-xs card-hover">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#172554] tracking-tight">
              Guide · Motivate · Reward
            </div>
            <p className="text-xs font-medium text-[#334155] mt-1 leading-relaxed">
              Together for a Better Learning Journey
            </p>
          </div>
          <TrophyWreathIllustration className="w-24 h-20 shrink-0 animate-float-slow" />
        </div>
      </div>

      {/* Main 3-Column Row: Give Coins | Recent Activities | Students Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-fade-up-2">
        {/* Left: Give Coins Form */}
        <div className="lg:col-span-4">
          <GiveCoinsFormCard
            assignedStudents={assignedStudents}
            activities={activities}
            coinRecords={coinRecords}
            onAwardCoins={onAwardCoins}
            onAwardCoinsToAll={onAwardCoinsToAll}
            preselectedStudentAdNo={preselectedStudentAdNo}
            onClearPreselectedStudent={onClearPreselectedStudent}
            compact
          />
        </div>

        {/* Middle: Recent Activities */}
        <div className="lg:col-span-5 card-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-base font-bold text-[#172554]">Recent Activities</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Desktop Table */}
          <div className="hidden sm:block overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold text-[#64748B]">
                  <th className="pb-2.5 pr-2">Date</th>
                  <th className="pb-2.5 px-2">Student</th>
                  <th className="pb-2.5 px-2">Activity</th>
                  <th className="pb-2.5 pl-2 text-right">Coins</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentMentorActivities.map((rec) => (
                  <tr key={rec.transactionId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 pr-2 text-[#64748B] whitespace-nowrap">
                      {formatDisplayDate(rec.transactionDate)}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <ActivityIconBadge
                          iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                          size="sm"
                        />
                        <span className="font-semibold text-[#172554] truncate max-w-[125px]">
                          {rec.studentName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-[#334155] whitespace-nowrap">
                      {rec.activityName}
                    </td>
                    <td className="py-3 pl-2 text-right">
                      <span className="inline-flex items-center justify-center min-w-[40px] px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold tabular-nums">
                        +{rec.coinPoints}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentMentorActivities.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-sm text-[#64748B]">
                      No recent awards yet. Award coins using the form.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile list */}
          <div className="sm:hidden divide-y divide-slate-100">
            {recentMentorActivities.map((rec) => (
              <div key={rec.transactionId} className="py-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ActivityIconBadge
                    iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#172554] truncate">{rec.studentName}</div>
                    <div className="text-xs text-[#64748B]">
                      {rec.activityName} · {formatDisplayDate(rec.transactionDate)}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold text-xs tabular-nums shrink-0">
                  +{rec.coinPoints}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Students Overview Donut Chart + Mentor Rank */}
        <div className="lg:col-span-3 card-surface p-5 flex flex-col justify-between overflow-hidden min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-[#2563EB] shrink-0" />
              <h2 className="text-base font-bold text-[#172554] truncate">Students Overview</h2>
            </div>

            <div className="flex flex-col items-center justify-center gap-4 py-1">
              <StudentsDonutChart
                activeCount={activeStudentCount}
                inactiveCount={inactiveStudentCount}
              />

              <div className="grid grid-cols-2 gap-3 text-sm w-full pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-1.5 text-[#334155] min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                    <span className="text-xs font-medium truncate">Active</span>
                  </div>
                  <span className="text-sm font-bold text-[#172554] tabular-nums shrink-0">
                    {activeStudentCount}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-1.5 text-[#334155] min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                    <span className="text-xs font-medium truncate">Inactive</span>
                  </div>
                  <span className="text-sm font-bold text-[#172554] tabular-nums shrink-0">
                    {inactiveStudentCount}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-[#EFF6FF] border border-blue-100 px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shadow-xs shrink-0">
                <Trophy className="w-5 h-5 text-[#EAB308]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#64748B]">Your Rank</div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-extrabold text-[#172554] tabular-nums">
                    #{mentorRank}
                  </span>
                  <span className="inline-flex items-center text-xs font-bold text-[#16A34A]">
                    <TrendingUp className="w-3.5 h-3.5 mr-0.5" />1
                  </span>
                </div>
              </div>
            </div>
            <CheckCircle2 className="w-5 h-5 text-[#2563EB]/70 shrink-0" />
          </div>
        </div>
      </div>
    </div>
  );
}
