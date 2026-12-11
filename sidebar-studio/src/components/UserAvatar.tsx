import React from 'react';

interface UserAvatarProps {
  size?: number;
  variant?: 'brooklyn' | 'mia' | 'ronald';
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  size = 34,
  variant = 'brooklyn',
  className = '',
}) => {
  const palettes = {
    brooklyn: {
      bg: '#E8EDF5',
      shirt: '#93A8C8',
      skin: '#8D5B4C',
      hair: '#1D1D20',
      beard: '#1D1D20',
    },
    mia: {
      bg: '#DDE5EE',
      shirt: '#2F3640',
      skin: '#E6BAA3',
      hair: '#2B1E1A',
      beard: 'transparent',
    },
    ronald: {
      bg: '#E5EAF2',
      shirt: '#475569',
      skin: '#9D6B53',
      hair: '#18181B',
      beard: '#18181B',
    },
  };

  const p = palettes[variant];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 rounded-full ${className}`}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="32" fill={p.bg} />
      <mask
        id={`avatar-mask-${variant}`}
        style={{ maskType: 'alpha' }}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="64"
        height="64"
      >
        <circle cx="32" cy="32" r="32" fill="#FFFFFF" />
      </mask>
      <g mask={`url(#avatar-mask-${variant})`}>
        {/* Shoulders / Shirt */}
        <path
          d="M12 64C12 51.2975 20.9543 44 32 44C43.0457 44 52 51.2975 52 64H12Z"
          fill={p.shirt}
        />
        <path d="M27 44L32 51L37 44H27Z" fill="#FFFFFF" fillOpacity="0.85" />
        {/* Neck */}
        <rect x="27" y="36" width="10" height="11" rx="4" fill={p.skin} />
        {/* Hair Back for Mia */}
        {variant === 'mia' && (
          <path
            d="M17 28C17 17 23 11 32 11C41 11 47 17 47 28V44H17V28Z"
            fill={p.hair}
          />
        )}
        {/* Head */}
        <ellipse cx="32" cy="27" rx="11.5" ry="13" fill={p.skin} />
        {/* Hair Top */}
        {variant === 'mia' ? (
          <path
            d="M20 26C20.5 17 25.5 12 32 12C38.5 12 43.5 17 44 26C41 21 37 19 32 19C27 19 23 21 20 26Z"
            fill={p.hair}
          />
        ) : (
          <path
            d="M20.5 25C20.5 16.5 25.5 12.5 32 12.5C38.5 12.5 43.5 16.5 43.5 25C41 20.5 37 19.5 32 19.5C27 19.5 23 20.5 20.5 25Z"
            fill={p.hair}
          />
        )}
        {/* Eyes */}
        <circle cx="27.8" cy="26.5" r="1.25" fill="#1F1A18" />
        <circle cx="36.2" cy="26.5" r="1.25" fill="#1F1A18" />
        {/* Smile */}
        <path
          d="M28.5 32.5C29.5 33.8 34.5 33.8 35.5 32.5"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Subtle beard */}
        {variant !== 'mia' && (
          <path
            d="M23 30C23.5 35.5 27.5 38.5 32 38.5C36.5 38.5 40.5 35.5 41 30C40 34 36.5 36.5 32 36.5C27.5 36.5 24 34 23 30Z"
            fill={p.beard}
            fillOpacity="0.45"
          />
        )}
      </g>
    </svg>
  );
};
