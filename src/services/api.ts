import type {
  Activity,
  CoinRecord,
  StudentAssignment,
  SystemSettings,
  User,
  UserRole,
} from '../types';

export interface BootstrapResponse {
  storageMode: 'supabase' | 'local';
  users: User[];
  studentAssignments: StudentAssignment[];
  activities: Activity[];
  coinRecords: CoinRecord[];
  systemSettings: SystemSettings;
}

// Keep Bearer session token strictly in JS memory (never localStorage/sessionStorage)
let sessionToken: string | null = null;

export function setSessionToken(token: string | null): void {
  sessionToken = token;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export function fetchBootstrap(): Promise<BootstrapResponse> {
  return apiRequest<BootstrapResponse>('/api/bootstrap', { method: 'GET' });
}

export async function apiLogin(
  role: UserRole,
  identifier: string,
  password: string
): Promise<{ token: string; user: User }> {
  const result = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ role, identifier, password }),
  });
  setSessionToken(result.token);
  return result;
}

export function apiUploadAvatar(
  userId: string,
  photoDataUrl: string
): Promise<{ profileImageUrl: string }> {
  return apiRequest<{ profileImageUrl: string }>(`/api/users/${encodeURIComponent(userId)}/avatar`, {
    method: 'POST',
    body: JSON.stringify({ photoDataUrl }),
  });
}

export function apiResetAvatar(userId: string): Promise<{ profileImageUrl: string }> {
  return apiRequest<{ profileImageUrl: string }>(`/api/users/${encodeURIComponent(userId)}/avatar`, {
    method: 'DELETE',
  });
}

export function apiUpdateUsername(
  userId: string,
  username: string
): Promise<{ username: string }> {
  return apiRequest<{ username: string }>(`/api/users/${encodeURIComponent(userId)}/username`, {
    method: 'PATCH',
    body: JSON.stringify({ username }),
  });
}

export function apiUpdateContact(
  userId: string,
  updates: { email?: string; phone?: string }
): Promise<{ email?: string; phone?: string }> {
  return apiRequest<{ email?: string; phone?: string }>(
    `/api/users/${encodeURIComponent(userId)}/contact`,
    {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }
  );
}

export function apiUpdatePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/users/${encodeURIComponent(userId)}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export function apiUpdateMentorName(
  mentorId: string,
  fullName: string
): Promise<{ fullName: string }> {
  return apiRequest<{ fullName: string }>(
    `/api/mentors/${encodeURIComponent(mentorId)}/name`,
    {
      method: 'PATCH',
      body: JSON.stringify({ fullName }),
    }
  );
}

export function apiAwardCoins(payload: {
  studentAdNo: string;
  activityId: string;
  remarks: string;
}): Promise<CoinRecord> {
  return apiRequest<CoinRecord>('/api/coin-records', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiAwardCoinsToAll(payload: {
  activityId: string;
  remarks: string;
}): Promise<{ records: CoinRecord[] }> {
  return apiRequest<{ records: CoinRecord[] }>('/api/coin-records/bulk', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiToggleTransactionStatus(transactionId: string): Promise<CoinRecord> {
  return apiRequest<CoinRecord>(
    `/api/coin-records/${encodeURIComponent(transactionId)}/status`,
    { method: 'PATCH' }
  );
}

export function apiCreateActivity(
  payload: Omit<Activity, 'activityId' | 'lastUpdated'>
): Promise<Activity> {
  return apiRequest<Activity>('/api/activities', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function apiUpdateActivity(activity: Activity): Promise<Activity> {
  return apiRequest<Activity>(`/api/activities/${encodeURIComponent(activity.activityId)}`, {
    method: 'PUT',
    body: JSON.stringify(activity),
  });
}

export function apiToggleActivityStatus(activityId: string): Promise<Activity> {
  return apiRequest<Activity>(`/api/activities/${encodeURIComponent(activityId)}/toggle`, {
    method: 'PATCH',
  });
}

export function apiDeleteActivity(activityId: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/activities/${encodeURIComponent(activityId)}`, {
    method: 'DELETE',
  });
}

export function apiCreateStudent(
  assignment: Omit<StudentAssignment, 'assignedDate'>
): Promise<{ assignment: StudentAssignment; user: User }> {
  return apiRequest<{ assignment: StudentAssignment; user: User }>('/api/students', {
    method: 'POST',
    body: JSON.stringify(assignment),
  });
}

export function apiUpdateSettings(settings: SystemSettings): Promise<SystemSettings> {
  return apiRequest<SystemSettings>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}
