interface EyePulseLogoProps {
  className?: string;
}

export function EyePulseLogo({ className = 'h-12 w-12' }: EyePulseLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="18" fill="currentColor" fillOpacity="0.14" />
      <path
        d="M8 32C15.5 20.5 23.5 16 32 16C40.5 16 48.5 20.5 56 32C48.5 43.5 40.5 48 32 48C23.5 48 15.5 43.5 8 32Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="9.5" stroke="currentColor" strokeWidth="2.8" />
      <path
        d="M17 32H24L27.5 25L31.5 39L35 28L38 32H47"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
