import React from 'react';
import {
  BookOpen,
  Feather,
  FileText,
  FlaskConical,
  Mic,
  Newspaper,
  Palette,
  Users,
} from 'lucide-react';
import { ActivityIconType } from '../../types';

export function GoldStarCoinSvg({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="coinOuter" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="coinInner" x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EAB308" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#coinOuter)" />
      <circle cx="32" cy="32" r="24" fill="url(#coinInner)" stroke="#FEF9C3" strokeWidth="1.5" strokeOpacity="0.8" />
      <path
        d="M32 16.5L36.3 25.3L46 26.7L39 33.5L40.6 43.2L32 38.6L23.4 43.2L25 33.5L18 26.7L27.7 25.3L32 16.5Z"
        fill="#FEF9C3"
        stroke="#B45309"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const UNIVERSITY_EMBLEM_URL =
  '/assets/aistudio/Darul_Huda_University_Emblem_acdfde91.png';

let cachedEmblemDataUrl: string | null = null;
let emblemPromise: Promise<string> | null = null;

function getCleanUniversityEmblemUrl(): Promise<string> {
  if (cachedEmblemDataUrl) return Promise.resolve(cachedEmblemDataUrl);
  if (emblemPromise) return emblemPromise;

  emblemPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const scale = Math.min(1, size / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(UNIVERSITY_EMBLEM_URL);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        // Baked-in checkerboard is neutral gray/white; emblem elements are saturated blue/green/gold
        const isCheckerboardBg = (idx: number) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          return max - min <= 18 && min >= 140;
        };

        const enqueue = (x: number, y: number) => {
          const idx = y * w + x;
          if (!visited[idx] && isCheckerboardBg(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          data[idx * 4 + 3] = 0;
          if (x > 0) enqueue(x - 1, y);
          if (x + 1 < w) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y + 1 < h) enqueue(x, y + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        cachedEmblemDataUrl = canvas.toDataURL('image/png');
        resolve(cachedEmblemDataUrl);
      } catch {
        resolve(UNIVERSITY_EMBLEM_URL);
      }
    };
    img.onerror = () => resolve(UNIVERSITY_EMBLEM_URL);
    img.src = UNIVERSITY_EMBLEM_URL;
  });

  return emblemPromise;
}

export function MentorCoinLogo({ compact = false }: { compact?: boolean }) {
  const [emblemSrc, setEmblemSrc] = React.useState<string>(
    cachedEmblemDataUrl || UNIVERSITY_EMBLEM_URL
  );

  React.useEffect(() => {
    let mounted = true;
    getCleanUniversityEmblemUrl().then((url) => {
      if (mounted) setEmblemSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`rounded-full bg-white p-0.5 shadow-sm ring-1 ring-white/25 shrink-0 flex items-center justify-center overflow-hidden ${
          compact ? 'w-8 h-8' : 'w-10 h-10'
        }`}
      >
        <img
          src={emblemSrc}
          alt="Darul Huda University Emblem"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain"
        />
      </div>
      <div className={`font-extrabold tracking-tight leading-none whitespace-nowrap ${compact ? 'text-base' : 'text-[19px]'}`}>
        <span className="text-white">MENTOR </span>
        <span className="text-[#FACC15]">COIN</span>
      </div>
    </div>
  );
}

export function HeroGoldCoin({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <svg viewBox="0 0 96 96" fill="none" className="w-full h-full drop-shadow-md" aria-hidden="true">
        <defs>
          <radialGradient id="heroCoinGlow" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </radialGradient>
        </defs>
        {/* Subtle rays */}
        <path d="M12 22L18 26M84 22L78 26M8 48H14M82 48H88M18 74L23 69" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.65" />
        {/* Outer rim */}
        <circle cx="48" cy="48" r="35" fill="url(#heroCoinGlow)" stroke="#B45309" strokeWidth="2" />
        <circle cx="48" cy="48" r="28" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
        <path
          d="M48 28L53.6 39.4L66.2 41.2L57.1 50.1L59.2 62.6L48 56.7L36.8 62.6L38.9 50.1L29.8 41.2L42.4 39.4L48 28Z"
          fill="#FEF9C3"
          stroke="#B45309"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function CoinStackIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" fill="none" className={className} aria-hidden="true">
      <circle cx="28" cy="28" r="28" fill="#FEF9C3" />
      {/* Back stack */}
      <ellipse cx="23" cy="36" rx="10" ry="4" fill="#CA8A04" />
      <rect x="13" y="29" width="20" height="7" fill="#EAB308" />
      <ellipse cx="23" cy="29" rx="10" ry="4" fill="#FDE047" stroke="#CA8A04" strokeWidth="1" />
      <rect x="13" y="22" width="20" height="7" fill="#EAB308" />
      <ellipse cx="23" cy="22" rx="10" ry="4" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" />
      {/* Front stack */}
      <ellipse cx="34" cy="39" rx="9" ry="3.5" fill="#B45309" />
      <rect x="25" y="33" width="18" height="6" fill="#EAB308" />
      <ellipse cx="34" cy="33" rx="9" ry="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1" />
      <rect x="25" y="27" width="18" height="6" fill="#FACC15" />
      <ellipse cx="34" cy="27" rx="9" ry="3.5" fill="#FEF9C3" stroke="#CA8A04" strokeWidth="1" />
    </svg>
  );
}

export function TrophyWreathIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 110" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="trophyGold" x1="40" y1="12" x2="100" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Left laurel branch */}
      <path d="M40 88C24 76 18 54 26 28" stroke="#EAB308" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="22" cy="70" rx="6" ry="3" transform="rotate(-35 22 70)" fill="#FACC15" />
      <ellipse cx="18" cy="56" rx="6" ry="3" transform="rotate(-15 18 56)" fill="#FACC15" />
      <ellipse cx="20" cy="42" rx="6" ry="3" transform="rotate(10 20 42)" fill="#FACC15" />
      <ellipse cx="28" cy="30" rx="5.5" ry="2.8" transform="rotate(35 28 30)" fill="#FACC15" />
      <ellipse cx="32" cy="80" rx="6" ry="3" transform="rotate(-55 32 80)" fill="#EAB308" />
      {/* Right laurel branch */}
      <path d="M100 88C116 76 122 54 114 28" stroke="#EAB308" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="118" cy="70" rx="6" ry="3" transform="rotate(35 118 70)" fill="#FACC15" />
      <ellipse cx="122" cy="56" rx="6" ry="3" transform="rotate(15 122 56)" fill="#FACC15" />
      <ellipse cx="120" cy="42" rx="6" ry="3" transform="rotate(-10 120 42)" fill="#FACC15" />
      <ellipse cx="112" cy="30" rx="5.5" ry="2.8" transform="rotate(-35 112 30)" fill="#FACC15" />
      <ellipse cx="108" cy="80" rx="6" ry="3" transform="rotate(55 108 80)" fill="#EAB308" />
      {/* Trophy handles */}
      <path d="M48 26H39C39 42 46 50 54 51" stroke="#EAB308" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <path d="M92 26H101C101 42 94 50 86 51" stroke="#EAB308" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      {/* Trophy cup */}
      <path d="M46 18H94V44C94 58 83 68 70 68C57 68 46 58 46 44V18Z" fill="url(#trophyGold)" stroke="#CA8A04" strokeWidth="1.5" />
      {/* Shine */}
      <path d="M54 24V42C54 50 58 55 62 58" stroke="#FEF9C3" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.8" />
      {/* Stem & base */}
      <rect x="65" y="67" width="10" height="14" fill="#D97706" />
      <rect x="54" y="80" width="32" height="7" rx="2" fill="#EAB308" />
      <rect x="48" y="87" width="44" height="8" rx="3" fill="#1E3A8A" />
    </svg>
  );
}

const CAMPUS_BUILDING_IMAGE_URL =
  '/assets/aistudio/Minimalist_Blue_Institutional_Building_Illustration_d4d96ac1.png';

let cachedCutoutDataUrl: string | null = null;
let cutoutPromise: Promise<string> | null = null;

function getTransparentSkyBuildingUrl(): Promise<string> {
  if (cachedCutoutDataUrl) return Promise.resolve(cachedCutoutDataUrl);
  if (cutoutPromise) return cutoutPromise;

  cutoutPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = 720;
        const scale = Math.min(1, targetW / img.width);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(CAMPUS_BUILDING_IMAGE_URL);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;
        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isNearWhite = (idx: number) => {
          const p = idx * 4;
          return data[p] >= 242 && data[p + 1] >= 242 && data[p + 2] >= 242;
        };

        const enqueue = (x: number, y: number) => {
          const idx = y * w + x;
          if (!visited[idx] && isNearWhite(idx)) {
            visited[idx] = 1;
            queue[tail++] = idx;
          }
        };

        // Seed flood-fill strictly from outer edges so interior white building walls remain opaque
        for (let x = 0; x < w; x++) {
          enqueue(x, 0);
          enqueue(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          enqueue(0, y);
          enqueue(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          data[idx * 4 + 3] = 0;

          if (x > 0) enqueue(x - 1, y);
          if (x + 1 < w) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y + 1 < h) enqueue(x, y + 1);
        }

        ctx.putImageData(imageData, 0, 0);
        cachedCutoutDataUrl = canvas.toDataURL('image/png');
        resolve(cachedCutoutDataUrl);
      } catch {
        resolve(CAMPUS_BUILDING_IMAGE_URL);
      }
    };
    img.onerror = () => resolve(CAMPUS_BUILDING_IMAGE_URL);
    img.src = CAMPUS_BUILDING_IMAGE_URL;
  });

  return cutoutPromise;
}

export function CampusBuildingSilhouette({
  variant = 'sidebar',
  className = '',
}: {
  variant?: 'sidebar' | 'header';
  className?: string;
}) {
  const isSidebar = variant === 'sidebar';
  const [cutoutSrc, setCutoutSrc] = React.useState<string>(
    cachedCutoutDataUrl || CAMPUS_BUILDING_IMAGE_URL
  );

  React.useEffect(() => {
    let mounted = true;
    getTransparentSkyBuildingUrl().then((url) => {
      if (mounted) setCutoutSrc(url);
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (isSidebar) {
    return (
      <div className={`overflow-hidden select-none ${className}`} aria-hidden="true">
        <img
          src={cutoutSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain object-bottom drop-shadow-[0_2px_8px_rgba(15,23,42,0.35)]"
        />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden select-none ${className}`} aria-hidden="true">
      <img
        src={cutoutSrc}
        alt=""
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain object-right-bottom"
      />
    </div>
  );
}

interface AvatarStyle {
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  tie?: string;
  glasses?: boolean;
  beard?: boolean;
  cap?: boolean;
}

const AVATAR_PRESETS: Record<string, AvatarStyle> = {
  'avatar-admin': { bg: '#E2E8F0', skin: '#EAB896', hair: '#1E293B', shirt: '#172554', tie: '#2563EB', beard: true },
  'avatar-tareq': { bg: '#DBEAFE', skin: '#DFA67B', hair: '#1E293B', shirt: '#F8FAFC', beard: true, cap: true },
  'avatar-mahmud': { bg: '#E0E7FF', skin: '#E6B48F', hair: '#334155', shirt: '#1E3A8A', tie: '#EAB308', glasses: true, beard: true },
  'avatar-kamrul': { bg: '#DCFCE7', skin: '#D89F74', hair: '#1E293B', shirt: '#0F172A', beard: true, cap: true },
  'avatar-omar': { bg: '#DBEAFE', skin: '#EAB896', hair: '#1E293B', shirt: '#FFFFFF', tie: '#1D4ED8' },
  'avatar-rafsan': { bg: '#E0F2FE', skin: '#F1C5A5', hair: '#0F172A', shirt: '#FFFFFF', tie: '#2563EB' },
  'avatar-mizhab': { bg: '#FEF3C7', skin: '#E4AF89', hair: '#1E293B', shirt: '#FFFFFF', tie: '#0F172A', glasses: true },
  'avatar-aminul': { bg: '#EDE9FE', skin: '#E8B692', hair: '#1E293B', shirt: '#FFFFFF', tie: '#1E40AF' },
  'avatar-abdullah': { bg: '#DCFCE7', skin: '#DFA57C', hair: '#0F172A', shirt: '#FFFFFF', tie: '#2563EB', glasses: true },
  'avatar-samiul': { bg: '#FFEDD5', skin: '#EBB995', hair: '#27272A', shirt: '#FFFFFF', tie: '#0284C7' },
  'avatar-tajim': { bg: '#F1F5F9', skin: '#E2AC84', hair: '#1E293B', shirt: '#FFFFFF', tie: '#1D4ED8' },
  'avatar-nafis': { bg: '#E0E7FF', skin: '#F0C3A2', hair: '#1E293B', shirt: '#FFFFFF', tie: '#3B82F6' },
  'avatar-zayed': { bg: '#DBEAFE', skin: '#DDA278', hair: '#0F172A', shirt: '#FFFFFF', tie: '#1E3A8A' },
  'avatar-farhan': { bg: '#FEF9C3', skin: '#EAB896', hair: '#1E293B', shirt: '#FFFFFF', tie: '#2563EB', glasses: true },
  'avatar-rezaul': { bg: '#E2E8F0', skin: '#DFAA84', hair: '#334155', shirt: '#FFFFFF', tie: '#475569' },
  'avatar-tanvir': { bg: '#E0F2FE', skin: '#E6B28D', hair: '#1E293B', shirt: '#FFFFFF', tie: '#2563EB' },
  'avatar-ashraf': { bg: '#DCFCE7', skin: '#E2AB82', hair: '#1E293B', shirt: '#FFFFFF', tie: '#16A34A' },
  'avatar-ibrahim': { bg: '#EDE9FE', skin: '#ECC0A0', hair: '#1E293B', shirt: '#FFFFFF', tie: '#4F46E5' },
  'avatar-mahfuz': { bg: '#FFEDD5', skin: '#E3AE88', hair: '#0F172A', shirt: '#FFFFFF', tie: '#EA580C' },
  'avatar-saiful': { bg: '#DBEAFE', skin: '#E8B692', hair: '#1E293B', shirt: '#FFFFFF', tie: '#2563EB' },
  'avatar-yusuf': { bg: '#F1F5F9', skin: '#DDA37A', hair: '#1E293B', shirt: '#FFFFFF', tie: '#334155' },
};

export function Avatar({
  preset,
  name,
  size = 'md',
  className = '',
}: {
  preset: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const style = AVATAR_PRESETS[preset] || AVATAR_PRESETS['avatar-omar'];
  const isCustomImage =
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(preset) ||
    preset.startsWith('https://') ||
    preset.startsWith('http://') ||
    preset.startsWith('/uploads/') ||
    preset.startsWith('/assets/');

  const sizeClass = {
    xs: 'w-7 h-7',
    sm: 'w-9 h-9',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-20 h-20',
  }[size];

  if (isCustomImage) {
    return (
      <div
        className={`rounded-full overflow-hidden shrink-0 ring-2 ring-white shadow-xs bg-slate-100 ${sizeClass} ${className}`}
        title={name}
        aria-label={name}
      >
        <img
          src={preset}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 ring-2 ring-white shadow-xs ${sizeClass} ${className}`}
      title={name}
      aria-label={name}
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <rect width="64" height="64" fill={style.bg} />
        {/* Shoulders / Uniform */}
        <path d="M10 64C12 51 20 45 32 45C44 45 52 51 54 64H10Z" fill={style.shirt} />
        {/* Collar & Tie */}
        {style.tie && (
          <>
            <path d="M25 46L32 54L39 46" fill="#E2E8F0" />
            <path d="M30 49H34L35 64H29L30 49Z" fill={style.tie} />
          </>
        )}
        {/* Neck */}
        <rect x="27" y="38" width="10" height="10" rx="4" fill={style.skin} />
        {/* Ears */}
        <circle cx="19" cy="29" r="3.5" fill={style.skin} />
        <circle cx="45" cy="29" r="3.5" fill={style.skin} />
        {/* Face */}
        <rect x="20" y="15" width="24" height="27" rx="11.5" fill={style.skin} />
        {/* Hair or Kufi Cap */}
        {style.cap ? (
          <>
            <path d="M19 23C19 14 25 10 32 10C39 10 45 14 45 23H19Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M20 22H44" stroke="#E2E8F0" strokeWidth="1.5" />
          </>
        ) : (
          <path
            d="M19.5 24C19.5 14.5 25 10.5 32.5 10.5C40 10.5 44.5 15 44.5 23.5C41 19.5 36.5 18 31 18.5C25.5 19 22 21 19.5 24Z"
            fill={style.hair}
          />
        )}
        {/* Eyes */}
        <circle cx="27" cy="28" r="1.6" fill="#1E293B" />
        <circle cx="37" cy="28" r="1.6" fill="#1E293B" />
        {/* Glasses */}
        {style.glasses && (
          <g stroke="#1E293B" strokeWidth="1.4" fill="none">
            <rect x="22.5" y="25" width="8.5" height="6" rx="2" />
            <rect x="33" y="25" width="8.5" height="6" rx="2" />
            <line x1="31" y1="28" x2="33" y2="28" />
          </g>
        )}
        {/* Beard */}
        {style.beard && (
          <path
            d="M21 31C21 38.5 25.8 43 32 43C38.2 43 43 38.5 43 31C41 35 37.5 37 32 37C26.5 37 23 35 21 31Z"
            fill={style.hair}
            fillOpacity="0.88"
          />
        )}
        {/* Friendly smile */}
        <path
          d="M28.5 34.5C29.8 36 34.2 36 35.5 34.5"
          stroke={style.beard ? '#F8FAFC' : '#7C2D12'}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function ActivityIconBadge({
  iconType,
  size = 'md',
}: {
  iconType: ActivityIconType;
  size?: 'sm' | 'md';
}) {
  const configs: Record<ActivityIconType, { bg: string; text: string; icon: React.ReactNode }> = {
    essay: {
      bg: 'bg-[#2563EB]',
      text: 'text-white',
      icon: <FileText className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    story: {
      bg: 'bg-[#7C3AED]',
      text: 'text-white',
      icon: <BookOpen className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    participation: {
      bg: 'bg-[#0D9488]',
      text: 'text-white',
      icon: <Users className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    painting: {
      bg: 'bg-[#EA580C]',
      text: 'text-white',
      icon: <Palette className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    poem: {
      bg: 'bg-[#3B82F6]',
      text: 'text-white',
      icon: <Feather className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    magazine: {
      bg: 'bg-[#0284C7]',
      text: 'text-white',
      icon: <Newspaper className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    debate: {
      bg: 'bg-[#D97706]',
      text: 'text-white',
      icon: <Mic className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
    science: {
      bg: 'bg-[#059669]',
      text: 'text-white',
      icon: <FlaskConical className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />,
    },
  };

  const cfg = configs[iconType] || configs.essay;
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  return (
    <span className={`inline-flex items-center justify-center rounded-full shrink-0 ${dim} ${cfg.bg} ${cfg.text}`}>
      {cfg.icon}
    </span>
  );
}

export function RankMedal({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-b from-[#FDE047] to-[#EAB308] text-white font-extrabold text-sm shadow-xs border border-[#CA8A04]/40 tabular-nums shrink-0">
        1
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-b from-[#CBD5E1] to-[#94A3B8] text-white font-extrabold text-sm shadow-xs border border-[#64748B]/30 tabular-nums shrink-0">
        2
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-b from-[#FDBA74] to-[#D97706] text-white font-extrabold text-sm shadow-xs border border-[#B45309]/30 tabular-nums shrink-0">
        3
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 font-bold text-xs tabular-nums shrink-0">
      #{rank}
    </span>
  );
}
