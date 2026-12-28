import React from 'react';

interface EchoLogoProps {
  size?: number;
  className?: string;
}

/**
 * Echo's unified brand mark: a solid moment dot radiating three fading echo arcs.
 * Uses `currentColor` so it adapts seamlessly across light, dark, and glass surfaces.
 */
export function EchoLogo({ size = 24, className }: EchoLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="16" r="3.1" fill="currentColor" />
      <path
        d="M12.24 11.76A6 6 0 0 1 12.24 20.24"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M15.78 8.22A11 11 0 0 1 15.78 23.78"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M19.31 4.69A16 16 0 0 1 19.31 27.31"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.42"
      />
    </svg>
  );
}
