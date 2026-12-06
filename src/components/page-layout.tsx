import * as React from "react"

interface PageLayoutProps {
  title: string
  titleBadge?: React.ReactNode
  titleTestId?: string
  subtitle?: string
  actions?: React.ReactNode // Untuk meletakkan tombol aksi seperti "Cetak Laporan" atau "Refresh"
  children: React.ReactNode
}

export function PageLayout({
  title,
  titleBadge,
  titleTestId,
  subtitle,
  actions,
  children,
}: PageLayoutProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-border/50">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1
              className="text-[22px] font-black leading-tight tracking-tight text-foreground"
              data-testid={titleTestId}
            >
              {title}
            </h1>
            {titleBadge}
          </div>
          {subtitle && (
            <p className="text-sm text-muted-foreground font-medium leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {actions}
          </div>
        )}
      </div>

      {/* Page Content Area */}
      <div className="space-y-6">
        {children}
      </div>
    </div>
  )
}
