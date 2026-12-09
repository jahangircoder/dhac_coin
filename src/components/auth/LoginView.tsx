import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, User as UserIcon } from 'lucide-react';
import { UserRole } from '../../types';
import { MentorCoinLogo } from '../ui/Illustrations';

interface LoginViewProps {
  onLogin: (
    role: UserRole,
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Mentor');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoleTab = (role: UserRole) => {
    setSelectedRole(role);
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await onLogin(selectedRole, identifier.trim(), password);
      if (!res.ok) {
        setError(
          res.error ||
            (selectedRole === 'Student'
              ? 'Invalid Username / Admission Number or password.'
              : 'Invalid credentials for the selected role.')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#0F172A]">
      {/* Blurred Campus Background Image */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center scale-105 blur-xs"
        style={{ backgroundImage: "url('/images/campus-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0F172A]/70 via-[#172554]/60 to-[#0F172A]/75"
      />

      {/* Single-Page Centered Login Card */}
      <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl shadow-[0_20px_50px_rgba(15,23,42,0.55)] border border-white/40 p-6 sm:p-8 space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="px-4 py-2 rounded-xl bg-[#172554] shadow-sm mb-3">
            <div className="w-40">
              <MentorCoinLogo />
            </div>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#172554] tracking-tight">
            Sign in to Mentor Coin
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            Learn · Participate · Earn
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/80 rounded-xl">
          {(['Mentor', 'Student', 'Admin'] as UserRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => handleRoleTab(role)}
              className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition cursor-pointer ${
                selectedRole === role
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : 'text-[#334155] hover:text-[#172554]'
              }`}
            >
              {role === 'Admin' ? 'Super Admin' : role}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              {selectedRole === 'Student' ? 'Username or Admission Number' : 'Username'}
            </label>
            <div className="relative">
              <UserIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  selectedRole === 'Student' ? 'e.g. AD826 or your username' : 'Enter username'
                }
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E293B] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25 focus:border-[#2563EB]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#172554] transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            <span>
              {submitting
                ? 'Signing In...'
                : `Sign In as ${selectedRole === 'Admin' ? 'Super Admin' : selectedRole}`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
