interface CashDropLogoProps {
  className?: string;
}

export function CashDropLogo({ className = "size-9" }: CashDropLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="cashdrop-bg"
          x1="4"
          y1="4"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#cashdrop-bg)" />
      {/* Droplet + Vault Spark */}
      <path
        d="M20 8.5C20 8.5 12.25 17.1 12.25 22.8C12.25 27.1 15.72 30.5 20 30.5C24.28 30.5 27.75 27.1 27.75 22.8C27.75 17.1 20 8.5 20 8.5Z"
        fill="#ecfdf5"
        fillOpacity="0.16"
        stroke="#34d399"
        strokeWidth="1.8"
      />
      <path
        d="M21.4 15.5L16.8 22.1H20.3L18.8 27.2L23.6 20.5H20L21.4 15.5Z"
        fill="#ffffff"
      />
    </svg>
  );
}
