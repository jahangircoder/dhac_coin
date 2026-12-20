/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  Gift,
  History,
  Home,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  Trophy,
  User as UserIcon,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AdminViews } from './components/admin/AdminViews';
import { LoginView } from './components/auth/LoginView';
import { MentorViews } from './components/mentor/MentorViews';
import { ProfileView } from './components/shared/ProfileView';
import { StudentViews } from './components/student/StudentViews';
import {
  Avatar,
  CampusBuildingSilhouette,
  MentorCoinLogo,
} from './components/ui/Illustrations';
import { ConfirmDialog, ConfirmDialogOptions } from './components/ui/ConfirmDialog';
import {
  INITIAL_ACTIVITIES,
  INITIAL_STUDENT_ASSIGNMENTS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_USERS,
} from './data/mockDatabase';
import {
  Activity,
  CoinRecord,
  StudentAssignment,
  SystemSettings,
  ToastMessage,
  User,
} from './types';
import { formatDisplayDate } from './utils/calculations';
import {
  apiAwardCoins,
  apiAwardCoinsToAll,
  apiCreateActivity,
  apiCreateStudent,
  apiDeleteActivity,
  apiLogin,
  apiResetAvatar,
  apiToggleActivityStatus,
  apiToggleTransactionStatus,
  apiUpdateActivity,
  apiUpdateMentorName,
  apiUpdatePassword,
  apiUpdateSettings,
  apiUpdateContact,
  apiUpdateUsername,
  apiUploadAvatar,
  fetchBootstrap,
  setSessionToken,
} from './services/api';

function getInitialFallbackUsers(): User[] {
  return INITIAL_USERS.map(({ password: _pw, ...rest }) => rest);
}

interface NavItem {
  id: string;
  label: string;
  mobileLabel?: string;
  icon: React.ReactNode;
}

export default function App() {
  // Single Source of Truth State (Hydrated from Node.js / Supabase backend on mount)
  const [users, setUsers] = useState<User[]>(() => getInitialFallbackUsers());
  const [coinRecords, setCoinRecords] = useState<CoinRecord[]>([]);
  const [studentAssignments, setStudentAssignments] = useState<StudentAssignment[]>(
    INITIAL_STUDENT_ASSIGNMENTS
  );
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(INITIAL_SYSTEM_SETTINGS);

  // Authentication & Navigation State
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [preselectedStudentAdNo, setPreselectedStudentAdNo] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmDialogOptions | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const requestConfirm = useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmState(options);
    });
  }, []);

  const resolveConfirm = useCallback((confirmed: boolean) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    resolver?.(confirmed);
  }, []);

  const hydrateFromBackend = useCallback(async () => {
    try {
      const boot = await fetchBootstrap();
      setUsers(boot.users);
      setStudentAssignments(boot.studentAssignments);
      setActivities(boot.activities);
      setCoinRecords(boot.coinRecords);
      setSystemSettings(boot.systemSettings);
    } catch {
      // Keep current state if server is temporarily unavailable
    }
  }, []);

  // Hydrate live data from the Node.js / Supabase backend on mount
  useEffect(() => {
    void hydrateFromBackend();
  }, [hydrateFromBackend]);

  // Always derive student assignment avatars from users so uploaded profile photos show EVERYWHERE
  const syncedStudentAssignments = useMemo(() => {
    const avatarByAdNo = new Map<string, string>();
    users.forEach((u) => {
      if (u.studentAdNo && u.profileImageUrl) {
        avatarByAdNo.set(u.studentAdNo, u.profileImageUrl);
      }
    });
    return studentAssignments.map((s) => ({
      ...s,
      profileImageUrl: avatarByAdNo.get(s.studentAdNo) || s.profileImageUrl,
    }));
  }, [users, studentAssignments]);

  const currentUser = useMemo(
    () => (currentUserId ? users.find((u) => u.userId === currentUserId) || null : null),
    [users, currentUserId]
  );

  const pushToast = useCallback(
    (title: string, description?: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, description, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Core Transaction Saving Logic (Mentor awards coins via Node.js API -> live sync across ALL roles)
  const handleAwardCoins = useCallback(
    async ({
      studentAdNo,
      activityId,
      remarks,
    }: {
      studentAdNo: string;
      activityId: string;
      remarks: string;
    }): Promise<boolean> => {
      if (!currentUser || currentUser.role !== 'Mentor') return false;
      const student = syncedStudentAssignments.find((s) => s.studentAdNo === studentAdNo);
      const activity = activities.find((a) => a.activityId === activityId);
      const confirmed = await requestConfirm({
        title: 'Confirm Coin Award',
        message: `Award +${activity?.coinPoints ?? ''} Sanabil Coins to ${student?.studentName || studentAdNo} (${studentAdNo}) for "${activity?.activityName || activityId}"?`,
        confirmLabel: 'Award Coins',
      });
      if (!confirmed) return false;
      try {
        const newRecord = await apiAwardCoins({ studentAdNo, activityId, remarks });
        setCoinRecords((prev) => [newRecord, ...prev]);
        setUnreadNotifCount((c) => c + 1);
        pushToast(
          `Awarded +${newRecord.coinPoints} Coins`,
          `${newRecord.studentName} (${newRecord.studentAdNo}) · ${newRecord.activityName}`
        );
        return true;
      } catch (err) {
        pushToast(
          'Unable to award coins',
          err instanceof Error ? err.message : 'Verify student assignment and active activity.',
          'error'
        );
      return false;
      }
    },
    [currentUser, syncedStudentAssignments, activities, requestConfirm, pushToast]
  );

  const handleAwardCoinsToAll = useCallback(
    async ({
      activityId,
      remarks,
    }: {
      activityId: string;
      remarks: string;
    }): Promise<boolean> => {
      if (!currentUser || currentUser.role !== 'Mentor') return false;
      const mId = currentUser.mentorId || currentUser.userId;
      const assignedCount = syncedStudentAssignments.filter((s) => s.mentorId === mId).length;
      const activity = activities.find((a) => a.activityId === activityId);
      const confirmed = await requestConfirm({
        title: 'Confirm Bulk Coin Award',
        message: `Award +${activity?.coinPoints ?? ''} Sanabil Coins to ALL ${assignedCount} assigned students for "${activity?.activityName || activityId}"?`,
        confirmLabel: `Award to All ${assignedCount}`,
      });
      if (!confirmed) return false;
      try {
        const { records } = await apiAwardCoinsToAll({ activityId, remarks });
        setCoinRecords((prev) => [...records, ...prev]);
        setUnreadNotifCount((c) => c + records.length);
        pushToast(
          `Awarded +${activity?.coinPoints ?? ''} Coins to All`,
          `${records.length} students · ${activity?.activityName || activityId}`
        );
        return true;
      } catch (err) {
        pushToast(
          'Unable to award coins to all students',
          err instanceof Error ? err.message : 'Verify student assignments and active activity.',
          'error'
        );
        return false;
      }
    },
    [currentUser, syncedStudentAssignments, activities, requestConfirm, pushToast]
  );

  // Admin Activity Settings Handlers
  const handleAddActivity = useCallback(
    async (payload: Omit<Activity, 'activityId' | 'lastUpdated'>) => {
      const confirmed = await requestConfirm({
        title: 'Confirm Add Activity',
        message: `Add "${payload.activityName}" (${payload.coinPoints} Coins) to the activities list?`,
        confirmLabel: 'Add Activity',
      });
      if (!confirmed) return;
      try {
        const newAct = await apiCreateActivity(payload);
        setActivities((prev) => [...prev, newAct]);
        pushToast('Activity Added', `${newAct.activityName} (${newAct.coinPoints} Coins)`);
      } catch (err) {
        pushToast('Add Failed', err instanceof Error ? err.message : 'Could not add activity.', 'error');
      }
    },
    [requestConfirm, pushToast]
  );

  const handleUpdateActivity = useCallback(
    async (updated: Activity) => {
      const confirmed = await requestConfirm({
        title: 'Confirm Update Activity',
        message: `Save changes to "${updated.activityName}" (${updated.coinPoints} Coins)?`,
        confirmLabel: 'Save Changes',
      });
      if (!confirmed) return;
      try {
        const saved = await apiUpdateActivity(updated);
        setActivities((prev) => prev.map((a) => (a.activityId === saved.activityId ? saved : a)));
        pushToast(
          'Activity Updated',
          `${saved.activityName} is now ${saved.coinPoints} Coins for future awards.`
        );
      } catch (err) {
        pushToast('Update Failed', err instanceof Error ? err.message : 'Could not update activity.', 'error');
      }
    },
    [requestConfirm, pushToast]
  );

  const handleToggleActivityStatus = useCallback(
    async (activityId: string) => {
      const target = activities.find((a) => a.activityId === activityId);
      const nextAction = target?.status === 'Active' ? 'Deactivate' : 'Activate';
      const confirmed = await requestConfirm({
        title: `Confirm ${nextAction} Activity`,
        message: `${nextAction} "${target?.activityName || activityId}"?`,
        confirmLabel: nextAction,
        tone: target?.status === 'Active' ? 'danger' : 'primary',
      });
      if (!confirmed) return;
      try {
        const saved = await apiToggleActivityStatus(activityId);
        setActivities((prev) => prev.map((a) => (a.activityId === saved.activityId ? saved : a)));
        pushToast(
          `${saved.activityName} ${saved.status === 'Active' ? 'Activated' : 'Deactivated'}`,
          saved.status === 'Active'
            ? 'Available in Mentor Give Coins form.'
            : 'Hidden from Mentor Give Coins form.',
          'info'
        );
      } catch (err) {
        pushToast('Toggle Failed', err instanceof Error ? err.message : 'Could not toggle status.', 'error');
      }
    },
    [activities, requestConfirm, pushToast]
  );

  const handleDeleteActivity = useCallback(
    async (activityId: string) => {
      const target = activities.find((a) => a.activityId === activityId);
      const confirmed = await requestConfirm({
        title: 'Confirm Delete Activity',
        message: `Are you sure you want to delete "${target?.activityName || activityId}"? This cannot be undone.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      });
      if (!confirmed) return;
      try {
        await apiDeleteActivity(activityId);
        setActivities((prev) => prev.filter((a) => a.activityId !== activityId));
        if (target) {
          pushToast('Activity Removed', `${target.activityName} deleted from settings.`, 'info');
        }
      } catch (err) {
        pushToast('Delete Failed', err instanceof Error ? err.message : 'Could not delete activity.', 'error');
      }
    },
    [activities, requestConfirm, pushToast]
  );

  const handleToggleTransactionStatus = useCallback(
    async (transactionId: string) => {
      const target = coinRecords.find((r) => r.transactionId === transactionId);
      const nextAction = target?.status === 'Approved' ? 'Cancel' : 'Approve';
      const confirmed = await requestConfirm({
        title: `Confirm ${nextAction} Transaction`,
        message: `${nextAction} transaction ${transactionId}${target ? ` for ${target.studentName} (+${target.coinPoints} Coins)` : ''}?`,
        confirmLabel: nextAction,
        tone: target?.status === 'Approved' ? 'danger' : 'primary',
      });
      if (!confirmed) return;
      try {
        const updated = await apiToggleTransactionStatus(transactionId);
        setCoinRecords((prev) =>
          prev.map((r) => (r.transactionId === updated.transactionId ? updated : r))
        );
        pushToast(
          `Transaction ${updated.status}`,
          `${updated.transactionId} (${updated.studentName}) · totals updated live.`,
          'info'
        );
      } catch (err) {
        pushToast('Update Failed', err instanceof Error ? err.message : 'Could not update record.', 'error');
      }
    },
    [coinRecords, requestConfirm, pushToast]
  );

  const handleAddStudentAssignment = useCallback(
    async (assignment: Omit<StudentAssignment, 'assignedDate'>) => {
      const confirmed = await requestConfirm({
        title: 'Confirm Assign Student',
        message: `Assign ${assignment.studentName} (${assignment.studentAdNo}) to ${assignment.className}?`,
        confirmLabel: 'Assign Student',
      });
      if (!confirmed) return;
      try {
        const { assignment: newAssign, user: newUser } = await apiCreateStudent(assignment);
        setStudentAssignments((prev) => [newAssign, ...prev]);
        setUsers((prev) => [...prev, newUser]);
        pushToast('Student Assigned', `${newAssign.studentName} (${newAssign.studentAdNo}) added.`);
      } catch (err) {
        pushToast(
          'Could Not Assign Student',
          err instanceof Error ? err.message : 'Verify admission number.',
          'error'
        );
      }
    },
    [requestConfirm, pushToast]
  );

  const handleUpdateMentorName = useCallback(
    async (mentorId: string, newFullName: string) => {
      const trimmed = newFullName.trim();
      if (!trimmed) return;
      const confirmed = await requestConfirm({
        title: 'Confirm Rename Mentor',
        message: `Update class mentor name to "${trimmed}" across the system?`,
        confirmLabel: 'Update Name',
      });
      if (!confirmed) return;
      try {
        const { fullName } = await apiUpdateMentorName(mentorId, trimmed);
        setUsers((prev) =>
          prev.map((u) =>
            u.role === 'Mentor' && (u.mentorId || u.userId) === mentorId
              ? { ...u, fullName }
              : u
          )
        );
        setCoinRecords((prev) =>
          prev.map((r) => (r.mentorId === mentorId ? { ...r, mentorName: fullName } : r))
        );
        pushToast('Mentor Name Updated', `Class mentor name changed to ${fullName}.`);
      } catch (err) {
        pushToast('Rename Failed', err instanceof Error ? err.message : 'Could not rename mentor.', 'error');
      }
    },
    [requestConfirm, pushToast]
  );

  const handleQuickGiveCoinsToStudent = useCallback((studentAdNo: string) => {
    setPreselectedStudentAdNo(studentAdNo);
    setActivePage('give-coins');
  }, []);

  const handleUpdateProfilePhoto = useCallback(
    async (photoDataUrl: string) => {
      if (!currentUser) return;
      const confirmed = await requestConfirm({
        title: 'Confirm Profile Photo Upload',
        message: 'Upload and save this new profile photo across the system?',
        confirmLabel: 'Upload Photo',
      });
      if (!confirmed) return;
      const { profileImageUrl } = await apiUploadAvatar(currentUser.userId, photoDataUrl);
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === currentUser.userId ? { ...u, profileImageUrl } : u
        )
      );
      if (currentUser.role === 'Student' && currentUser.studentAdNo) {
        setStudentAssignments((prev) =>
          prev.map((s) =>
            s.studentAdNo === currentUser.studentAdNo ? { ...s, profileImageUrl } : s
          )
        );
      }
      pushToast('Profile Photo Updated', 'Your new photo is now synced everywhere across the system.');
    },
    [currentUser, requestConfirm, pushToast]
  );

  const handleResetProfilePhoto = useCallback(async () => {
    if (!currentUser) return;
    const confirmed = await requestConfirm({
      title: 'Confirm Remove Photo',
      message: 'Remove your uploaded profile photo and restore the default avatar?',
      confirmLabel: 'Remove Photo',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      const { profileImageUrl } = await apiResetAvatar(currentUser.userId);
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === currentUser.userId ? { ...u, profileImageUrl } : u
        )
      );
      if (currentUser.role === 'Student' && currentUser.studentAdNo) {
        setStudentAssignments((prev) =>
          prev.map((s) =>
            s.studentAdNo === currentUser.studentAdNo ? { ...s, profileImageUrl } : s
          )
        );
      }
      pushToast('Photo Removed', 'Restored default profile avatar.', 'info');
    } catch (err) {
      pushToast('Remove Failed', err instanceof Error ? err.message : 'Could not remove photo.', 'error');
    }
  }, [currentUser, requestConfirm, pushToast]);

  const handleChangePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) return { ok: false, error: 'No active account found.' };
      const confirmed = await requestConfirm({
        title: 'Confirm Password Change',
        message: 'Are you sure you want to update your login password?',
        confirmLabel: 'Change Password',
      });
      if (!confirmed) return { ok: false, error: 'Password change cancelled.' };
      try {
        await apiUpdatePassword(currentUser.userId, currentPassword, newPassword);
        pushToast('Password Updated', 'Your new login password has been saved.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Password update failed.' };
      }
    },
    [currentUser, requestConfirm, pushToast]
  );

  const handleUpdateUsername = useCallback(
    async (newUsername: string): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) return { ok: false, error: 'No active account found.' };
      const confirmed = await requestConfirm({
        title: 'Confirm Username Change',
        message: `Change your username to @${newUsername.trim()}?`,
        confirmLabel: 'Update Username',
      });
      if (!confirmed) return { ok: false, error: 'Username change cancelled.' };
      try {
        const { username } = await apiUpdateUsername(currentUser.userId, newUsername);
        setUsers((prev) =>
          prev.map((u) => (u.userId === currentUser.userId ? { ...u, username } : u))
        );
        pushToast('Username Updated', `Your username is now @${username}.`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Username update failed.' };
      }
    },
    [currentUser, requestConfirm, pushToast]
  );

  const handleUpdateContact = useCallback(
    async (updates: { email?: string; phone?: string }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) return { ok: false, error: 'No active account found.' };
      const label = updates.email !== undefined && updates.phone === undefined
        ? 'email address'
        : updates.phone !== undefined && updates.email === undefined
          ? 'phone number'
          : 'contact details';
      const confirmed = await requestConfirm({
        title: 'Confirm Contact Update',
        message: `Save changes to your ${label}?`,
        confirmLabel: 'Save Changes',
      });
      if (!confirmed) return { ok: false, error: 'Contact update cancelled.' };
      try {
        const updated = await apiUpdateContact(currentUser.userId, updates);
        setUsers((prev) =>
          prev.map((u) =>
            u.userId === currentUser.userId
              ? {
                  ...u,
                  ...(updated.email !== undefined ? { email: updated.email } : {}),
                  ...(updated.phone !== undefined ? { phone: updated.phone } : {}),
                }
              : u
          )
        );
        pushToast(
          'Profile Updated',
          updates.email !== undefined && updates.phone === undefined
            ? `Email updated to ${updated.email}.`
            : updates.phone !== undefined && updates.email === undefined
              ? `Phone number updated to ${updated.phone}.`
              : 'Contact details updated.'
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Contact update failed.' };
      }
    },
    [currentUser, requestConfirm, pushToast]
  );

  // Navigation items by Role (Strictly matching Prompt + Attached Mockups)
  const navItems: NavItem[] = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Mentor') {
      return [
        { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: <Home className="w-4 h-4" /> },
        { id: 'give-coins', label: 'Give Coins', mobileLabel: 'Give Coins', icon: <Gift className="w-4 h-4" /> },
        { id: 'my-students', label: 'My Students', mobileLabel: 'Students', icon: <Users className="w-4 h-4" /> },
        { id: 'history', label: 'History', mobileLabel: 'History', icon: <History className="w-4 h-4" /> },
        { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
      ];
    }
    if (currentUser.role === 'Student') {
      return [
        { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: <Home className="w-4 h-4" /> },
        { id: 'my-history', label: 'My Coin History', mobileLabel: 'History', icon: <History className="w-4 h-4" /> },
        { id: 'leaderboard', label: 'Leaderboard', mobileLabel: 'Rank', icon: <Trophy className="w-4 h-4" /> },
        { id: 'profile', label: 'My Profile', mobileLabel: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
      ];
    }
    // Admin
    return [
      { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: <Home className="w-4 h-4" /> },
      {
        id: 'manage-activities',
        label: 'Manage Activities',
        mobileLabel: 'Activities',
        icon: <CalendarCheck2 className="w-4 h-4" />,
      },
      {
        id: 'all-transactions',
        label: 'All Transactions',
        mobileLabel: 'Ledger',
        icon: <ReceiptText className="w-4 h-4" />,
      },
      { id: 'students', label: 'Students', mobileLabel: 'Students', icon: <Users className="w-4 h-4" /> },
      { id: 'mentors', label: 'Mentors', mobileLabel: 'Mentors', icon: <UserCheck className="w-4 h-4" /> },
      { id: 'reports', label: 'Reports', mobileLabel: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: <Settings className="w-4 h-4" /> },
      { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: <UserIcon className="w-4 h-4" /> },
    ];
  }, [currentUser]);

  const mobileBottomItems = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'Student') return navItems.slice(0, 4);
    if (currentUser.role === 'Mentor') return navItems.slice(0, 4);
    return [navItems[0], navItems[1], navItems[2], navItems[5]].filter(Boolean);
  }, [currentUser, navItems]);

  const recentNotifications = useMemo(() => {
    if (!currentUser) return [];
    const approved = coinRecords.filter((r) => r.status === 'Approved');
    if (currentUser.role === 'Student') {
      const ad = currentUser.studentAdNo || currentUser.username;
      return approved.filter((r) => r.studentAdNo === ad).slice(0, 4);
    }
    if (currentUser.role === 'Mentor') {
      const mId = currentUser.mentorId || currentUser.userId;
      return approved.filter((r) => r.mentorId === mId).slice(0, 4);
    }
    return approved.slice(0, 4);
  }, [currentUser, coinRecords]);

  if (!currentUser) {
    return (
      <LoginView
        onLogin={async (role, identifier, password) => {
          try {
            const { user } = await apiLogin(role, identifier, password);
            await hydrateFromBackend();
            setCurrentUserId(user.userId);
            setActivePage('dashboard');
            pushToast(`Welcome back, ${user.fullName}!`, `Signed in as ${user.role}`);
            return { ok: true };
          } catch (err) {
            return {
              ok: false,
              error: err instanceof Error ? err.message : 'Invalid credentials.',
            };
          }
        }}
      />
    );
  }

  const handleNavigate = (page: string) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setNotificationsOpen(false);
  };

  const handleLogout = async () => {
    const confirmed = await requestConfirm({
      title: 'Confirm Sign Out',
      message: 'Are you sure you want to sign out of your account?',
      confirmLabel: 'Sign Out',
      tone: 'danger',
    });
    if (!confirmed) return;
    setSessionToken(null);
    setCurrentUserId(null);
    setActivePage('dashboard');
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Logo */}
      <div className="px-5 py-5 flex items-center justify-between border-b border-white/10">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="cursor-pointer focus:outline-none"
        >
          <MentorCoinLogo />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3.5 py-5 space-y-1.5 overflow-y-auto" aria-label="Main navigation">
        {navItems.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-blue-100/80 hover:text-white hover:bg-white/8'
              }`}
            >
              <span className="shrink-0">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Area: Student Campus Silhouette OR Mentor/Admin Logout */}
      {currentUser.role === 'Student' ? (
        <div className="mt-auto">
          <div className="px-3.5 pb-2">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-blue-100/80 hover:text-white hover:bg-white/8 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
          <div className="text-center text-[11px] font-medium italic text-blue-200/80 pb-2 tracking-wide">
            SOWING EFFORT HARVESTING EXCELLENCE
          </div>
          <CampusBuildingSilhouette variant="sidebar" className="w-full h-24 block" />
        </div>
      ) : (
        <div className="p-3.5 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-blue-100/85 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Fixed Navy Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 sidebar-gradient fixed inset-y-0 left-0 z-30 shadow-lg">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] sidebar-gradient h-full z-10 shadow-2xl flex flex-col">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-w-0 min-h-screen">
        {/* Top Bar (Responsive: Navy on mobile matching Image 1 iPhone; Crisp White on desktop) */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-[#101E44] lg:bg-white border-b border-white/10 lg:border-slate-200/80 px-4 lg:px-7 flex items-center justify-between gap-4">
          {/* Mobile Left: Brand Logo */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => handleNavigate('dashboard')}
              className="cursor-pointer"
            >
              <MentorCoinLogo compact />
            </button>
          </div>

          {/* Desktop Left: Active Portal Context */}
          <div className="hidden lg:flex items-center gap-2.5 min-w-0">
            <span className="text-sm font-bold text-[#172554] truncate">
              {systemSettings.institutionName}
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs font-semibold text-[#64748B] truncate">
              {currentUser.role === 'Admin'
                ? 'Super Admin Portal'
                : currentUser.role === 'Mentor'
                ? currentUser.menteeGroup || `Class ${currentUser.className || ''} Mentor`
                : `${currentUser.studentAdNo} · Class ${currentUser.className || ''}`}
            </span>
          </div>

          {/* Right Controls: Notification Bell + Profile Dropdown + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                  setUnreadNotifCount(0);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-full text-white lg:text-[#1E293B] hover:bg-white/10 lg:hover:bg-slate-100 transition cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#172554]">Recent Coin Updates</span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {recentNotifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#64748B]">
                        No recent coin updates yet.
                      </div>
                    ) : (
                      recentNotifications.map((rec) => (
                        <div key={rec.transactionId} className="px-4 py-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#172554] truncate">
                              {rec.studentName}
                            </span>
                            <span className="font-extrabold text-[#16A34A] tabular-nums shrink-0">
                              +{rec.coinPoints}
                            </span>
                          </div>
                          <div className="text-[#64748B] mt-0.5">
                            {rec.activityName} · {formatDisplayDate(rec.transactionDate)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Desktop User Profile Menu */}
            <div className="relative hidden lg:block">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                className="flex items-center gap-2.5 pl-3 border-l border-slate-200 cursor-pointer py-1"
              >
                <Avatar
                  preset={currentUser.profileImageUrl}
                  name={currentUser.fullName}
                  size="sm"
                />
                <div className="text-left leading-tight">
                  <div className="text-sm font-bold text-[#172554] whitespace-nowrap">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[11px] font-medium text-[#64748B]">
                    {currentUser.role === 'Admin'
                      ? 'Super Admin'
                      : currentUser.role === 'Student'
                      ? `${currentUser.studentAdNo} · ${currentUser.className || 'Student'}`
                      : currentUser.menteeGroup || 'Class Mentor'}
                  </div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => handleNavigate('profile')}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#1E293B] hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-[#64748B]" />
                    My Profile
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 transition cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 pb-24 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'profile' ? (
            <ProfileView
              currentUser={currentUser}
              users={users}
              coinRecords={coinRecords}
              studentAssignments={syncedStudentAssignments}
              onUpdateProfilePhoto={handleUpdateProfilePhoto}
              onResetProfilePhoto={handleResetProfilePhoto}
              onChangePassword={handleChangePassword}
              onUpdateUsername={handleUpdateUsername}
              onUpdateContact={handleUpdateContact}
            />
          ) : currentUser.role === 'Mentor' ? (
            <MentorViews
              activePage={activePage}
              onNavigate={handleNavigate}
              currentUser={currentUser}
              users={users}
              coinRecords={coinRecords}
              studentAssignments={syncedStudentAssignments}
              activities={activities}
              onAwardCoins={handleAwardCoins}
              onAwardCoinsToAll={handleAwardCoinsToAll}
              preselectedStudentAdNo={preselectedStudentAdNo}
              onClearPreselectedStudent={() => setPreselectedStudentAdNo(null)}
              onQuickGiveCoinsToStudent={handleQuickGiveCoinsToStudent}
            />
          ) : currentUser.role === 'Student' ? (
            <StudentViews
              activePage={activePage}
              onNavigate={handleNavigate}
              currentUser={currentUser}
              users={users}
              coinRecords={coinRecords}
              studentAssignments={syncedStudentAssignments}
              activities={activities}
            />
          ) : (
            <AdminViews
              activePage={activePage}
              onNavigate={handleNavigate}
              users={users}
              coinRecords={coinRecords}
              studentAssignments={syncedStudentAssignments}
              activities={activities}
              systemSettings={systemSettings}
              onAddActivity={handleAddActivity}
              onUpdateActivity={handleUpdateActivity}
              onToggleActivityStatus={handleToggleActivityStatus}
              onDeleteActivity={handleDeleteActivity}
              onToggleTransactionStatus={handleToggleTransactionStatus}
              onAddStudentAssignment={handleAddStudentAssignment}
              onUpdateMentorName={handleUpdateMentorName}
              onConfirmAction={requestConfirm}
              onUpdateSystemSettings={async (next) => {
                const confirmed = await requestConfirm({
                  title: 'Confirm Save Settings',
                  message: 'Save these updated institution and coin system settings?',
                  confirmLabel: 'Save Settings',
                });
                if (!confirmed) return;
                try {
                  const saved = await apiUpdateSettings(next);
                  setSystemSettings(saved);
                  pushToast('Settings Saved', 'System preferences updated successfully.');
                } catch (err) {
                  pushToast(
                    'Save Failed',
                    err instanceof Error ? err.message : 'Could not save settings.',
                    'error'
                  );
                }
              }}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Bar (matching Image 1 iPhone layout) */}
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-2 h-16 grid grid-cols-4 items-center shadow-[0_-2px_10px_rgba(15,23,42,0.05)]"
        >
          {mobileBottomItems.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg transition cursor-pointer ${
                  active ? 'text-[#2563EB]' : 'text-[#64748B]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-semibold leading-none">
                  {item.mobileLabel || item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Live Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#172554] text-white rounded-xl shadow-lg border border-white/10 px-4 py-3.5 flex items-start gap-3"
          >
            <span
              className={`mt-0.5 shrink-0 ${
                toast.type === 'error'
                  ? 'text-red-400'
                  : toast.type === 'info'
                  ? 'text-blue-300'
                  : 'text-[#4ADE80]'
              }`}
            >
              {toast.type === 'info' ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold leading-snug">{toast.title}</div>
              {toast.description && (
                <div className="text-xs text-blue-100/80 mt-0.5">{toast.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              aria-label="Dismiss notification"
              className="text-blue-200/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Global Action Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Confirm Action'}
        message={confirmState?.message || 'Are you sure you want to continue?'}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        tone={confirmState?.tone}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
    </div>
  );
}
