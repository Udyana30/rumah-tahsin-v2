import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { SessionProvider } from "@/components/session-provider";
import { ResponsiveToaster } from "@/components/responsive-toaster";
import { NetworkStatusProvider } from "@/components/providers/NetworkStatusProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SIM Rumah Tahsin Al Fatih",
  description: "Sistem Informasi Manajemen Lembaga Pendidikan Rumah Tahsin Al Fatih",
  icons: {
    icon: "/RTA.webp",
    shortcut: "/RTA.webp",
    apple: "/RTA.webp",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <NetworkStatusProvider>
              {children}
            </NetworkStatusProvider>
            <ResponsiveToaster />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
