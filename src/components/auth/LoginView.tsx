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

interface FloatingCoinConfig {
  id: string;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
  trail?: boolean;
  hideOnMobile?: boolean;
}

const FLOATING_COINS: FloatingCoinConfig[] = [
  { id: 'c1', left: '4%', size: 28, duration: '9.5s', delay: '-1.2s', drift: '18px', opacity: 0.9, trail: true },
  { id: 'c2', left: '8%', size: 20, duration: '11.2s', delay: '-5.8s', drift: '-14px', opacity: 0.65 },
  { id: 'c3', left: '12%', size: 34, duration: '8.4s', delay: '-3.1s', drift: '22px', opacity: 0.95, trail: true },
  { id: 'c4', left: '16%', size: 22, duration: '10.6s', delay: '-7.4s', drift: '-16px', opacity: 0.75, hideOnMobile: true },
  { id: 'c5', left: '20%', size: 30, duration: '9.0s', delay: '-0.5s', drift: '14px', opacity: 0.85, trail: true },
  { id: 'c6', left: '25%', size: 24, duration: '12.0s', delay: '-8.2s', drift: '-20px', opacity: 0.7, hideOnMobile: true },
  { id: 'c7', left: '30%', size: 36, duration: '8.8s', delay: '-4.6s', drift: '16px', opacity: 0.88, trail: true },
  { id: 'c8', left: '35%', size: 18, duration: '11.5s', delay: '-2.0s', drift: '-12px', opacity: 0.6, hideOnMobile: true },
  { id: 'c9', left: '40%', size: 26, duration: '9.8s', delay: '-6.5s', drift: '20px', opacity: 0.8 },
  { id: 'c10', left: '46%', size: 22, duration: '10.4s', delay: '-1.8s', drift: '-18px', opacity: 0.72, hideOnMobile: true },
  { id: 'c11', left: '52%', size: 32, duration: '8.6s', delay: '-5.2s', drift: '15px', opacity: 0.85, trail: true },
  { id: 'c12', left: '58%', size: 20, duration: '11.8s', delay: '-9.1s', drift: '-14px', opacity: 0.65, hideOnMobile: true },
  { id: 'c13', left: '63%', size: 28, duration: '9.4s', delay: '-3.7s', drift: '22px', opacity: 0.88, trail: true },
  { id: 'c14', left: '68%', size: 24, duration: '10.8s', delay: '-7.9s', drift: '-16px', opacity: 0.75, hideOnMobile: true },
  { id: 'c15', left: '73%', size: 34, duration: '8.9s', delay: '-0.9s', drift: '18px', opacity: 0.92, trail: true },
  { id: 'c16', left: '78%', size: 20, duration: '12.4s', delay: '-6.0s', drift: '-20px', opacity: 0.68, hideOnMobile: true },
  { id: 'c17', left: '82%', size: 30, duration: '9.2s', delay: '-4.2s', drift: '14px', opacity: 0.9, trail: true },
  { id: 'c18', left: '87%', size: 22, duration: '10.9s', delay: '-8.6s', drift: '-15px', opacity: 0.75 },
  { id: 'c19', left: '91%', size: 36, duration: '8.5s', delay: '-2.4s', drift: '20px', opacity: 0.95, trail: true },
  { id: 'c20', left: '95%', size: 24, duration: '11.0s', delay: '-6.8s', drift: '-18px', opacity: 0.8, hideOnMobile: true },
  { id: 'c21', left: '7%', size: 26, duration: '10.1s', delay: '-4.9s', drift: '12px', opacity: 0.82 },
  { id: 'c22', left: '28%', size: 20, duration: '9.7s', delay: '-7.1s', drift: '-16px', opacity: 0.7, hideOnMobile: true },
  { id: 'c23', left: '49%', size: 24, duration: '11.4s', delay: '-3.3s', drift: '19px', opacity: 0.76 },
  { id: 'c24', left: '71%', size: 28, duration: '9.3s', delay: '-5.6s', drift: '-14px', opacity: 0.85, trail: true },
  { id: 'c25', left: '89%', size: 20, duration: '10.5s', delay: '-1.4s', drift: '16px', opacity: 0.72, hideOnMobile: true },
  { id: 'c26', left: '14%', size: 26, duration: '9.6s', delay: '-8.9s', drift: '-20px', opacity: 0.84, trail: true },
];

function GoldCoin3D({
  id,
  left,
  size,
  duration,
  delay,
  drift,
  opacity,
  trail = false,
  hideOnMobile = false,
}: FloatingCoinConfig) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 select-none animate-coin-3d ${
        hideOnMobile ? 'hidden sm:block' : ''
      }`}
      style={
        {
          left,
          '--coin-duration': duration,
          '--coin-delay': delay,
          '--coin-drift': drift,
          '--coin-opacity': opacity,
        } as React.CSSProperties
      }
    >
      {trail && (
        <div
          className="absolute left-1/2 -top-8 -translate-x-1/2 w-[55%] h-10 rounded-full blur-sm opacity-55"
          style={{
            background: 'linear-gradient(to top, rgba(250, 204, 21, 0.5), transparent)',
          }}
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        className="drop-shadow-[0_8px_14px_rgba(234,179,8,0.32)]"
      >
        <defs>
          <linearGradient id={`rim-${id}`} x1="8" y1="6" x2="72" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="42%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <radialGradient id={`face-${id}`} cx="36%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
        </defs>
        {/* 3D Coin Thickness Rim */}
        <circle cx="42" cy="43" r="34" fill="#78350F" opacity="0.65" />
        <circle cx="40" cy="40" r="34" fill={`url(#rim-${id})`} />
        <circle cx="40" cy="40" r="28.5" fill={`url(#face-${id})`} stroke="#FEF08A" strokeWidth="1.4" strokeOpacity="0.85" />
        {/* Laurel Wreath */}
        <path
          d="M25 50C20 44 20 33 26 26M55 50C60 44 60 33 54 26M29 54C35 58 45 58 51 54"
          stroke="#92400E"
          strokeOpacity="0.55"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Center Star */}
        <path
          d="M40 24L43.6 32.8L53 33.8L45.9 40.1L48 49.4L40 44.6L32 49.4L34.1 40.1L27 33.8L36.4 32.8L40 24Z"
          fill="#FEF9C3"
          fillOpacity="0.9"
          stroke="#B45309"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function LoginView({ onLogin }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>('Mentor');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, sheenX: 50, sheenY: 30 });

  const handleRoleTab = (role: UserRole) => {
    setSelectedRole(role);
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    const rotateY = (xPct - 0.5) * 8;
    const rotateX = (0.5 - yPct) * 8;
    setTilt({
      rotateX,
      rotateY,
      sheenX: xPct * 100,
      sheenY: yPct * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, sheenX: 50, sheenY: 30 });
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
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="login-perspective relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-hidden bg-[#060C1A]"
    >
      {/* Night Campus Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center scale-105 brightness-[0.34] contrast-110 saturate-75"
        style={{ backgroundImage: "url('/images/campus-bg.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#040916]/80 via-[#0B1736]/60 to-[#040916]/90"
      />

      {/* Top Volumetric Golden-Blue Spotlight Rays */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 w-[560px] sm:w-[760px] h-[440px] rounded-full blur-3xl animate-spotlight"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(250, 204, 21, 0.24) 0%, rgba(56, 189, 248, 0.16) 42%, transparent 72%)',
        }}
      />

      {/* Glowing Orbital Particle Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 w-[520px] h-[520px] sm:w-[680px] sm:h-[680px] rounded-full border border-dashed border-sky-400/25 shadow-[0_0_50px_rgba(56,189,248,0.12)] animate-orbit-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 w-[400px] h-[400px] sm:w-[540px] sm:h-[540px] rounded-full border border-dotted border-emerald-400/25 animate-orbit-reverse"
      />

      {/* 3D Floating & Tumbling Gold Coins */}
      {FLOATING_COINS.map((coin) => (
        <GoldCoin3D key={coin.id} {...coin} />
      ))}

      {/* 3D Frosted Glass Login Card */}
      <div
        className="relative z-10 w-full max-w-md animate-card-3d-in"
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className="relative overflow-hidden rounded-3xl bg-[#0B162C]/68 backdrop-blur-xl border border-sky-300/25 shadow-[0_28px_80px_rgba(2,6,23,0.88),0_0_45px_rgba(37,99,235,0.22)] p-6 sm:p-8 space-y-5"
        >
          {/* Dynamic Specular Glass Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-45 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(125, 211, 252, 0.16), transparent 58%)`,
            }}
          />

          <div className="relative z-10 flex flex-col items-center text-center">
            <div className="px-5 py-2.5 rounded-2xl bg-[#162749]/85 border border-sky-300/25 shadow-[0_8px_24px_rgba(15,23,42,0.5)] mb-4">
              <div className="w-40 flex justify-center">
                <MentorCoinLogo />
              </div>
            </div>
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight drop-shadow-sm">
              Sign in to Sanabil
            </h1>
            <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] text-sky-200/80 mt-1.5 uppercase">
              SOWING EFFORT HARVESTING EXCELLENCE
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="relative z-10 grid grid-cols-3 gap-1.5 p-1 bg-slate-900/65 border border-white/10 rounded-xl">
            {(['Mentor', 'Student', 'Admin'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleRoleTab(role)}
                className={`py-2 text-xs sm:text-sm font-bold rounded-lg transition-all duration-200 cursor-pointer ${
                  selectedRole === role
                    ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-[0_0_18px_rgba(14,165,233,0.45)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {role === 'Admin' ? 'Super Admin' : role}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                {selectedRole === 'Student' ? 'Username or Admission Number' : 'Username'}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    selectedRole === 'Student' ? 'e.g. AD826 or your username' : 'Enter username'
                  }
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-slate-900/55 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35 focus:border-sky-400 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-200 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-900/55 border border-white/15 rounded-xl text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35 focus:border-sky-400 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-red-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#1D8CF8] to-[#0EA5E9] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(37,99,235,0.45)] transition-all duration-200 cursor-pointer disabled:opacity-60"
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
    </div>
  );
}
