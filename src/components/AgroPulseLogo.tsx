import React from 'react';

export const AgroPulseLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 128 128"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="128" height="128" rx="28" fill="#14532D" />
    <path
      d="M96 30C62 30 34 52 34 84C34 91 35.5 96.5 38 100C42 98 48 93 52 88C68 92 89 80 95 57C97.5 47.5 98 37.5 96 30Z"
      fill="#22C55E"
      fillOpacity="0.22"
      stroke="#86EFAC"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M35 96L54 74L63 82L75 56L84 68L95 54"
      stroke="#FFFFFF"
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="95" cy="54" r="4.5" fill="#86EFAC" />
  </svg>
);
