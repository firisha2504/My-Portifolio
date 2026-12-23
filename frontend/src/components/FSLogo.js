import React from 'react';

/**
 * Vector monogram logo for Firomsa (FS).
 * Designed with clean geometric strokes suitable for Navbar, Footer, and overlays.
 */
const FSLogo = ({ size = 36, className = '', showGlow = true }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fs-logo ${className}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="fsGradCyan" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00e5ff" />
        <stop offset="55%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#ffd700" />
      </linearGradient>
      <linearGradient id="fsLetterGrad" x1="14" y1="16" x2="50" y2="48" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="65%" stopColor="#a5f3fc" />
        <stop offset="100%" stopColor="#00e5ff" />
      </linearGradient>
      {showGlow && (
        <filter id="fsSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      )}
    </defs>

    {/* Hexagonal tech frame */}
    <path
      d="M32 4L56 17.5V46.5L32 60L8 46.5V17.5L32 4Z"
      fill="rgba(6, 14, 28, 0.85)"
      stroke="url(#fsGradCyan)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Subtle inner bevel */}
    <path
      d="M32 9.5L51.5 20.5V43.5L32 54.5L12.5 43.5V20.5L32 9.5Z"
      stroke="rgba(0, 229, 255, 0.25)"
      strokeWidth="1"
      strokeLinejoin="round"
    />

    {/* F + S interlocking geometric monogram */}
    <g filter={showGlow ? 'url(#fsSoftGlow)' : undefined}>
      {/* F */}
      <path
        d="M17.5 21H31.5V25.5H22.2V30.4H29.6V34.6H22.2V43H17.5V21Z"
        fill="url(#fsLetterGrad)"
      />
      {/* S */}
      <path
        d="M45.5 25.4C44.2 24.4 42.5 24 40.8 24C38.6 24 37.3 24.9 37.3 26.2C37.3 27.6 38.7 28.2 41.3 28.9C45.1 29.9 47.4 31.6 47.4 35.1C47.4 39.8 43.8 43 38.6 43C35.8 43 33.4 42 31.7 40.5L34 36.8C35.3 37.9 37 38.7 38.8 38.7C41.2 38.7 42.6 37.7 42.6 36.1C42.6 34.5 41.4 33.8 38.6 33C34.9 32 32.6 30.3 32.6 26.8C32.6 22.6 35.8 19.8 40.8 19.8C43.5 19.8 45.7 20.6 47.4 22L45.5 25.4Z"
        fill="url(#fsLetterGrad)"
      />
      {/* Accent spark dot */}
      <circle cx="31.5" cy="42.5" r="1.9" fill="#ffd700" />
    </g>
  </svg>
);

export default FSLogo;
