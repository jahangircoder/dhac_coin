import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  Activity,
  ActivityCategory,
  ActivityIconType,
  CoinRecord,
  StudentAssignment,
  SystemSettings,
  User,
} from '../../types';
import { ConfirmDialogOptions } from '../ui/ConfirmDialog';
import { CLASS_MENTOR_CONFIGS } from '../../data/studentsRoster';
import {
  buildMentorStats,
  buildStudentLeaderboard,
  formatDisplayDate,
  getActivityDistribution,
  getActivityIconType,
  getApprovedRecords,
  getMonthlySeries,
  getStudentTotalCoins,
} from '../../utils/calculations';
import { ActivityDistributionChart, MonthlyBarChart } from '../charts/Charts';
import {
  ActivityIconBadge,
  Avatar,
  CoinStackIcon,
  RankMedal,
} from '../ui/Illustrations';

interface AdminViewsProps {
  activePage: string;
  onNavigate: (page: string) => void;
  users: User[];
  coinRecords: CoinRecord[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
  systemSettings: SystemSettings;
  onAddActivity: (activity: Omit<Activity, 'activityId' | 'lastUpdated'>) => void;
  onUpdateActivity: (activity: Activity) => void;
  onToggleActivityStatus: (activityId: string) => void;
  onDeleteActivity: (activityId: string) => void;
  onToggleTransactionStatus: (transactionId: string) => void;
  onAddStudentAssignment: (assignment: Omit<StudentAssignment, 'assignedDate'>) => void;
  onUpdateMentorName: (mentorId: string, newFullName: string) => void;
  onUpdateSystemSettings: (settings: SystemSettings) => void;
  onConfirmAction?: (options: ConfirmDialogOptions) => Promise<boolean>;
}

const CATEGORY_STYLES: Record<string, string> = {
  Publication: 'bg-[#DBEAFE] text-[#1D4ED8]',
  'Outer Activities': 'bg-[#CCFBF1] text-[#0F766E]',
  'Inner Campus Contests': 'bg-[#EDE9FE] text-[#6D28D9]',
  'Sidra Programs': 'bg-[#E0E7FF] text-[#4338CA]',
  'Class Union Programs': 'bg-[#FCE7F3] text-[#BE185D]',
  Examination: 'bg-[#FEE2E2] text-[#B91C1C]',
  Ibadat: 'bg-[#DCFCE7] text-[#15803D]',
  'Special Appreciation': 'bg-[#FEF3C7] text-[#B45309]',
  'Self Improvements': 'bg-[#E0F2FE] text-[#0369A1]',
  'Arts Fest': 'bg-[#FAE8FF] text-[#A21CAF]',
  Sibaq: 'bg-[#FFEDD5] text-[#C2410C]',
  Academic: 'bg-[#DBEAFE] text-[#1D4ED8]',
  Literary: 'bg-[#EDE9FE] text-[#6D28D9]',
  Creative: 'bg-[#CCFBF1] text-[#0F766E]',
  'Co-Curricular': 'bg-[#FEF3C7] text-[#B45309]',
};

const DEFAULT_CATEGORY_STYLE = 'bg-slate-100 text-slate-700';
const CUSTOM_CATEGORY_VALUE = '__CUSTOM__';

export function AdminViews({
  activePage,
  onNavigate,
  users,
  coinRecords,
  studentAssignments,
  activities,
  systemSettings,
  onAddActivity,
  onUpdateActivity,
  onToggleActivityStatus,
  onDeleteActivity,
  onToggleTransactionStatus,
  onAddStudentAssignment,
  onUpdateMentorName,
  onUpdateSystemSettings,
  onConfirmAction,
}: AdminViewsProps) {
  // Activity Modal state
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [actName, setActName] = useState('');
  const [actCategory, setActCategory] = useState<ActivityCategory>(ACTIVITY_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState('');
  const [actPoints, setActPoints] = useState<number>(10);
  const [actDesc, setActDesc] = useState('');
  const [actIcon, setActIcon] = useState<ActivityIconType>('essay');
  const [actStatus, setActStatus] = useState<'Active' | 'Inactive'>('Active');

  // Student Modal state
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [newAdNo, setNewAdNo] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newClassName, setNewClassName] = useState('S1A');
  const [newMentorId, setNewMentorId] = useState('MNT-S1A');

  // Edit Mentor Name Modal state
  const [editingMentor, setEditingMentor] = useState<{
    mentorId: string;
    fullName: string;
    className: string;
    menteeGroup: string;
  } | null>(null);
  const [mentorNameInput, setMentorNameInput] = useState('');

  // Filters
  const [txnSearch, setTxnSearch] = useState('');
  const [txnStatusFilter, setTxnStatusFilter] = useState<'All' | 'Approved' | 'Cancelled'>('All');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('All');

  // Settings local form
  const [settingsForm, setSettingsForm] = useState<SystemSettings>(systemSettings);

  React.useEffect(() => {
    setSettingsForm(systemSettings);
  }, [systemSettings]);

  const approvedRecords = useMemo(() => getApprovedRecords(coinRecords), [coinRecords]);
  const totalCoinsAwarded = useMemo(
    () => approvedRecords.reduce((sum, r) => sum + r.coinPoints, 0),
    [approvedRecords]
  );

  const mentors = useMemo(() => users.filter((u) => u.role === 'Mentor'), [users]);
  const mentorStats = useMemo(
    () => buildMentorStats(users, studentAssignments, coinRecords),
    [users, studentAssignments, coinRecords]
  );

  const leaderboard = useMemo(
    () => buildStudentLeaderboard(studentAssignments, coinRecords),
    [studentAssignments, coinRecords]
  );

  const monthlyOverview = useMemo(() => getMonthlySeries(coinRecords), [coinRecords]);
  const activityDistribution = useMemo(
    () => getActivityDistribution(coinRecords, activities),
    [coinRecords, activities]
  );

  const sortedRecords = useMemo(
    () =>
      [...coinRecords].sort((a, b) =>
        `${b.transactionDate} ${b.transactionTime}`.localeCompare(
          `${a.transactionDate} ${a.transactionTime}`
        )
      ),
    [coinRecords]
  );

  const categoryOptions = useMemo(() => {
    const base: string[] = [...ACTIVITY_CATEGORIES];
    const seen = new Set(base);
    activities.forEach((a) => {
      if (a.category && !seen.has(a.category)) {
        seen.add(a.category);
        base.push(a.category);
      }
    });
    return base;
  }, [activities]);

  const openAddActivityModal = () => {
    setEditingActivity(null);
    setActName('');
    setActCategory(ACTIVITY_CATEGORIES[0]);
    setCustomCategory('');
    setActPoints(10);
    setActDesc('');
    setActIcon('essay');
    setActStatus('Active');
    setActivityModalOpen(true);
  };

  const openEditActivityModal = (activity: Activity) => {
    setEditingActivity(activity);
    setActName(activity.activityName);
    setActCategory(activity.category);
    setCustomCategory('');
    setActPoints(activity.coinPoints);
    setActDesc(activity.description);
    setActIcon(activity.iconType);
    setActStatus(activity.status);
    setActivityModalOpen(true);
  };

  const handleSaveActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCategory =
      actCategory === CUSTOM_CATEGORY_VALUE ? customCategory.trim() : actCategory.trim();
    if (!actName.trim() || !resolvedCategory || actPoints <= 0) return;

    if (editingActivity) {
      onUpdateActivity({
        ...editingActivity,
        activityName: actName.trim(),
        category: resolvedCategory,
        coinPoints: Number(actPoints),
        description: actDesc.trim(),
        iconType: actIcon,
        status: actStatus,
        lastUpdated: new Date().toISOString().slice(0, 10),
      });
    } else {
      onAddActivity({
        activityName: actName.trim(),
        category: resolvedCategory,
        coinPoints: Number(actPoints),
        description: actDesc.trim(),
        iconType: actIcon,
        status: actStatus,
      });
    }
    setActivityModalOpen(false);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdNo.trim() || !newStudentName.trim()) return;
    const normalizedAd = newAdNo.trim().toUpperCase().startsWith('AD')
      ? newAdNo.trim().toUpperCase()
      : `AD${newAdNo.trim().toUpperCase()}`;
    const section = newClassName.endsWith('A')
      ? 'A'
      : newClassName.endsWith('B')
      ? 'B'
      : 'Main';
    onAddStudentAssignment({
      mentorId: newMentorId,
      studentAdNo: normalizedAd,
      studentName: newStudentName.trim(),
      className: newClassName,
      section,
      menteeGroup: `${newClassName} Mentee Group`,
      profileImageUrl: 'avatar-omar',
      studentStatus: 'Active',
    });
    setNewAdNo('');
    setNewStudentName('');
    setStudentModalOpen(false);
  };

  const handleExportCsv = async () => {
    if (onConfirmAction) {
      const confirmed = await onConfirmAction({
        title: 'Confirm Export CSV',
        message: `Download CSV report with ${sortedRecords.length} coin transaction record(s)?`,
        confirmLabel: 'Export CSV',
      });
      if (!confirmed) return;
    }
    const header = [
      'Transaction ID',
      'Date',
      'Time',
      'Mentor ID',
      'Mentor Name',
      'Student AD No',
      'Student Name',
      'Activity',
      'Coin Points',
      'Status',
      'Remarks',
    ];
    const rows = sortedRecords.map((r) => [
      r.transactionId,
      r.transactionDate,
      r.transactionTime,
      r.mentorId,
      `"${r.mentorName}"`,
      r.studentAdNo,
      `"${r.studentName}"`,
      `"${r.activityName}"`,
      r.coinPoints,
      r.status,
      `"${r.remarks.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mentor-coin-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // MANAGE ACTIVITIES / ACTIVITY SETTINGS (Faithful to Image 2 bottom-right!)
  if (activePage === 'manage-activities') {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#172554] tracking-tight">
              Activity Settings
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Manage coin values for activities. Editing values updates mentor forms immediately without altering past transactions.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddActivityModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-xs transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Activity
          </button>
        </div>

        {/* Desktop Table matching Image 2 bottom-right */}
        <div className="hidden md:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-bold text-[#172554]">
                <th className="py-3.5 px-5 w-12">#</th>
                <th className="py-3.5 px-4">Activity Name</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Coin Points</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {activities.map((act, idx) => (
                <tr key={act.activityId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-semibold text-[#64748B] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <ActivityIconBadge iconType={act.iconType} size="sm" />
                      <div>
                        <div className="font-semibold text-[#172554]">{act.activityName}</div>
                        <div className="text-xs text-[#64748B] line-clamp-1 max-w-md">
                          {act.description}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                        CATEGORY_STYLES[act.category] || DEFAULT_CATEGORY_STYLE
                      }`}
                    >
                      {act.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-extrabold text-[#172554] tabular-nums">
                    {act.coinPoints}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={act.status === 'Active'}
                      aria-label={`Toggle ${act.activityName} status`}
                      onClick={() => onToggleActivityStatus(act.activityId)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                        act.status === 'Active' ? 'bg-[#16A34A]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                          act.status === 'Active' ? 'translate-x-5.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditActivityModal(act)}
                        aria-label={`Edit ${act.activityName}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act.activityId)}
                        aria-label={`Delete ${act.activityName}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-[#EF4444] hover:bg-[#DC2626] text-white transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {activities.map((act) => (
            <div key={act.activityId} className="card-surface p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ActivityIconBadge iconType={act.iconType} size="sm" />
                  <div>
                    <div className="font-bold text-[#172554]">{act.activityName}</div>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                        CATEGORY_STYLES[act.category] || DEFAULT_CATEGORY_STYLE
                      }`}
                    >
                      {act.category}
                    </span>
                  </div>
                </div>
                <span className="text-base font-extrabold text-[#172554] tabular-nums">
                  {act.coinPoints} pts
                </span>
              </div>
              <p className="text-xs text-[#64748B]">{act.description}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onToggleActivityStatus(act.activityId)}
                  className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      act.status === 'Active' ? 'bg-[#16A34A]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        act.status === 'Active' ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </span>
                  <span className={act.status === 'Active' ? 'text-[#16A34A]' : 'text-[#64748B]'}>
                    {act.status}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditActivityModal(act)}
                    className="px-3 py-1.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteActivity(act.activityId)}
                    className="px-3 py-1.5 rounded-md bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add / Edit Activity Modal */}
        {activityModalOpen && (
          <div className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#172554]">
                  {editingActivity ? 'Edit Activity' : 'Add New Activity'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActivityModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveActivity} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Activity Name
                  </label>
                  <input
                    type="text"
                    required
                    value={actName}
                    onChange={(e) => setActName(e.target.value)}
                    placeholder="e.g. Essay Publication"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Category
                    </label>
                    <select
                      value={actCategory}
                      onChange={(e) => {
                        const val = e.target.value;
                        setActCategory(val);
                        if (val !== CUSTOM_CATEGORY_VALUE) {
                          setCustomCategory('');
                        }
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                    >
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                      <option value={CUSTOM_CATEGORY_VALUE}>+ Custom Category</option>
                    </select>
                    {actCategory === CUSTOM_CATEGORY_VALUE && (
                      <input
                        type="text"
                        required
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Enter custom category name"
                        className="mt-2 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Coin Points
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      required
                      value={actPoints}
                      onChange={(e) => setActPoints(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Icon Theme
                    </label>
                    <select
                      value={actIcon}
                      onChange={(e) => setActIcon(e.target.value as ActivityIconType)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                    >
                      <option value="essay">Document / Essay</option>
                      <option value="story">Book / Story</option>
                      <option value="poem">Feather / Poem</option>
                      <option value="painting">Palette / Art</option>
                      <option value="magazine">Magazine / Editorial</option>
                      <option value="participation">Group / Participation</option>
                      <option value="debate">Microphone / Debate</option>
                      <option value="science">Lab / Science</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                      Status
                    </label>
                    <select
                      value={actStatus}
                      onChange={(e) => setActStatus(e.target.value as 'Active' | 'Inactive')}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={actDesc}
                    onChange={(e) => setActDesc(e.target.value)}
                    placeholder="Criteria for awarding this activity..."
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActivityModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#64748B] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                  >
                    {editingActivity ? 'Save Changes' : 'Create Activity'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ALL TRANSACTIONS
  if (activePage === 'all-transactions') {
    const filtered = sortedRecords.filter((r) => {
      const matchesStatus = txnStatusFilter === 'All' || r.status === txnStatusFilter;
      const q = txnSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentAdNo.toLowerCase().includes(q) ||
        r.mentorName.toLowerCase().includes(q) ||
        r.activityName.toLowerCase().includes(q) ||
        r.transactionId.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              All Transactions
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Central ledger of all coin records. Cancelling or approving updates every dashboard live.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-[#172554] transition cursor-pointer whitespace-nowrap self-start"
          >
            <Download className="w-4 h-4 text-[#2563EB]" />
            Export CSV
          </button>
        </div>

        <div className="card-surface p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={txnSearch}
              onChange={(e) => setTxnSearch(e.target.value)}
              placeholder="Search TXN ID, student, mentor, or activity..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
            {(['All', 'Approved', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setTxnStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition cursor-pointer ${
                  txnStatusFilter === status
                    ? 'bg-white text-[#172554] shadow-xs'
                    : 'text-[#64748B] hover:text-[#172554]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="hidden lg:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">Transaction</th>
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">Mentor</th>
                <th className="py-3.5 px-4">Activity</th>
                <th className="py-3.5 px-4 text-right">Coins</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((rec) => (
                <tr key={rec.transactionId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="font-mono text-xs font-semibold text-[#172554]">
                      {rec.transactionId}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {formatDisplayDate(rec.transactionDate)} · {rec.transactionTime}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        preset={
                          users.find((u) => u.studentAdNo === rec.studentAdNo)?.profileImageUrl ||
                          studentAssignments.find((s) => s.studentAdNo === rec.studentAdNo)
                            ?.profileImageUrl ||
                          'avatar-omar'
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
                  <td className="py-3.5 px-4 text-[#334155]">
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
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <ActivityIconBadge
                        iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                        size="sm"
                      />
                      <span className="font-medium text-[#1E293B]">{rec.activityName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-[#172554] tabular-nums">
                    +{rec.coinPoints}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`text-xs font-semibold ${
                        rec.status === 'Approved' ? 'text-[#16A34A]' : 'text-red-600'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onToggleTransactionStatus(rec.transactionId)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                        rec.status === 'Approved'
                          ? 'bg-red-50 text-red-600 hover:bg-red-100'
                          : 'bg-emerald-50 text-[#16A34A] hover:bg-emerald-100'
                      }`}
                    >
                      {rec.status === 'Approved' ? 'Cancel' : 'Approve'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:hidden">
          {filtered.map((rec) => (
            <div key={rec.transactionId} className="card-surface p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-sm text-[#172554]">{rec.studentName}</div>
                  <div className="text-xs text-[#64748B]">
                    {rec.activityName} · by {rec.mentorName}
                  </div>
                </div>
                <span className="font-extrabold text-sm text-[#172554] tabular-nums">
                  +{rec.coinPoints}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                <span className="text-[#64748B]">
                  {formatDisplayDate(rec.transactionDate)} · {rec.status}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleTransactionStatus(rec.transactionId)}
                  className="font-semibold text-[#2563EB] cursor-pointer"
                >
                  {rec.status === 'Approved' ? 'Cancel Award' : 'Re-Approve'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // STUDENTS DIRECTORY (All 301 Students organized by 12 Class Mentee Groups)
  if (activePage === 'students') {
    const classCounts = new Map<string, number>();
    studentAssignments.forEach((s) => {
      classCounts.set(s.className, (classCounts.get(s.className) || 0) + 1);
    });

    const filteredStudents = studentAssignments.filter((s) => {
      const matchesClass =
        selectedClassFilter === 'All' || s.className === selectedClassFilter;
      if (!matchesClass) return false;
      const q = studentSearch.trim().toLowerCase();
      if (!q) return true;
      const bareRoll = s.studentAdNo.replace(/^AD/i, '').toLowerCase();
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.studentAdNo.toLowerCase().includes(q) ||
        bareRoll.includes(q) ||
        s.className.toLowerCase().includes(q) ||
        (s.menteeGroup || '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              Students &amp; Mentee Groups
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              All {studentAssignments.length} students grouped across {CLASS_MENTOR_CONFIGS.length}{' '}
              class-wise mentee groups with their assigned Class Mentor.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStudentModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition cursor-pointer whitespace-nowrap self-start"
          >
            <UserPlus className="w-4 h-4" />
            Assign Student
          </button>
        </div>

        <div className="card-surface p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search by student name, Roll/AD No, or class..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>
            <div className="text-xs font-semibold text-[#64748B] tabular-nums">
              Showing {filteredStudents.length} of {studentAssignments.length} mentees
            </div>
          </div>

          {/* Class / Mentee Group Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setSelectedClassFilter('All')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                selectedClassFilter === 'All'
                  ? 'bg-[#172554] text-white shadow-xs'
                  : 'bg-slate-100 text-[#64748B] hover:text-[#172554]'
              }`}
            >
              All Groups ({studentAssignments.length})
            </button>
            {CLASS_MENTOR_CONFIGS.map((cfg) => (
              <button
                key={cfg.classCode}
                type="button"
                onClick={() => setSelectedClassFilter(cfg.classCode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
                  selectedClassFilter === cfg.classCode
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'bg-slate-100 text-[#64748B] hover:text-[#172554]'
                }`}
              >
                {cfg.classCode} ({classCounts.get(cfg.classCode) || 0})
              </button>
            ))}
          </div>
        </div>

        <div className="hidden md:block card-surface overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-5">Student (Mentee)</th>
                <th className="py-3.5 px-4">Roll / AD No</th>
                <th className="py-3.5 px-4">Class &amp; Mentee Group</th>
                <th className="py-3.5 px-4">Class Mentor</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Total Coins</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredStudents.map((s) => {
                const mentor = users.find((u) => (u.mentorId || u.userId) === s.mentorId);
                const coins = getStudentTotalCoins(coinRecords, s.studentAdNo);
                return (
                  <tr key={s.studentAdNo} className="hover:bg-slate-50/80">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar preset={s.profileImageUrl} name={s.studentName} size="sm" />
                        <span className="font-semibold text-[#172554]">{s.studentName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[#64748B]">{s.studentAdNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#172554] text-xs">{s.className}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {s.menteeGroup || `${s.className} Mentee Group`}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#334155] text-sm">
                      <div className="flex items-center gap-2">
                        <Avatar
                          preset={mentor?.profileImageUrl || 'avatar-tareq'}
                          name={mentor?.fullName || s.mentorId}
                          size="xs"
                        />
                        <span>{mentor?.fullName || s.mentorId}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          s.studentStatus === 'Active' ? 'text-[#16A34A]' : 'text-[#64748B]'
                        }`}
                      >
                        {s.studentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right font-extrabold text-[#172554] tabular-nums">
                      {coins.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 gap-3 md:hidden">
          {filteredStudents.map((s) => {
            const mentor = users.find((u) => (u.mentorId || u.userId) === s.mentorId);
            const coins = getStudentTotalCoins(coinRecords, s.studentAdNo);
            return (
              <div key={s.studentAdNo} className="card-surface p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar preset={s.profileImageUrl} name={s.studentName} size="sm" />
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#172554] truncate">{s.studentName}</div>
                    <div className="text-xs text-[#64748B]">
                      {s.studentAdNo} · {s.menteeGroup || `${s.className} Mentee Group`}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Mentor: {mentor?.fullName || s.mentorId}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-extrabold text-[#172554] tabular-nums">{coins}</div>
                  <div className="text-[11px] text-[#64748B]">coins</div>
                </div>
              </div>
            );
          })}
        </div>

        {studentModalOpen && (
          <div className="fixed inset-0 z-50 bg-[#0F172A]/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#172554]">Assign New Mentee</h2>
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Roll / Admission Number
                  </label>
                  <input
                    type="text"
                    required
                    value={newAdNo}
                    onChange={(e) => setNewAdNo(e.target.value)}
                    placeholder="e.g. AD935 or 935"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Student Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newStudentName}
                    onChange={(e) => setNewStudentName(e.target.value)}
                    placeholder="e.g. Bilal Ahmed"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Class &amp; Mentee Group
                  </label>
                  <select
                    value={newClassName}
                    onChange={(e) => {
                      const cls = e.target.value;
                      setNewClassName(cls);
                      const matchedCfg = CLASS_MENTOR_CONFIGS.find((c) => c.classCode === cls);
                      if (matchedCfg) setNewMentorId(matchedCfg.mentorId);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  >
                    {CLASS_MENTOR_CONFIGS.map((cfg) => (
                      <option key={cfg.classCode} value={cfg.classCode}>
                        {cfg.classCode} — {cfg.menteeGroupName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                    Class Mentor
                  </label>
                  <select
                    value={newMentorId}
                    onChange={(e) => setNewMentorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  >
                    {mentors.map((m) => (
                      <option key={m.userId} value={m.mentorId || m.userId}>
                        {m.fullName} ({m.className})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setStudentModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#64748B] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
                  >
                    Add Mentee
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // MENTORS & MENTEE GROUPS PAGE
  if (activePage === 'mentors') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
            Class Mentors &amp; Mentee Groups
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Each class has its dedicated Class Mentor supervising all students in that class as their Mentee Group.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {mentorStats.map((m) => (
            <div key={m.mentorId} className="card-surface p-5 space-y-4 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar preset={m.profileImageUrl} name={m.fullName} size="lg" />
                  <div className="min-w-0">
                    <div className="font-bold text-[#172554] truncate">{m.fullName}</div>
                    <div className="text-xs font-semibold text-[#2563EB] truncate">
                      {m.menteeGroup}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">{m.department}</div>
                  </div>
                </div>
                <RankMedal rank={m.rank} />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center">
                <div>
                  <div className="text-lg font-extrabold text-[#172554] tabular-nums">
                    {m.assignedStudentsCount}
                  </div>
                  <div className="text-[11px] text-[#64748B]">Mentees</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-[#2563EB] tabular-nums">
                    {m.totalCoinsGiven}
                  </div>
                  <div className="text-[11px] text-[#64748B]">Coins Given</div>
                </div>
                <div>
                  <div className="text-lg font-extrabold text-[#16A34A] tabular-nums">
                    {m.totalTransactions}
                  </div>
                  <div className="text-[11px] text-[#64748B]">Awards</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMentor({
                      mentorId: m.mentorId,
                      fullName: m.fullName,
                      className: m.className,
                      menteeGroup: m.menteeGroup,
                    });
                    setMentorNameInput(m.fullName);
                  }}
                  className="py-2 px-3 rounded-lg border border-slate-200 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-[#172554] hover:text-[#2563EB] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Name</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClassFilter(m.className);
                    onNavigate('students');
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#EFF6FF] hover:bg-[#2563EB] text-[#2563EB] hover:text-white text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span>View {m.className} Mentees ({m.assignedStudentsCount})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Edit Mentor Name Modal */}
        {editingMentor && (
          <div className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#172554]">Change Mentor Name</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Class {editingMentor.className} · {editingMentor.menteeGroup}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingMentor(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!mentorNameInput.trim()) return;
                  onUpdateMentorName(editingMentor.mentorId, mentorNameInput.trim());
                  setEditingMentor(null);
                }}
                className="p-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="edit-mentor-name-input"
                    className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                  >
                    Mentor Full Name
                  </label>
                  <input
                    id="edit-mentor-name-input"
                    type="text"
                    required
                    autoFocus
                    value={mentorNameInput}
                    onChange={(e) => setMentorNameInput(e.target.value)}
                    placeholder="Enter new mentor name"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg text-[#172554] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                  />
                  <p className="text-[11px] text-[#64748B] mt-1.5">
                    Updating this name automatically syncs across the mentor dashboard, student profiles, and transaction history.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingMentor(null)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-semibold text-[#64748B] hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!mentorNameInput.trim()}
                    className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Save Name
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // REPORTS PAGE
  if (activePage === 'reports') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">
              Analytics & Reports
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              Real-time monthly trends, activity breakdowns, and exportable transaction ledgers.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition cursor-pointer self-start whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download CSV Report
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-[#172554] mb-4">Monthly Coin Overview</h2>
            <MonthlyBarChart data={monthlyOverview} height={240} />
          </div>
          <div className="card-surface p-5">
            <h2 className="text-base font-bold text-[#172554] mb-4">
              Activity-wise Coin Distribution
            </h2>
            <ActivityDistributionChart items={activityDistribution} height={240} />
          </div>
        </div>

        <div className="card-surface p-5">
          <h2 className="text-base font-bold text-[#172554] mb-4">Top 10 Students Leaderboard</h2>
          <div className="divide-y divide-slate-100">
            {leaderboard.slice(0, 10).map((s) => (
              <div key={s.studentAdNo} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <RankMedal rank={s.rank} />
                  <Avatar preset={s.profileImageUrl} name={s.studentName} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#172554] truncate">{s.studentName}</div>
                    <div className="text-xs text-[#64748B]">
                      {s.studentAdNo} · Class {s.className} · {s.menteeGroup}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs tabular-nums shrink-0">
                  {s.totalCoins.toLocaleString()} Coins
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // SYSTEM SETTINGS PAGE
  if (activePage === 'settings') {
    return (
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">System Settings</h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            Configure institution details, activity coin rules, and local simulation data.
          </p>
        </div>

        <div className="card-surface p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Institution Name
              </label>
              <input
                type="text"
                value={settingsForm.institutionName}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, institutionName: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
                Academic Year
              </label>
              <input
                type="text"
                value={settingsForm.academicYear}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, academicYear: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div>
              <div className="text-sm font-semibold text-[#172554]">Activity Coin Rules</div>
              <div className="text-xs text-[#64748B]">
                Manage coin values and activate or deactivate student activities.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('manage-activities')}
              className="px-3.5 py-2 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              Open Activity Settings
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onUpdateSystemSettings(settingsForm)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Save Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Default: ADMIN DASHBOARD (Faithful to Image 2 bottom-left + Prompt Section 4!)
  const top3 = leaderboard.slice(0, 3);
  const top10 = leaderboard.slice(0, 10);
  const recentFive = sortedRecords.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-up">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#172554] tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">Manage the whole system easily.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('manage-activities')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-xs transition cursor-pointer self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Manage Activities
        </button>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-fade-up-1">
        <div className="card-surface card-hover p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B]">Total Students</div>
            <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {studentAssignments.length}
            </div>
          </div>
        </div>

        <div className="card-surface card-hover p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B]">Total Mentors</div>
            <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {mentors.length}
            </div>
          </div>
        </div>

        <div className="card-surface card-hover p-5 flex items-center gap-4">
          <CoinStackIcon className="w-12 h-12 shrink-0" />
          <div>
            <div className="text-xs font-semibold text-[#64748B]">Total Coins Awarded</div>
            <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {totalCoinsAwarded.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="card-surface card-hover p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#64748B]">Total Transactions</div>
            <div className="text-3xl font-extrabold text-[#172554] tabular-nums leading-tight mt-0.5">
              {coinRecords.length}
            </div>
          </div>
        </div>
      </div>

      {/* Primary Row: Top 3 Students + Monthly Overview (exact Image 2 bottom-left layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-fade-up-2">
        <div className="lg:col-span-5 card-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#172554]">Top 3 Students</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
            >
              View Leaderboard
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {top3.map((student) => (
              <div
                key={student.studentAdNo}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <RankMedal rank={student.rank} />
                  <Avatar preset={student.profileImageUrl} name={student.studentName} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#172554] truncate">
                      {student.studentName}
                    </div>
                    <div className="text-xs text-[#64748B]">
                      {student.className} · {student.studentAdNo}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EFF6FF] text-[#2563EB] font-extrabold text-xs tabular-nums shrink-0">
                  {student.totalCoins.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 card-surface p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#172554]">Monthly Overview</h2>
            <span className="text-xs font-medium text-[#64748B]">Coins Awarded (Jul–Dec 2026)</span>
          </div>
          <div className="flex-1 flex items-center">
            <MonthlyBarChart data={monthlyOverview} height={225} />
          </div>
        </div>
      </div>

      {/* Secondary Row: Top 10 Leaderboard + Activity-wise Coin Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 card-surface p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#172554]">Top 10 Students Leaderboard</h2>
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              All Students
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {top10.map((s) => (
              <div key={s.studentAdNo} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <RankMedal rank={s.rank} />
                  <Avatar preset={s.profileImageUrl} name={s.studentName} size="xs" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#172554] truncate">
                      {s.studentName}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {s.studentAdNo} · {s.menteeGroup}
                    </div>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-[#172554] tabular-nums shrink-0">
                  {s.totalCoins} Coins
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-[#172554]">
                Activity-wise Coin Distribution
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('manage-activities')}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Edit Values
              </button>
            </div>
            <ActivityDistributionChart items={activityDistribution} height={225} />
          </div>

          {/* Recent Transactions */}
          <div className="card-surface p-5 flex-1">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-[#172554]">Recent Transactions</h2>
              <button
                type="button"
                onClick={() => onNavigate('all-transactions')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
              >
                View All
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recentFive.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  No coin transactions recorded yet.
                </div>
              ) : (
                recentFive.map((rec) => (
                  <div key={rec.transactionId} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ActivityIconBadge
                        iconType={getActivityIconType(rec.activityId, rec.activityName, activities)}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#172554] truncate">
                          {rec.studentName}{' '}
                          <span className="font-normal text-[#64748B]">· {rec.activityName}</span>
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          By {rec.mentorName} · {formatDisplayDate(rec.transactionDate)}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-extrabold tabular-nums shrink-0 ${
                        rec.status === 'Approved' ? 'text-[#16A34A]' : 'text-red-500 line-through'
                      }`}
                    >
                      +{rec.coinPoints}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
