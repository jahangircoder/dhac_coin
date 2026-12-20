import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AtSign,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Pencil,
  Phone,
  Shield,
  Trash2,
  Trophy,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { CoinRecord, StudentAssignment, User } from '../../types';
import {
  buildMentorStats,
  buildStudentLeaderboard,
  formatDisplayDate,
  getStudentActivitiesCount,
  getStudentTotalCoins,
} from '../../utils/calculations';
import { Avatar } from '../ui/Illustrations';

function compressImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileView({
  currentUser,
  users,
  coinRecords,
  studentAssignments,
  onUpdateProfilePhoto,
  onResetProfilePhoto,
  onChangePassword,
  onUpdateUsername,
  onUpdateContact,
}: {
  currentUser: User;
  users: User[];
  coinRecords: CoinRecord[];
  studentAssignments: StudentAssignment[];
  onUpdateProfilePhoto: (photoDataUrl: string) => Promise<void> | void;
  onResetProfilePhoto: () => Promise<void> | void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onUpdateUsername: (
    newUsername: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onUpdateContact: (updates: {
    email?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [usernameInput, setUsernameInput] = useState(currentUser.username);
  const [usernameError, setUsernameError] = useState('');
  const [usernameSuccess, setUsernameSuccess] = useState('');
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [emailInput, setEmailInput] = useState(currentUser.email);
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState(currentUser.phone);
  const [phoneError, setPhoneError] = useState('');
  const [phoneSuccess, setPhoneSuccess] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    setIsEditingUsername(false);
    setUsernameInput(currentUser.username);
    setUsernameError('');
    setUsernameSuccess('');
    setIsEditingEmail(false);
    setEmailInput(currentUser.email);
    setEmailError('');
    setEmailSuccess('');
    setIsEditingPhone(false);
    setPhoneInput(currentUser.phone);
    setPhoneError('');
    setPhoneSuccess('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.userId]);

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError('');
    setUsernameSuccess('');
    const trimmed = usernameInput.trim();
    if (trimmed === currentUser.username) {
      setIsEditingUsername(false);
      return;
    }
    const result = await onUpdateUsername(trimmed);
    if (!result.ok) {
      setUsernameError(result.error || 'Could not update username.');
      return;
    }
    setIsEditingUsername(false);
    setUsernameSuccess(`Username updated to @${trimmed}. You can use it the next time you sign in.`);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');
    const trimmed = emailInput.trim();
    if (trimmed === currentUser.email) {
      setIsEditingEmail(false);
      return;
    }
    const result = await onUpdateContact({ email: trimmed });
    if (!result.ok) {
      setEmailError(result.error || 'Could not update email address.');
      return;
    }
    setIsEditingEmail(false);
    setEmailSuccess(`Email address updated to ${trimmed}.`);
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    setPhoneSuccess('');
    const trimmed = phoneInput.trim();
    if (trimmed === currentUser.phone) {
      setIsEditingPhone(false);
      return;
    }
    const result = await onUpdateContact({ phone: trimmed });
    if (!result.ok) {
      setPhoneError(result.error || 'Could not update phone number.');
      return;
    }
    setIsEditingPhone(false);
    setPhoneSuccess(`Phone number updated to ${trimmed}.`);
  };

  const studentAdNo = currentUser.studentAdNo || currentUser.username;
  const mentorId = currentUser.mentorId || currentUser.userId;
  const hasCustomPhoto =
    currentUser.profileImageUrl.startsWith('data:image/') ||
    currentUser.profileImageUrl.startsWith('/uploads/') ||
    currentUser.profileImageUrl.startsWith('https://') ||
    currentUser.profileImageUrl.startsWith('http://');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('New password must be different from your current password.');
      return;
    }

    const result = await onChangePassword(currentPassword, newPassword);
    if (!result.ok) {
      setPasswordError(result.error || 'Could not update password.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordSuccess('Password updated successfully. Use your new password next time you sign in.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image must be smaller than 5 MB.');
      return;
    }
    try {
      setUploadError('');
      setUploadingPhoto(true);
      const dataUrl = await compressImageToDataUrl(file);
      await onUpdateProfilePhoto(dataUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not process the selected photo. Please try another image.'
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const assignedMentor = useMemo(() => {
    if (currentUser.role !== 'Student' || !currentUser.mentorId) return null;
    return users.find((u) => (u.mentorId || u.userId) === currentUser.mentorId) || null;
  }, [currentUser, users]);

  const studentSummary = useMemo(() => {
    if (currentUser.role !== 'Student') return null;
    const leaderboard = buildStudentLeaderboard(studentAssignments, coinRecords);
    const entry = leaderboard.find((e) => e.studentAdNo === studentAdNo);
    return {
      totalCoins: getStudentTotalCoins(coinRecords, studentAdNo),
      activities: getStudentActivitiesCount(coinRecords, studentAdNo),
      rank: entry?.rank ?? 1,
    };
  }, [currentUser.role, studentAssignments, coinRecords, studentAdNo]);

  const mentorSummary = useMemo(() => {
    if (currentUser.role !== 'Mentor') return null;
    const stats = buildMentorStats(users, studentAssignments, coinRecords);
    return stats.find((m) => m.mentorId === mentorId) || null;
  }, [currentUser.role, users, studentAssignments, coinRecords, mentorId]);

  const adminTotalCoins = useMemo(
    () =>
      coinRecords
        .filter((r) => r.status === 'Approved')
        .reduce((sum, r) => sum + r.coinPoints, 0),
    [coinRecords]
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#172554] tracking-tight">My Profile</h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          Account details and live summary synchronized with the Sanabil system.
        </p>
      </div>

      {/* Profile Header Card */}
      <div className="card-surface overflow-hidden">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative group shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Upload profile photo"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative block rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] cursor-pointer"
                  title="Click to upload photo"
                >
                  <Avatar
                    preset={currentUser.profileImageUrl}
                    name={currentUser.fullName}
                    size="xl"
                    className="ring-4 ring-slate-100 shadow-sm"
                  />
                  <span className="absolute inset-0 rounded-full bg-[#172554]/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-5 h-5" />
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#2563EB] text-white border-2 border-white shadow-sm flex items-center justify-center">
                    <Camera className="w-3.5 h-3.5" />
                  </span>
                </button>
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#172554]">{currentUser.fullName}</h2>
                <p className="text-sm text-[#64748B]">
                  {currentUser.role === 'Student' && currentUser.className
                    ? `Mentee · Class ${currentUser.className} · ${
                        currentUser.menteeGroup || `${currentUser.className} Mentee Group`
                      }`
                    : currentUser.role === 'Mentor' && currentUser.className
                    ? `Class ${currentUser.className} Mentor · ${
                        currentUser.menteeGroup || `${currentUser.className} Mentee Group`
                      }`
                    : `${currentUser.role}${currentUser.department ? ` · ${currentUser.department}` : ''}`}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] text-xs font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingPhoto
                      ? 'Uploading...'
                      : hasCustomPhoto
                      ? 'Change Photo'
                      : 'Upload Photo'}
                  </button>
                  {hasCustomPhoto && (
                    <button
                      type="button"
                      onClick={onResetProfilePhoto}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#64748B] hover:text-red-600 hover:bg-red-50 transition cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                {uploadError && (
                  <p className="text-xs font-medium text-red-600 mt-1.5" role="alert">
                    {uploadError}
                  </p>
                )}
              </div>
            </div>
            <div className="text-xs font-semibold text-[#16A34A] self-start sm:self-center">
              Account Status: {currentUser.accountStatus}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-100 text-sm">
            {/* Editable Username (Available for All Roles) */}
            <div className="sm:col-span-2 rounded-xl bg-slate-50/90 border border-slate-200/80 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <AtSign className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#64748B]">Username</div>
                    {!isEditingUsername ? (
                      <div className="font-semibold font-mono text-[#172554] truncate">
                        @{currentUser.username}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleUsernameSubmit}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 mt-1"
                      >
                        <input
                          type="text"
                          value={usernameInput}
                          onChange={(e) => {
                            setUsernameInput(e.target.value);
                            setUsernameError('');
                            setUsernameSuccess('');
                          }}
                          autoFocus
                          maxLength={30}
                          placeholder="Enter new username"
                          aria-label="New username"
                          className="w-full sm:max-w-xs px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg text-[#172554] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingUsername(false);
                              setUsernameInput(currentUser.username);
                              setUsernameError('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#64748B] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>

                {!isEditingUsername && (
                  <button
                    type="button"
                    onClick={() => {
                      setUsernameInput(currentUser.username);
                      setUsernameError('');
                      setUsernameSuccess('');
                      setIsEditingUsername(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-[#172554] hover:text-[#2563EB] text-xs font-semibold transition cursor-pointer whitespace-nowrap self-start sm:self-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Username
                  </button>
                )}
              </div>

              {usernameError && (
                <p className="text-xs font-semibold text-red-600 mt-2" role="alert">
                  {usernameError}
                </p>
              )}
              {usernameSuccess && (
                <p
                  className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5 mt-2"
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{usernameSuccess}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs text-[#64748B]">
                  {currentUser.role === 'Student' ? 'Admission Number' : 'User ID'}
                </div>
                <div className="font-semibold font-mono text-[#172554]">
                  {currentUser.role === 'Student'
                    ? `${studentAdNo} (${currentUser.userId})`
                    : currentUser.userId}
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#64748B]">Email Address</div>
                    {!isEditingEmail ? (
                      <div className="font-semibold text-[#172554] truncate">
                        {currentUser.email}
                      </div>
                    ) : (
                      <form
                        onSubmit={handleEmailSubmit}
                        className="mt-1 flex flex-col sm:flex-row sm:items-center gap-2"
                      >
                        <input
                          type="email"
                          value={emailInput}
                          onChange={(e) => {
                            setEmailInput(e.target.value);
                            setEmailError('');
                            setEmailSuccess('');
                          }}
                          autoFocus
                          placeholder="Enter email address"
                          aria-label="New email address"
                          className="w-full sm:max-w-xs px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-[#172554] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingEmail(false);
                              setEmailInput(currentUser.email);
                              setEmailError('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#64748B] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>

                {!isEditingEmail && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailInput(currentUser.email);
                      setEmailError('');
                      setEmailSuccess('');
                      setIsEditingEmail(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-[#172554] hover:text-[#2563EB] text-xs font-semibold transition cursor-pointer whitespace-nowrap self-start sm:self-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Email
                  </button>
                )}
              </div>

              {emailError && (
                <p className="text-xs font-semibold text-red-600 mt-2" role="alert">
                  {emailError}
                </p>
              )}
              {emailSuccess && (
                <p
                  className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5 mt-2"
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{emailSuccess}</span>
                </p>
              )}
            </div>

            <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#64748B]">Phone</div>
                    {!isEditingPhone ? (
                      <div className="font-semibold text-[#172554] tabular-nums">
                        {currentUser.phone}
                      </div>
                    ) : (
                      <form
                        onSubmit={handlePhoneSubmit}
                        className="mt-1 flex flex-col sm:flex-row sm:items-center gap-2"
                      >
                        <input
                          type="tel"
                          value={phoneInput}
                          onChange={(e) => {
                            setPhoneInput(e.target.value);
                            setPhoneError('');
                            setPhoneSuccess('');
                          }}
                          autoFocus
                          placeholder="Enter phone number"
                          aria-label="New phone number"
                          className="w-full sm:max-w-xs px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-[#172554] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditingPhone(false);
                              setPhoneInput(currentUser.phone);
                              setPhoneError('');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[#64748B] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                          >
                            <X className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>

                {!isEditingPhone && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneInput(currentUser.phone);
                      setPhoneError('');
                      setPhoneSuccess('');
                      setIsEditingPhone(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#2563EB] hover:bg-[#EFF6FF] text-[#172554] hover:text-[#2563EB] text-xs font-semibold transition cursor-pointer whitespace-nowrap self-start sm:self-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit Phone
                  </button>
                )}
              </div>

              {phoneError && (
                <p className="text-xs font-semibold text-red-600 mt-2" role="alert">
                  {phoneError}
                </p>
              )}
              {phoneSuccess && (
                <p
                  className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5 mt-2"
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{phoneSuccess}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs text-[#64748B]">Member Since</div>
                <div className="font-semibold text-[#172554]">
                  {formatDisplayDate(currentUser.createdDate)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Role-specific Live Summary */}
      {currentUser.role === 'Student' && studentSummary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card-surface p-5">
              <div className="text-xs font-semibold text-[#64748B]">Total Coins Earned</div>
              <div className="text-2xl font-extrabold text-[#172554] mt-1 tabular-nums">
                {studentSummary.totalCoins.toLocaleString()} Coins
              </div>
            </div>
            <div className="card-surface p-5">
              <div className="text-xs font-semibold text-[#64748B]">Current Leaderboard Rank</div>
              <div className="text-2xl font-extrabold text-[#2563EB] mt-1 tabular-nums">
                #{studentSummary.rank}
              </div>
            </div>
            <div className="card-surface p-5">
              <div className="text-xs font-semibold text-[#64748B]">Assigned Class Mentor</div>
              <div className="flex items-center gap-2.5 mt-1.5 min-w-0">
                <Avatar
                  preset={assignedMentor?.profileImageUrl || 'avatar-tareq'}
                  name={assignedMentor?.fullName || currentUser.mentorId || 'Mentor'}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#172554] truncate">
                    {assignedMentor?.fullName || currentUser.mentorId}
                  </div>
                  {currentUser.menteeGroup && (
                    <div className="text-xs font-medium text-[#2563EB] truncate">
                      {currentUser.menteeGroup}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
      )}

      {currentUser.role === 'Mentor' && mentorSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-surface p-5 flex items-center gap-3">
            <Users className="w-8 h-8 text-[#2563EB]" />
            <div>
              <div className="text-xs font-semibold text-[#64748B]">
                Assigned Mentees ({currentUser.className || 'Group'})
              </div>
              <div className="text-2xl font-extrabold text-[#172554] tabular-nums">
                {mentorSummary.assignedStudentsCount}
              </div>
            </div>
          </div>
          <div className="card-surface p-5 flex items-center gap-3">
            <Trophy className="w-8 h-8 text-[#EAB308]" />
            <div>
              <div className="text-xs font-semibold text-[#64748B]">Total Coins Awarded</div>
              <div className="text-2xl font-extrabold text-[#172554] tabular-nums">
                {mentorSummary.totalCoinsGiven.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="card-surface p-5">
            <div className="text-xs font-semibold text-[#64748B]">Mentor Ranking</div>
            <div className="text-2xl font-extrabold text-[#16A34A] mt-1 tabular-nums">
              #{mentorSummary.rank}
            </div>
          </div>
        </div>
      )}

      {currentUser.role === 'Admin' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-surface p-5">
            <div className="text-xs font-semibold text-[#64748B]">System Total Students</div>
            <div className="text-2xl font-extrabold text-[#172554] mt-1 tabular-nums">
              {studentAssignments.length}
            </div>
          </div>
          <div className="card-surface p-5">
            <div className="text-xs font-semibold text-[#64748B]">System Coins Awarded</div>
            <div className="text-2xl font-extrabold text-[#2563EB] mt-1 tabular-nums">
              {adminTotalCoins.toLocaleString()}
            </div>
          </div>
          <div className="card-surface p-5">
            <div className="text-xs font-semibold text-[#64748B]">Total Transactions</div>
            <div className="text-2xl font-extrabold text-[#16A34A] mt-1 tabular-nums">
              {coinRecords.length}
            </div>
          </div>
        </div>
      )}

      {/* Account Password Change Card (All Roles: Student, Mentor, Super Admin) */}
      <div className="card-surface p-6">
        <div className="flex items-center gap-3 mb-5">
          <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-[#172554]">Change Password</h3>
            <p className="text-xs text-[#64748B]">
              {currentUser.role === 'Student'
                ? `Update the password you use to log in with your Admission Number (${studentAdNo}).`
                : `Update the password you use to sign in as @${currentUser.username}.`}
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="profile-current-password"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="profile-current-password"
                  type={showCurrentPw ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError('');
                    setPasswordSuccess('');
                  }}
                  placeholder="Enter current password"
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw((v) => !v)}
                  aria-label={showCurrentPw ? 'Hide current password' : 'Show current password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172554] p-1 cursor-pointer"
                >
                  {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-new-password"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="profile-new-password"
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError('');
                    setPasswordSuccess('');
                  }}
                  placeholder="At least 6 characters"
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172554] p-1 cursor-pointer"
                >
                  {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-confirm-password"
                className="block text-xs font-semibold text-[#1E293B] mb-1.5"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="profile-confirm-password"
                  type={showConfirmPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError('');
                    setPasswordSuccess('');
                  }}
                  placeholder="Re-enter new password"
                  className="w-full pl-3 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPw((v) => !v)}
                  aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172554] p-1 cursor-pointer"
                >
                  {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {passwordError && (
            <p className="text-xs font-semibold text-red-600" role="alert">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="text-xs font-semibold text-[#16A34A] flex items-center gap-1.5" role="status">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{passwordSuccess}</span>
            </p>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-xs transition cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-4 h-4" />
              Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
