import fs from 'fs';
import path from 'path';
import {
  INITIAL_ACTIVITIES,
  INITIAL_STUDENT_ASSIGNMENTS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_USERS,
} from '../src/data/mockDatabase';
import type {
  Activity,
  ActivityCategory,
  ActivityIconType,
  CoinRecord,
  StudentAssignment,
  SystemSettings,
  User,
  UserRole,
} from '../src/types';
import { hashPassword, PublicUser, sanitizeUser, verifyPassword } from './auth';
import { getAvatarBucketName, getSupabaseAdminClient } from './supabaseClient';

export interface BootstrapPayload {
  storageMode: 'supabase' | 'local';
  users: PublicUser[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
  coinRecords: CoinRecord[];
  systemSettings: SystemSettings;
}

interface InternalUserRecord extends User {
  passwordHash: string;
}

interface LocalStoreState {
  users: InternalUserRecord[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
  coinRecords: CoinRecord[];
  systemSettings: SystemSettings;
}

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads', 'avatars');
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function ensureLocalUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_ROOT)) {
    fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
  }
}

function buildInitialLocalState(): LocalStoreState {
  // Reuse a single scrypt hash for identical initial passwords so startup stays instant
  const defaultPasswordHash = hashPassword('password123');
  return {
    users: INITIAL_USERS.map((u) => {
      const pw = u.password || 'password123';
      return {
        ...u,
        passwordHash: pw === 'password123' ? defaultPasswordHash : hashPassword(pw),
      };
    }),
    studentAssignments: INITIAL_STUDENT_ASSIGNMENTS.map((s) => ({ ...s })),
    activities: INITIAL_ACTIVITIES.map((a) => ({ ...a })),
    coinRecords: [],
    systemSettings: { ...INITIAL_SYSTEM_SETTINGS },
  };
}

let localState: LocalStoreState = buildInitialLocalState();

// ============================================================================
// Avatar Data URI Validation (Strict MIME + Magic Byte Check)
// ============================================================================

interface ValidatedImage {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  ext: 'jpg' | 'png' | 'webp';
}

function parseAndValidateAvatarDataUrl(dataUrl: string): ValidatedImage {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
    dataUrl.trim()
  );
  if (!match) {
    throw new Error('Only JPEG, PNG, and WebP profile images are supported.');
  }
  const declared = match[1].toLowerCase();
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');

  if (buffer.length === 0 || buffer.length > MAX_AVATAR_BYTES) {
    throw new Error('Profile image must be smaller than 5 MB.');
  }

  // Verify actual magic bytes to prevent spoofed content types
  const isJpeg =
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (isJpeg && (declared === 'image/jpeg' || declared === 'image/jpg')) {
    return { buffer, mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (isPng && declared === 'image/png') {
    return { buffer, mimeType: 'image/png', ext: 'png' };
  }
  if (isWebp && declared === 'image/webp') {
    return { buffer, mimeType: 'image/webp', ext: 'webp' };
  }

  throw new Error('Invalid image file content.');
}

// ============================================================================
// Supabase Row Mappers (snake_case <-> camelCase)
// ============================================================================

function mapProfileRow(row: Record<string, unknown>): PublicUser {
  return {
    userId: String(row.user_id),
    fullName: String(row.full_name),
    username: String(row.username),
    role: row.role as UserRole,
    mentorId: row.mentor_id ? String(row.mentor_id) : undefined,
    studentAdNo: row.student_ad_no ? String(row.student_ad_no) : undefined,
    accountStatus: (row.account_status as 'Active' | 'Inactive') || 'Active',
    profileImageUrl: String(row.profile_image_url || 'avatar-omar'),
    createdDate: String(row.created_date || ''),
    email: String(row.email || ''),
    phone: String(row.phone || ''),
    department: row.department ? String(row.department) : undefined,
    className: row.class_name ? String(row.class_name) : undefined,
    section: row.section ? String(row.section) : undefined,
    menteeGroup: row.mentee_group ? String(row.mentee_group) : undefined,
  };
}

function mapAssignmentRow(row: Record<string, unknown>): StudentAssignment {
  return {
    mentorId: String(row.mentor_id),
    studentAdNo: String(row.student_ad_no),
    studentName: String(row.student_name),
    className: String(row.class_name),
    section: String(row.section || 'Main'),
    menteeGroup: row.mentee_group ? String(row.mentee_group) : undefined,
    profileImageUrl: String(row.profile_image_url || 'avatar-omar'),
    assignedDate: String(row.assigned_date || ''),
    studentStatus: (row.student_status as 'Active' | 'Inactive') || 'Active',
  };
}

function mapActivityRow(row: Record<string, unknown>): Activity {
  return {
    activityId: String(row.activity_id),
    activityName: String(row.activity_name),
    category: row.category as ActivityCategory,
    coinPoints: Number(row.coin_points),
    description: String(row.description || ''),
    status: (row.status as 'Active' | 'Inactive') || 'Active',
    lastUpdated: String(row.last_updated || ''),
    iconType: (row.icon_type as ActivityIconType) || 'essay',
  };
}

function mapCoinRecordRow(row: Record<string, unknown>): CoinRecord {
  return {
    transactionId: String(row.transaction_id),
    transactionDate: String(row.transaction_date),
    transactionTime: String(row.transaction_time),
    mentorId: String(row.mentor_id),
    mentorName: String(row.mentor_name),
    studentAdNo: String(row.student_ad_no),
    studentName: String(row.student_name),
    activityId: String(row.activity_id),
    activityName: String(row.activity_name),
    coinPoints: Number(row.coin_points),
    remarks: String(row.remarks || ''),
    status: (row.status as 'Approved' | 'Cancelled') || 'Approved',
  };
}

function mapSettingsRow(row: Record<string, unknown> | null): SystemSettings {
  if (!row) return { ...INITIAL_SYSTEM_SETTINGS };
  return {
    institutionName: String(row.institution_name || INITIAL_SYSTEM_SETTINGS.institutionName),
    academicYear: String(row.academic_year || INITIAL_SYSTEM_SETTINGS.academicYear),
    coinLabel: String(row.coin_label || INITIAL_SYSTEM_SETTINGS.coinLabel),
    allowStudentLeaderboard: Boolean(
      row.allow_student_leaderboard ?? INITIAL_SYSTEM_SETTINGS.allowStudentLeaderboard
    ),
  };
}

// ============================================================================
// Repository Operations (Auto-routes to Supabase when configured, else Local)
// ============================================================================

export async function getBootstrapData(): Promise<BootstrapPayload> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const [profilesRes, assignmentsRes, activitiesRes, recordsRes, settingsRes] =
      await Promise.all([
        sb.from('profiles').select('*').order('user_id', { ascending: true }),
        sb.from('student_assignments').select('*').order('student_ad_no', { ascending: true }),
        sb.from('activities').select('*').order('activity_id', { ascending: true }),
        sb
          .from('coin_records')
          .select('*')
          .order('transaction_date', { ascending: false })
          .order('transaction_time', { ascending: false }),
        sb.from('system_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

    if (profilesRes.error) throw new Error(profilesRes.error.message);
    if (assignmentsRes.error) throw new Error(assignmentsRes.error.message);
    if (activitiesRes.error) throw new Error(activitiesRes.error.message);
    if (recordsRes.error) throw new Error(recordsRes.error.message);

    const users = (profilesRes.data || []).map((r) => mapProfileRow(r as Record<string, unknown>));
    // Guarantee every assignment reflects the latest profile_image_url from profiles
    const photoByAdNo = new Map<string, string>();
    users.forEach((u) => {
      if (u.studentAdNo) photoByAdNo.set(u.studentAdNo, u.profileImageUrl);
    });

    const studentAssignments = (assignmentsRes.data || []).map((r) => {
      const mapped = mapAssignmentRow(r as Record<string, unknown>);
      return {
        ...mapped,
        profileImageUrl: photoByAdNo.get(mapped.studentAdNo) || mapped.profileImageUrl,
      };
    });

    return {
      storageMode: 'supabase',
      users,
      studentAssignments,
      activities: (activitiesRes.data || []).map((r) =>
        mapActivityRow(r as Record<string, unknown>)
      ),
      coinRecords: (recordsRes.data || []).map((r) =>
        mapCoinRecordRow(r as Record<string, unknown>)
      ),
      systemSettings: mapSettingsRow((settingsRes.data as Record<string, unknown>) || null),
    };
  }

  // Local fallback mode: sync assignment photos directly from users
  const photoByAdNo = new Map<string, string>();
  localState.users.forEach((u) => {
    if (u.studentAdNo) photoByAdNo.set(u.studentAdNo, u.profileImageUrl);
  });

  return {
    storageMode: 'local',
    users: localState.users.map((u) => sanitizeUser(u)),
    studentAssignments: localState.studentAssignments.map((s) => ({
      ...s,
      profileImageUrl: photoByAdNo.get(s.studentAdNo) || s.profileImageUrl,
    })),
    activities: localState.activities.map((a) => ({ ...a })),
    coinRecords: localState.coinRecords.map((r) => ({ ...r })),
    systemSettings: { ...localState.systemSettings },
  };
}

export async function authenticateUser(
  role: UserRole,
  identifier: string,
  password: string
): Promise<PublicUser | null> {
  const idTrim = identifier.trim().toLowerCase();
  const normalizedAd = idTrim.startsWith('ad') ? idTrim : `ad${idTrim}`;

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb.from('profiles').select('*').eq('role', role);
    if (error || !data) return null;
    const matched = data.find((row) => {
      const uname = String(row.username || '').toLowerCase();
      const adNo = String(row.student_ad_no || '').toLowerCase();
      return uname === idTrim || adNo === idTrim || adNo === normalizedAd;
    });
    if (!matched) return null;
    if (matched.account_status !== 'Active') return null;
    if (!verifyPassword(password, String(matched.password_hash || ''))) return null;
    return mapProfileRow(matched as Record<string, unknown>);
  }

  const matched = localState.users.find((u) => {
    if (u.role !== role || u.accountStatus !== 'Active') return false;
    const matchesUsername = u.username.toLowerCase() === idTrim;
    const matchesAdNo =
      u.studentAdNo?.toLowerCase() === idTrim || u.studentAdNo?.toLowerCase() === normalizedAd;
    return (matchesUsername || matchesAdNo) && verifyPassword(password, u.passwordHash);
  });

  return matched ? sanitizeUser(matched) : null;
}

export async function uploadUserAvatar(
  userId: string,
  photoDataUrl: string
): Promise<{ profileImageUrl: string }> {
  const { buffer, mimeType, ext } = parseAndValidateAvatarDataUrl(photoDataUrl);
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) throw new Error('Invalid user identifier.');

  const sb = getSupabaseAdminClient();
  if (sb) {
    const bucket = getAvatarBucketName();
    const objectPath = `${safeId}/avatar-${Date.now()}.${ext}`;

    const uploadRes = await sb.storage.from(bucket).upload(objectPath, buffer, {
      contentType: mimeType,
      upsert: true,
      cacheControl: '3600',
    });
    if (uploadRes.error) {
      throw new Error(`Avatar upload failed: ${uploadRes.error.message}`);
    }

    const { data: publicUrlData } = sb.storage.from(bucket).getPublicUrl(objectPath);
    const publicUrl = publicUrlData.publicUrl;

    const { data: updatedProfile, error: updateErr } = await sb
      .from('profiles')
      .update({ profile_image_url: publicUrl })
      .eq('user_id', userId)
      .select('student_ad_no')
      .single();

    if (updateErr) throw new Error(updateErr.message);

    // Also update student_assignments explicitly (belt-and-suspenders alongside DB trigger)
    if (updatedProfile?.student_ad_no) {
      await sb
        .from('student_assignments')
        .update({ profile_image_url: publicUrl })
        .eq('student_ad_no', updatedProfile.student_ad_no);
    }

    return { profileImageUrl: publicUrl };
  }

  // Local Node.js file storage with strict path confinement
  ensureLocalUploadsDir();
  const fileName = `${safeId}-${Date.now()}.${ext}`;
  const targetPath = path.resolve(UPLOADS_ROOT, fileName);
  if (!targetPath.startsWith(UPLOADS_ROOT + path.sep)) {
    throw new Error('Invalid avatar storage path.');
  }
  fs.writeFileSync(targetPath, buffer);
  const publicUrl = `/uploads/avatars/${fileName}`;

  const targetUser = localState.users.find((u) => u.userId === userId);
  if (!targetUser) throw new Error('User not found.');
  targetUser.profileImageUrl = publicUrl;
  if (targetUser.studentAdNo) {
    localState.studentAssignments = localState.studentAssignments.map((s) =>
      s.studentAdNo === targetUser.studentAdNo ? { ...s, profileImageUrl: publicUrl } : s
    );
  }

  return { profileImageUrl: publicUrl };
}

export async function resetUserAvatar(userId: string): Promise<{ profileImageUrl: string }> {
  const defaultPreset =
    INITIAL_USERS.find((u) => u.userId === userId)?.profileImageUrl || 'avatar-omar';

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data: updatedProfile, error } = await sb
      .from('profiles')
      .update({ profile_image_url: defaultPreset })
      .eq('user_id', userId)
      .select('student_ad_no')
      .single();
    if (error) throw new Error(error.message);
    if (updatedProfile?.student_ad_no) {
      await sb
        .from('student_assignments')
        .update({ profile_image_url: defaultPreset })
        .eq('student_ad_no', updatedProfile.student_ad_no);
    }
    return { profileImageUrl: defaultPreset };
  }

  const targetUser = localState.users.find((u) => u.userId === userId);
  if (!targetUser) throw new Error('User not found.');
  targetUser.profileImageUrl = defaultPreset;
  if (targetUser.studentAdNo) {
    localState.studentAssignments = localState.studentAssignments.map((s) =>
      s.studentAdNo === targetUser.studentAdNo ? { ...s, profileImageUrl: defaultPreset } : s
    );
  }
  return { profileImageUrl: defaultPreset };
}

export async function updateUsername(
  userId: string,
  newUsername: string
): Promise<{ ok: boolean; error?: string; username?: string }> {
  const trimmed = newUsername.trim();
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { ok: false, error: 'Username must be between 3 and 30 characters.' };
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return {
      ok: false,
      error: 'Username may only contain letters, numbers, dots, underscores, or hyphens.',
    };
  }
  const lower = trimmed.toLowerCase();

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data: allProfiles, error: fetchErr } = await sb
      .from('profiles')
      .select('user_id, username, student_ad_no');
    if (fetchErr) return { ok: false, error: fetchErr.message };

    const duplicate = (allProfiles || []).some(
      (u) =>
        u.user_id !== userId &&
        (String(u.username || '').toLowerCase() === lower ||
          String(u.student_ad_no || '').toLowerCase() === lower)
    );
    if (duplicate) {
      return { ok: false, error: 'This username is already taken by another user.' };
    }

    const { error } = await sb
      .from('profiles')
      .update({ username: trimmed })
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, username: trimmed };
  }

  const duplicate = localState.users.some(
    (u) =>
      u.userId !== userId &&
      (u.username.toLowerCase() === lower || u.studentAdNo?.toLowerCase() === lower)
  );
  if (duplicate) {
    return { ok: false, error: 'This username is already taken by another user.' };
  }
  const target = localState.users.find((u) => u.userId === userId);
  if (!target) return { ok: false, error: 'User not found.' };
  target.username = trimmed;
  return { ok: true, username: trimmed };
}

export async function updateUserContact(
  userId: string,
  updates: { email?: string; phone?: string }
): Promise<{ ok: boolean; error?: string; email?: string; phone?: string }> {
  const nextFields: { email?: string; phone?: string } = {};

  if (updates.email !== undefined) {
    const trimmedEmail = updates.email.trim();
    if (!trimmedEmail || trimmedEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    nextFields.email = trimmedEmail;
  }

  if (updates.phone !== undefined) {
    const trimmedPhone = updates.phone.trim();
    if (trimmedPhone.length < 6 || trimmedPhone.length > 25 || !/^[+\d\s()-]+$/.test(trimmedPhone)) {
      return { ok: false, error: 'Please enter a valid phone number (6–25 characters).' };
    }
    nextFields.phone = trimmedPhone;
  }

  if (nextFields.email === undefined && nextFields.phone === undefined) {
    return { ok: false, error: 'Email or phone number is required.' };
  }

  const sb = getSupabaseAdminClient();
  if (sb) {
    if (nextFields.email !== undefined) {
      const lowerEmail = nextFields.email.toLowerCase();
      const { data: allProfiles, error: fetchErr } = await sb
        .from('profiles')
        .select('user_id, email');
      if (fetchErr) return { ok: false, error: fetchErr.message };
      const duplicate = (allProfiles || []).some(
        (u) => u.user_id !== userId && String(u.email || '').toLowerCase() === lowerEmail
      );
      if (duplicate) {
        return { ok: false, error: 'This email address is already in use by another user.' };
      }
    }

    const { error } = await sb
      .from('profiles')
      .update(nextFields)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, ...nextFields };
  }

  const target = localState.users.find((u) => u.userId === userId);
  if (!target) return { ok: false, error: 'User not found.' };

  if (nextFields.email !== undefined) {
    const lowerEmail = nextFields.email.toLowerCase();
    const duplicate = localState.users.some(
      (u) => u.userId !== userId && u.email.toLowerCase() === lowerEmail
    );
    if (duplicate) {
      return { ok: false, error: 'This email address is already in use by another user.' };
    }
    target.email = nextFields.email;
  }

  if (nextFields.phone !== undefined) {
    target.phone = nextFields.phone;
  }

  return { ok: true, ...nextFields };
}

export async function updatePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters long.' };
  }
  if (newPassword === currentPassword) {
    return { ok: false, error: 'New password must be different from your current password.' };
  }

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('profiles')
      .select('password_hash')
      .eq('user_id', userId)
      .maybeSingle();
    if (error || !data) return { ok: false, error: 'Account not found.' };
    if (!verifyPassword(currentPassword, String(data.password_hash || ''))) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    const nextHash = hashPassword(newPassword);
    const { error: updateErr } = await sb
      .from('profiles')
      .update({ password_hash: nextHash })
      .eq('user_id', userId);
    if (updateErr) return { ok: false, error: updateErr.message };
    return { ok: true };
  }

  const target = localState.users.find((u) => u.userId === userId);
  if (!target) return { ok: false, error: 'Account not found.' };
  if (!verifyPassword(currentPassword, target.passwordHash)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  target.passwordHash = hashPassword(newPassword);
  return { ok: true };
}

export async function updateMentorName(
  mentorId: string,
  newFullName: string
): Promise<{ fullName: string }> {
  const trimmed = newFullName.trim();
  if (!trimmed) throw new Error('Mentor name cannot be empty.');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(mentorId)) {
    throw new Error('Invalid mentor identifier.');
  }

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error: errByMentorId } = await sb
      .from('profiles')
      .update({ full_name: trimmed })
      .eq('role', 'Mentor')
      .eq('mentor_id', mentorId);
    if (errByMentorId) throw new Error(errByMentorId.message);

    const { error: errByUserId } = await sb
      .from('profiles')
      .update({ full_name: trimmed })
      .eq('role', 'Mentor')
      .eq('user_id', mentorId);
    if (errByUserId) throw new Error(errByUserId.message);

    await sb.from('coin_records').update({ mentor_name: trimmed }).eq('mentor_id', mentorId);
    return { fullName: trimmed };
  }

  localState.users = localState.users.map((u) =>
    u.role === 'Mentor' && (u.mentorId || u.userId) === mentorId ? { ...u, fullName: trimmed } : u
  );
  localState.coinRecords = localState.coinRecords.map((r) =>
    r.mentorId === mentorId ? { ...r, mentorName: trimmed } : r
  );
  return { fullName: trimmed };
}

export async function awardCoins(params: {
  mentorUserId: string;
  studentAdNo: string;
  activityId: string;
  remarks: string;
}): Promise<CoinRecord> {
  const now = new Date();
  const transactionDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
  const transactionTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const transactionId = `TXN-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;

  const sb = getSupabaseAdminClient();
  if (sb) {
    const [mentorRes, studentRes, activityRes] = await Promise.all([
      sb.from('profiles').select('*').eq('user_id', params.mentorUserId).maybeSingle(),
      sb
        .from('student_assignments')
        .select('*')
        .eq('student_ad_no', params.studentAdNo)
        .maybeSingle(),
      sb
        .from('activities')
        .select('*')
        .eq('activity_id', params.activityId)
        .eq('status', 'Active')
        .maybeSingle(),
    ]);

    const mentor = mentorRes.data;
    const student = studentRes.data;
    const activity = activityRes.data;
    if (!mentor || mentor.role !== 'Mentor') throw new Error('Invalid mentor account.');
    const mId = String(mentor.mentor_id || mentor.user_id);
    if (!student || student.mentor_id !== mId) {
      throw new Error('Student is not assigned to this mentor.');
    }
    if (!activity) throw new Error('Selected activity is not active.');

    const record: CoinRecord = {
      transactionId,
      transactionDate,
      transactionTime,
      mentorId: mId,
      mentorName: String(mentor.full_name),
      studentAdNo: String(student.student_ad_no),
      studentName: String(student.student_name),
      activityId: String(activity.activity_id),
      activityName: String(activity.activity_name),
      coinPoints: Number(activity.coin_points),
      remarks: params.remarks.trim() || `Awarded for ${activity.activity_name}`,
      status: 'Approved',
    };

    const { error } = await sb.from('coin_records').insert({
      transaction_id: record.transactionId,
      transaction_date: record.transactionDate,
      transaction_time: record.transactionTime,
      mentor_id: record.mentorId,
      mentor_name: record.mentorName,
      student_ad_no: record.studentAdNo,
      student_name: record.studentName,
      activity_id: record.activityId,
      activity_name: record.activityName,
      coin_points: record.coinPoints,
      remarks: record.remarks,
      status: record.status,
    });
    if (error) throw new Error(error.message);
    return record;
  }

  const mentor = localState.users.find((u) => u.userId === params.mentorUserId);
  if (!mentor || mentor.role !== 'Mentor') throw new Error('Invalid mentor account.');
  const mId = mentor.mentorId || mentor.userId;
  const student = localState.studentAssignments.find(
    (s) => s.studentAdNo === params.studentAdNo && s.mentorId === mId
  );
  const activity = localState.activities.find(
    (a) => a.activityId === params.activityId && a.status === 'Active'
  );
  if (!student) throw new Error('Student is not assigned to this mentor.');
  if (!activity) throw new Error('Selected activity is not active.');

  const record: CoinRecord = {
    transactionId,
    transactionDate,
    transactionTime,
    mentorId: mId,
    mentorName: mentor.fullName,
    studentAdNo: student.studentAdNo,
    studentName: student.studentName,
    activityId: activity.activityId,
    activityName: activity.activityName,
    coinPoints: activity.coinPoints,
    remarks: params.remarks.trim() || `Awarded for ${activity.activityName}`,
    status: 'Approved',
  };

  localState.coinRecords = [record, ...localState.coinRecords];
  return record;
}

export async function awardCoinsToAllStudents(params: {
  mentorUserId: string;
  activityId: string;
  remarks: string;
}): Promise<CoinRecord[]> {
  const now = new Date();
  const transactionDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
  const transactionTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const baseStamp = Date.now().toString().slice(-6);

  const sb = getSupabaseAdminClient();
  if (sb) {
    const [mentorRes, activityRes] = await Promise.all([
      sb.from('profiles').select('*').eq('user_id', params.mentorUserId).maybeSingle(),
      sb
        .from('activities')
        .select('*')
        .eq('activity_id', params.activityId)
        .eq('status', 'Active')
        .maybeSingle(),
    ]);

    const mentor = mentorRes.data;
    const activity = activityRes.data;
    if (!mentor || mentor.role !== 'Mentor') throw new Error('Invalid mentor account.');
    if (!activity) throw new Error('Selected activity is not active.');

    const mId = String(mentor.mentor_id || mentor.user_id);
    const { data: students, error: studentsErr } = await sb
      .from('student_assignments')
      .select('*')
      .eq('mentor_id', mId)
      .order('student_ad_no', { ascending: true });
    if (studentsErr) throw new Error(studentsErr.message);
    if (!students || students.length === 0) {
      throw new Error('No students are assigned to this mentor.');
    }

    const remarksText = params.remarks.trim() || `Awarded for ${activity.activity_name}`;
    const records: CoinRecord[] = students.map((student, idx) => ({
      transactionId: `TXN-${baseStamp}${String(idx).padStart(2, '0')}${Math.floor(10 + Math.random() * 89)}`,
      transactionDate,
      transactionTime,
      mentorId: mId,
      mentorName: String(mentor.full_name),
      studentAdNo: String(student.student_ad_no),
      studentName: String(student.student_name),
      activityId: String(activity.activity_id),
      activityName: String(activity.activity_name),
      coinPoints: Number(activity.coin_points),
      remarks: remarksText,
      status: 'Approved',
    }));

    const { error: insertErr } = await sb.from('coin_records').insert(
      records.map((r) => ({
        transaction_id: r.transactionId,
        transaction_date: r.transactionDate,
        transaction_time: r.transactionTime,
        mentor_id: r.mentorId,
        mentor_name: r.mentorName,
        student_ad_no: r.studentAdNo,
        student_name: r.studentName,
        activity_id: r.activityId,
        activity_name: r.activityName,
        coin_points: r.coinPoints,
        remarks: r.remarks,
        status: r.status,
      }))
    );
    if (insertErr) throw new Error(insertErr.message);
    return records;
  }

  const mentor = localState.users.find((u) => u.userId === params.mentorUserId);
  if (!mentor || mentor.role !== 'Mentor') throw new Error('Invalid mentor account.');
  const mId = mentor.mentorId || mentor.userId;
  const students = localState.studentAssignments.filter((s) => s.mentorId === mId);
  const activity = localState.activities.find(
    (a) => a.activityId === params.activityId && a.status === 'Active'
  );
  if (students.length === 0) throw new Error('No students are assigned to this mentor.');
  if (!activity) throw new Error('Selected activity is not active.');

  const remarksText = params.remarks.trim() || `Awarded for ${activity.activityName}`;
  const records: CoinRecord[] = students.map((student, idx) => ({
    transactionId: `TXN-${baseStamp}${String(idx).padStart(2, '0')}${Math.floor(10 + Math.random() * 89)}`,
    transactionDate,
    transactionTime,
    mentorId: mId,
    mentorName: mentor.fullName,
    studentAdNo: student.studentAdNo,
    studentName: student.studentName,
    activityId: activity.activityId,
    activityName: activity.activityName,
    coinPoints: activity.coinPoints,
    remarks: remarksText,
    status: 'Approved',
  }));

  localState.coinRecords = [...records, ...localState.coinRecords];
  return records;
}

export async function toggleTransactionStatus(transactionId: string): Promise<CoinRecord> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('coin_records')
      .select('*')
      .eq('transaction_id', transactionId)
      .maybeSingle();
    if (error || !data) throw new Error('Transaction not found.');
    const nextStatus = data.status === 'Approved' ? 'Cancelled' : 'Approved';
    const { data: updated, error: updErr } = await sb
      .from('coin_records')
      .update({ status: nextStatus })
      .eq('transaction_id', transactionId)
      .select('*')
      .single();
    if (updErr) throw new Error(updErr.message);
    return mapCoinRecordRow(updated as Record<string, unknown>);
  }

  const target = localState.coinRecords.find((r) => r.transactionId === transactionId);
  if (!target) throw new Error('Transaction not found.');
  target.status = target.status === 'Approved' ? 'Cancelled' : 'Approved';
  return { ...target };
}

export async function createActivity(
  payload: Omit<Activity, 'activityId' | 'lastUpdated'>
): Promise<Activity> {
  const activity: Activity = {
    ...payload,
    activityId: `ACT-${Date.now().toString().slice(-4)}`,
    lastUpdated: new Date().toISOString().slice(0, 10),
  };

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('activities').insert({
      activity_id: activity.activityId,
      activity_name: activity.activityName,
      category: activity.category,
      coin_points: activity.coinPoints,
      description: activity.description,
      status: activity.status,
      last_updated: activity.lastUpdated,
      icon_type: activity.iconType,
    });
    if (error) throw new Error(error.message);
    return activity;
  }

  localState.activities = [...localState.activities, activity];
  return activity;
}

export async function updateActivity(activity: Activity): Promise<Activity> {
  const updated: Activity = {
    ...activity,
    lastUpdated: new Date().toISOString().slice(0, 10),
  };

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb
      .from('activities')
      .update({
        activity_name: updated.activityName,
        category: updated.category,
        coin_points: updated.coinPoints,
        description: updated.description,
        status: updated.status,
        last_updated: updated.lastUpdated,
        icon_type: updated.iconType,
      })
      .eq('activity_id', updated.activityId);
    if (error) throw new Error(error.message);
    return updated;
  }

  localState.activities = localState.activities.map((a) =>
    a.activityId === updated.activityId ? updated : a
  );
  return updated;
}

export async function toggleActivityStatus(activityId: string): Promise<Activity> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data, error } = await sb
      .from('activities')
      .select('*')
      .eq('activity_id', activityId)
      .maybeSingle();
    if (error || !data) throw new Error('Activity not found.');
    const nextStatus = data.status === 'Active' ? 'Inactive' : 'Active';
    const { data: updated, error: updErr } = await sb
      .from('activities')
      .update({ status: nextStatus, last_updated: new Date().toISOString().slice(0, 10) })
      .eq('activity_id', activityId)
      .select('*')
      .single();
    if (updErr) throw new Error(updErr.message);
    return mapActivityRow(updated as Record<string, unknown>);
  }

  const target = localState.activities.find((a) => a.activityId === activityId);
  if (!target) throw new Error('Activity not found.');
  target.status = target.status === 'Active' ? 'Inactive' : 'Active';
  target.lastUpdated = new Date().toISOString().slice(0, 10);
  return { ...target };
}

export async function deleteActivity(activityId: string): Promise<void> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('activities').delete().eq('activity_id', activityId);
    if (error) throw new Error(error.message);
    return;
  }
  localState.activities = localState.activities.filter((a) => a.activityId !== activityId);
}

export async function createStudentAssignment(
  assignment: Omit<StudentAssignment, 'assignedDate'>
): Promise<{ assignment: StudentAssignment; user: PublicUser }> {
  const assignedDate = new Date().toISOString().slice(0, 10);
  const newAssign: StudentAssignment = {
    ...assignment,
    menteeGroup: assignment.menteeGroup || `${assignment.className} Mentee Group`,
    assignedDate,
  };
  const newUserId = `STU-${assignment.studentAdNo.replace(/\D/g, '') || Date.now()}`;
  const defaultPasswordHash = hashPassword('password123');
  const newProfile: PublicUser = {
    userId: newUserId,
    fullName: assignment.studentName,
    username: assignment.studentAdNo,
    role: 'Student',
    mentorId: assignment.mentorId,
    studentAdNo: assignment.studentAdNo,
    accountStatus: 'Active',
    profileImageUrl: assignment.profileImageUrl,
    createdDate: assignedDate,
    email: `${assignment.studentAdNo.toLowerCase()}@student.mentorcoin.edu`,
    phone: '+880 1900-000000',
    className: assignment.className,
    section: assignment.section,
    menteeGroup: newAssign.menteeGroup,
  };

  const sb = getSupabaseAdminClient();
  if (sb) {
    const { data: existing } = await sb
      .from('student_assignments')
      .select('student_ad_no')
      .eq('student_ad_no', assignment.studentAdNo)
      .maybeSingle();
    if (existing) throw new Error(`${assignment.studentAdNo} already exists.`);

    const { error: assignErr } = await sb.from('student_assignments').insert({
      student_ad_no: newAssign.studentAdNo,
      mentor_id: newAssign.mentorId,
      student_name: newAssign.studentName,
      class_name: newAssign.className,
      section: newAssign.section,
      mentee_group: newAssign.menteeGroup,
      profile_image_url: newAssign.profileImageUrl,
      assigned_date: newAssign.assignedDate,
      student_status: newAssign.studentStatus,
    });
    if (assignErr) throw new Error(assignErr.message);

    const { error: profErr } = await sb.from('profiles').insert({
      user_id: newProfile.userId,
      full_name: newProfile.fullName,
      username: newProfile.username,
      password_hash: defaultPasswordHash,
      role: 'Student',
      mentor_id: newProfile.mentorId,
      student_ad_no: newProfile.studentAdNo,
      account_status: newProfile.accountStatus,
      profile_image_url: newProfile.profileImageUrl,
      created_date: newProfile.createdDate,
      email: newProfile.email,
      phone: newProfile.phone,
      class_name: newProfile.className,
      section: newProfile.section,
      mentee_group: newProfile.menteeGroup,
    });
    if (profErr) throw new Error(profErr.message);
    return { assignment: newAssign, user: newProfile };
  }

  if (localState.studentAssignments.some((s) => s.studentAdNo === assignment.studentAdNo)) {
    throw new Error(`${assignment.studentAdNo} already exists.`);
  }
  localState.studentAssignments = [newAssign, ...localState.studentAssignments];
  localState.users = [
    ...localState.users,
    { ...newProfile, password: '', passwordHash: defaultPasswordHash },
  ];
  return { assignment: newAssign, user: newProfile };
}

export async function updateSystemSettings(settings: SystemSettings): Promise<SystemSettings> {
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from('system_settings').upsert({
      id: 1,
      institution_name: settings.institutionName,
      academic_year: settings.academicYear,
      coin_label: settings.coinLabel,
      allow_student_leaderboard: settings.allowStudentLeaderboard,
    });
    if (error) throw new Error(error.message);
    return settings;
  }
  localState.systemSettings = { ...settings };
  return { ...settings };
}

export function getLocalUploadsDirectory(): string {
  ensureLocalUploadsDir();
  return UPLOADS_ROOT;
}
