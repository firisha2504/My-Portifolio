import React from 'react';

/**
 * Vector monogram logo for Firomsa Abdi (FA).
 * Clean geometric mark matching the minimal dark & light portfolio theme.
 */
const FSLogo = ({ size = 36, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`fs-logo ${className}`}
    aria-hidden="true"
  >
    {/* Minimal rounded-square monogram badge */}
    <rect
      x="3"
      y="3"
      width="58"
      height="58"
      rx="14"
      fill="#09090b"
      stroke="#27272a"
      strokeWidth="2.2"
    />

    {/* Crisp geometric F */}
    <path
      d="M15.5 20.5H29.5V25H20.4V30.3H27.8V34.6H20.4V43.5H15.5V20.5Z"
      fill="#fafafa"
    />

    {/* Crisp geometric A */}
    <path
      d="M37.4 20.5H42.6L50.8 43.5H45.6L44 38.4H35.9L34.3 43.5H29.2L37.4 20.5ZM37.2 34.2H42.7L40 25.4L37.2 34.2Z"
      fill="#fafafa"
    />

    {/* Subtle accent dot */}
    <circle cx="51" cy="14" r="3" fill="#38bdf8" />
  </svg>
);

export default FSLogo;
