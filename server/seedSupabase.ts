import 'dotenv/config';
import {
  INITIAL_ACTIVITIES,
  INITIAL_STUDENT_ASSIGNMENTS,
  INITIAL_SYSTEM_SETTINGS,
  INITIAL_USERS,
} from '../src/data/mockDatabase';
import { hashPassword } from './auth';
import { getSupabaseAdminClient, isSupabaseConfigured } from './supabaseClient';

async function seedSupabase() {
  if (!isSupabaseConfigured()) {
    console.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment. Add them to .env first.'
    );
    process.exit(1);
  }

  const sb = getSupabaseAdminClient()!;
  const defaultPasswordHash = hashPassword('password123');

  console.log(`Seeding ${INITIAL_USERS.length} profiles (Admin + 12 Class Mentors + 301 Students)...`);
  const profileRows = INITIAL_USERS.map((u) => ({
    user_id: u.userId,
    full_name: u.fullName,
    username: u.username,
    password_hash:
      (u.password || 'password123') === 'password123'
        ? defaultPasswordHash
        : hashPassword(u.password || 'password123'),
    role: u.role,
    mentor_id: u.mentorId ?? null,
    student_ad_no: u.studentAdNo ?? null,
    account_status: u.accountStatus,
    profile_image_url: u.profileImageUrl,
    created_date: u.createdDate,
    email: u.email,
    phone: u.phone,
    department: u.department ?? null,
    class_name: u.className ?? null,
    section: u.section ?? null,
    mentee_group: u.menteeGroup ?? null,
  }));

  for (let i = 0; i < profileRows.length; i += 100) {
    const chunk = profileRows.slice(i, i + 100);
    const { error } = await sb.from('profiles').upsert(chunk, { onConflict: 'user_id' });
    if (error) throw new Error(`Profiles upsert failed: ${error.message}`);
  }

  console.log(`Seeding ${INITIAL_STUDENT_ASSIGNMENTS.length} student mentee assignments...`);
  const assignmentRows = INITIAL_STUDENT_ASSIGNMENTS.map((s) => ({
    student_ad_no: s.studentAdNo,
    mentor_id: s.mentorId,
    student_name: s.studentName,
    class_name: s.className,
    section: s.section,
    mentee_group: s.menteeGroup || `${s.className} Mentee Group`,
    profile_image_url: s.profileImageUrl,
    assigned_date: s.assignedDate,
    student_status: s.studentStatus,
  }));

  for (let i = 0; i < assignmentRows.length; i += 100) {
    const chunk = assignmentRows.slice(i, i + 100);
    const { error } = await sb
      .from('student_assignments')
      .upsert(chunk, { onConflict: 'student_ad_no' });
    if (error) throw new Error(`Assignments upsert failed: ${error.message}`);
  }

  console.log(`Seeding ${INITIAL_ACTIVITIES.length} coin activities...`);
  const activityRows = INITIAL_ACTIVITIES.map((a) => ({
    activity_id: a.activityId,
    activity_name: a.activityName,
    category: a.category,
    coin_points: a.coinPoints,
    description: a.description,
    status: a.status,
    last_updated: a.lastUpdated,
    icon_type: a.iconType,
  }));
  const { error: actErr } = await sb
    .from('activities')
    .upsert(activityRows, { onConflict: 'activity_id' });
  if (actErr) throw new Error(`Activities upsert failed: ${actErr.message}`);

  console.log('Seeding system settings...');
  const { error: setErr } = await sb.from('system_settings').upsert({
    id: 1,
    institution_name: INITIAL_SYSTEM_SETTINGS.institutionName,
    academic_year: INITIAL_SYSTEM_SETTINGS.academicYear,
    coin_label: INITIAL_SYSTEM_SETTINGS.coinLabel,
    allow_student_leaderboard: INITIAL_SYSTEM_SETTINGS.allowStudentLeaderboard,
  });
  if (setErr) throw new Error(`Settings upsert failed: ${setErr.message}`);

  console.log('Supabase seed complete!');
}

seedSupabase().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
