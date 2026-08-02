import * as React from "react"

export function ChipIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer Metallic Base */}
      <rect x="0.5" y="0.5" width="43" height="31" rx="5" fill="url(#goldBase)" stroke="#7A5612" strokeWidth="0.8" />
      {/* Outer Boundary Ring */}
      <rect x="3.5" y="3.5" width="37" height="25" rx="3" fill="none" stroke="#63450D" strokeWidth="0.6" opacity="0.85" />
      {/* Contact Pad Grid Cuts */}
      <path d="M15 3.5V28.5M29 3.5V28.5M3.5 16H40.5" stroke="#63450D" strokeWidth="0.65" />
      <path d="M15 10.5H29M15 21.5H29" stroke="#63450D" strokeWidth="0.65" />
      {/* Center Silicon Die Core */}
      <rect x="17" y="10.5" width="10" height="11" rx="2" fill="url(#chipCore)" stroke="#4F3608" strokeWidth="0.5" />
      <defs>
        <linearGradient id="goldBase" x1="0" y1="0" x2="44" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE79A" />
          <stop offset="25%" stopColor="#F7D378" />
          <stop offset="65%" stopColor="#DBA634" />
          <stop offset="100%" stopColor="#B07B14" />
        </linearGradient>
        <linearGradient id="chipCore" x1="17" y1="10.5" x2="27" y2="21.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E9C162" />
          <stop offset="100%" stopColor="#966A12" />
        </linearGradient>
      </defs>
    </svg>
  )
}
