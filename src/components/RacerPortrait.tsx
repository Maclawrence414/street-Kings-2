import React, { useState } from 'react';
import { RacerCharacter } from '../game/types';

interface RacerPortraitProps {
  racer: RacerCharacter;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const RacerPortrait: React.FC<RacerPortraitProps> = ({
  racer,
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const dims =
    size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-28 h-28' : 'w-16 h-16';

  if (racer.portraitUrl && !imgError) {
    return (
      <div
        className={`${dims} relative overflow-hidden rounded-lg bg-slate-900 border border-white/15 shrink-0 ${className}`}
      >
        <img
          src={racer.portraitUrl}
          alt={racer.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  // Stylized illustrated SVG character portrait for Dante Cruz & Aria Sterling (or image fallback)
  const { primary, secondary, hair, skin } = racer.outfitColors;
  return (
    <div
      className={`${dims} relative overflow-hidden rounded-lg bg-slate-900 border border-white/15 shrink-0 flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <defs>
          <linearGradient id={`bg-${racer.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor={primary} stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill={`url(#bg-${racer.id})`} />
        {/* Racing jacket shoulders */}
        <path
          d="M12 100 C16 74, 30 68, 50 68 C70 68, 84 74, 88 100 Z"
          fill={primary}
        />
        <path d="M35 69 L50 88 L65 69" fill="none" stroke={secondary} strokeWidth="4" />
        {/* Neck */}
        <rect x="43" y="54" width="14" height="18" rx="4" fill={skin} />
        {/* Hair back for female */}
        {racer.gender === 'Female' && (
          <path d="M26 36 C24 58, 30 70, 36 72 L64 72 C70 70, 76 58, 74 36 Z" fill={hair} />
        )}
        {/* Head */}
        <ellipse cx="50" cy="40" rx="17" ry="20" fill={skin} />
        {/* Hair top */}
        <path
          d="M32 36 C32 20, 44 15, 52 16 C64 17, 69 26, 68 37 C63 29, 54 27, 45 29 C39 30, 35 33, 32 36 Z"
          fill={hair}
        />
        {/* Eyes & confident brows */}
        <path d="M39 38 L45 39" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M55 39 L61 38" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="42" cy="42" r="1.9" fill="#0F172A" />
        <circle cx="58" cy="42" r="1.9" fill="#0F172A" />
        {/* Smirk */}
        <path
          d="M44 50 Q50 54 57 49"
          fill="none"
          stroke="#7C2D12"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
