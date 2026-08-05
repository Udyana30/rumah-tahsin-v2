import type { SVGProps } from "react"

export type IconProps = SVGProps<SVGSVGElement> & { strokeWidth?: number; variant?: "outline" | "colored" }

function Icon({ children, strokeWidth = 1.65, className, width = 20, height = 20, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...props}>
      {children}
    </svg>
  )
}

export function IconDashboard(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="4.5" rx="1.75" />
      <rect x="3" y="14" width="4.5" height="7" rx="1.75" />
      <rect x="11" y="11" width="10" height="10" rx="2" />
      <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function IconPendaftaran(props: IconProps) {
  const sw = Number(props.strokeWidth ?? 1.65)
  return (
    <Icon {...props}>
      <path d="M9 3H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3" />
      <path d="M9 3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9V3z" />
      <line x1="8" y1="11" x2="16" y2="11" />
      <line x1="8" y1="15" x2="13" y2="15" />
      <polyline points="14.5 16.5 16 18 19 14.5" strokeWidth={sw + 0.2} />
    </Icon>
  )
}

export function IconPendaftaranPublik(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M11.5 3a17 17 0 0 0 0 18" />
      <path d="M12.5 3a17 17 0 0 1 0 18" />
    </Icon>
  )
}

export function IconPendaftaranInternal(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="11" width="18" height="10" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function IconSiswa(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="7.5" r="3.5" />
      <path d="M5.5 21a7 7 0 0 1 13 0" />
      <path d="M9.5 6.5l2.5-1.5 2.5 1.5" strokeWidth={Number(props.strokeWidth ?? 1.65) - 0.3} />
    </Icon>
  )
}

export function IconKelas(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M2 8.5L12 3l10 5.5-10 5.5L2 8.5z" />
      <path d="M7 11.2v5c0 2.1 2.24 3.8 5 3.8s5-1.7 5-3.8v-5" />
      <line x1="22" y1="8.5" x2="22" y2="14.5" />
      <circle cx="22" cy="15.5" r="1" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function IconKelompok(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="7" r="3" />
      <circle cx="17" cy="9.5" r="2.5" />
      <path d="M2 21a7 7 0 0 1 14 0" />
      <path d="M17 12.5a5 5 0 0 1 5 5" />
    </Icon>
  )
}

export function IconPembayaran(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2" y="6" width="20" height="14" rx="2.5" />
      <path d="M2 10h20" />
      <path d="M6 15h4" />
      <path d="M15 13.5c1 .9 1 2.3 0 3.2" />
      <path d="M17.5 11.5c2 1.9 2 4.7 0 6.6" />
    </Icon>
  )
}

export function IconLaporan(props: IconProps) {
  const sw = Number(props.strokeWidth ?? 1.65)
  return (
    <Icon {...props}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
      <path d="M14 2v6h6" />
      <polyline points="7 17 10 13 13 15.5 16.5 10" strokeWidth={sw + 0.2} />
      <circle cx="16.5" cy="10" r="1.2" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function IconPengaturan(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </Icon>
  )
}

export function IconSidebarClose(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <polyline points="13 9 11 12 13 15" />
    </Icon>
  )
}

export function IconSidebarOpen(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <polyline points="11 9 13 12 11 15" />
    </Icon>
  )
}

export function IconKelasInduk(props: IconProps) {
  return (
    <Icon {...props}>
      {/* Graduation cap */}
      <path d="M12 2L2 7l10 5 10-5-10-5z" />
      <path d="M6 9v3.5c0 1.5 2.5 2.5 6 2.5s6-1 6-2.5V9" />
      {/* Hierarchy / branching */}
      <path d="M12 15v3" />
      <path d="M8 18h8" />
      <circle cx="8" cy="20" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="16" cy="20" r="1.2" fill="currentColor" stroke="none" />
    </Icon>
  )
}

export function IconSppStatus(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <path d="M8 14h.01" />
      <path d="M12 14h.01" />
      <path d="M16 14h.01" />
      <path d="M8 18h.01" />
      <path d="M12 18h.01" />
      <path d="M16 18h.01" />
    </Icon>
  )
}

export function IconPaymentVerification(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="M9 11l2 2 4-4" />
    </Icon>
  )
}

export function IconPaymentAudit(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l4 2" />
    </Icon>
  )
}

export function IconWhatsApp({ variant = "outline", ...props }: IconProps) {
  const width = props.width ?? 20
  const height = props.height ?? 20

  if (variant === "colored") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={width}
        height={height}
        viewBox="0 0 24 24"
        fill="none"
        className={props.className}
        {...props}
      >
        <rect width="24" height="24" rx="6" fill="#25D366" />
        <g transform="translate(3.84, 3.84) scale(0.68)">
          <path
            fill="#FFFFFF"
            d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.703 1.456h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
          />
        </g>
      </svg>
    )
  }

  // Outline variant (default) - crisp 100% authentic WhatsApp logo outline with fill="currentColor"
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={props.className}
      aria-hidden="true"
      {...props}
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.703 1.456h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

export function IconNis(props: IconProps) {
  return (
    <Icon {...props}>
      {/* Person silhouette — the "who" */}
      <circle cx="7.5" cy="7" r="3.5" />
      <path d="M2 21v-1a6.5 6.5 0 0 1 6.5-6.5h.5" />
      {/* Hash (#) mark — universal symbol for a numbered ID/identifier */}
      <line x1="16"   y1="7"    x2="16"   y2="17"  />
      <line x1="20"   y1="7"    x2="20"   y2="17"  />
      <line x1="13.5" y1="11"   x2="22.5" y2="11"  />
      <line x1="13.5" y1="14.5" x2="22.5" y2="14.5" />
    </Icon>
  )
}

export function IconUserSwitch(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="7" r="3.5" />
      <path d="M3 19a6 6 0 0 1 10.5-3.8" />
      <path d="M16 19l3-3-3-3" />
      <path d="M21 16h-6" />
    </Icon>
  )
}


/** Clock layered on a payment card — communicates "payment awaiting action" */
export function IconSppPending(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2" y="6" width="14" height="10" rx="2" />
      <path d="M2 10h14" />
      <path d="M6 14h3" />
      <circle cx="18" cy="12" r="4" />
      <path d="M18 10.5v1.5l1 1" strokeWidth={Number(props.strokeWidth ?? 1.65) + 0.1} />
    </Icon>
  )
}

/** Clipboard with a pulsing dot — communicates "new registration awaiting review" */
export function IconRegistrationPending(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M9 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-3" />
      <path d="M9 3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1H9V3z" />
      <line x1="8" y1="11" x2="13" y2="11" />
      <line x1="8" y1="15" x2="11" y2="15" />
      <circle cx="17" cy="15" r="2.5" fill="currentColor" stroke="none" opacity="0.9" />
    </Icon>
  )
}

/** Calendar with a magic/sync sparkle — communicates automatic period tracking by current date */
export function IconAutoPeriode(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="3" y="4" width="18" height="18" rx="2.5" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <circle cx="12" cy="15" r="2" />
    </Icon>
  )
}

export function IconStaff(props: IconProps) {
  const sw = Number(props.strokeWidth ?? 1.65)
  return (
    <Icon {...props}>
      {/* Head */}
      <circle cx="9" cy="7.5" r="3.5" />
      {/* Body / Shoulders */}
      <path d="M2 20.5v-1.5a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1.5" />
      {/* Verified Checkmark */}
      <polyline points="15.5 12 17.5 14 21.5 10" strokeWidth={sw + 0.25} />
    </Icon>
  )
}
