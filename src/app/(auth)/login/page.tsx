"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { motion, AnimatePresence } from "framer-motion"
import { signIn, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Mail, 
  Lock, 
  Loader2,
  ArrowRight, 
  BookOpenCheck,
  UserPlus,
  CreditCard
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/loading-spinner"
import { AuthPanelFrame } from "@/components/auth-panel-frame"

export default function LoginPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [loginError, setLoginError] = React.useState("")
  const [loginLoading, setLoginLoading] = React.useState(false)
  const [isAnimating, setIsAnimating] = React.useState(false)
  const [isClosing, setIsClosing] = React.useState(false)

  // Redirect if already logged in (and not currently running the doors animation)
  React.useEffect(() => {
    if (status === "authenticated" && !isAnimating) {
      router.replace("/")
    }
  }, [status, router, isAnimating])

  // Check if we just logged out to trigger the doors closing animation
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      if (params.get("action") === "logout") {
        setIsClosing(true)
        window.history.replaceState({}, document.title, window.location.pathname)
      }
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError("")
    setLoginLoading(true)

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email: email.toLowerCase().trim(),
        password
      })

      if (result?.error) {
        setLoginError("Email atau kata sandi salah. Silakan coba lagi.")
        setLoginLoading(false)
      } else {
        setIsAnimating(true)
        setLoginLoading(false)
      }
    } catch (err) {
      setLoginError("Terjadi kesalahan sistem. Silakan coba beberapa saat lagi.")
      setLoginLoading(false)
    }
  }

  if (status === "loading") {
    return (
      <AuthPanelFrame>
        <LoadingSpinner label="Menghubungkan Sesi" size="lg" />
      </AuthPanelFrame>
    )
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center bg-background select-none">
      
      {/* Revealed behind the doors as they split open */}
      {isAnimating && (
        <div className="absolute inset-0 flex items-center justify-center z-0 animate-pulse">
          <LoadingSpinner label="Menghubungkan Sesi" size="lg" />
        </div>
      )}
      {/* Left Door - Brand Panel */}
      <motion.div
        initial={{ x: isClosing ? "-100%" : 0 }}
        animate={isAnimating ? { x: "-100%" } : { x: 0 }}
        transition={{ duration: 1.2, ease: [0.85, 0, 0.15, 1] }}
        onAnimationComplete={() => {
          if (isAnimating) {
            router.replace("/")
          }
          if (isClosing) {
            setIsClosing(false)
          }
        }}
        className="fixed left-0 top-0 bottom-0 w-[50vw] z-40 flex flex-col justify-between p-12 overflow-hidden shadow-[10px_0_40px_rgba(0,0,0,0.2)]"
      >
        {/* Glossy pink gradient background layers — identical to Sidebar */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-b from-rose-500 via-rose-400 to-pink-500 dark:from-rose-900 dark:via-pink-950 dark:to-slate-900" />
          {/* Top gloss sheen */}
          <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/30 to-transparent dark:from-white/8" />
          {/* Ambient glow blob */}
          <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-rose-300/40 dark:bg-rose-700/20 blur-3xl" />
          {/* Right edge highlight */}
          <div className="absolute top-0 right-0 bottom-0 w-px bg-white/25" />
        </div>

        {/* Brand content (only on large screens) */}
        <div className="hidden lg:flex flex-col justify-between h-full relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 backdrop-blur flex items-center justify-center p-1.5 overflow-hidden shadow-xs">
              <img src="/RTA.webp" alt="Rumah Tahsin Al Fatih Logo" className="w-full h-full object-contain" />
            </div>
            <div className="text-lg font-bold tracking-tight text-white">Rumah Tahsin Al Fatih</div>
          </div>

          <div>
            <BookOpenCheck className="w-14 h-14 text-white mb-6" strokeWidth={1.5} />
            <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
              Sistem Akademik<br />& Keuangan
            </h2>
            <p className="mt-4 text-white/80 text-sm max-w-md leading-relaxed">
              Kelola data siswa, verifikasi pembayaran SPP, dan rekapitulasi laporan dengan satu antarmuka yang ergonomis.
            </p>
          </div>

          <div className="text-xs text-white/60 font-semibold tracking-wider uppercase">
            © 2026 Rumah Tahsin Al Fatih · Versi 1.0
          </div>
        </div>
      </motion.div>

      {/* Right Door - Login Form Panel */}
      <motion.div
        initial={{ x: isClosing ? "100%" : 0 }}
        animate={isAnimating ? { x: "100%" } : { x: 0 }}
        transition={{ duration: 1.2, ease: [0.85, 0, 0.15, 1] }}
        className="fixed right-0 top-0 bottom-0 w-[50vw] bg-card border-l border-border/10 z-40 flex items-center justify-center p-12 shadow-[-10px_0_30px_rgba(0,0,0,0.15)] dark:shadow-[-10px_0_30px_rgba(0,0,0,0.5)]"
      >
        {/* Desktop form container (only visible on lg screens) */}
        <div className="hidden lg:block w-full max-w-sm z-10">
          <AnimatePresence>
            {!isAnimating && !isClosing && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
              >
                <LoginForm 
                  email={email} 
                  setEmail={setEmail} 
                  password={password} 
                  setPassword={setPassword} 
                  loginError={loginError} 
                  loginLoading={loginLoading} 
                  handleLogin={handleLogin}
                  isMobile={false}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Thin middle divider (no glow) */}
      <motion.div
        initial={{ opacity: 1 }}
        animate={isAnimating ? { opacity: 0 } : { opacity: 1 }}
        className="fixed left-1/2 -translate-x-1/2 top-0 bottom-0 w-[1px] bg-border/20 z-45"
      />

      {/* Centered Mobile/Tablet Form Container (hidden on lg screens) */}
      <AnimatePresence>
        {!isAnimating && !isClosing && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden absolute inset-0 z-50 flex items-center justify-center p-6 bg-background/80 backdrop-blur-xs"
          >
            <div className="w-full max-w-sm p-8 bg-card border border-border/40 rounded-2xl shadow-outset">
              <LoginForm 
                email={email} 
                setEmail={setEmail} 
                password={password} 
                setPassword={setPassword} 
                loginError={loginError} 
                loginLoading={loginLoading} 
                handleLogin={handleLogin}
                isMobile={true}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface LoginFormProps {
  email: string
  setEmail: (val: string) => void
  password: string
  setPassword: (val: string) => void
  loginError: string
  loginLoading: boolean
  handleLogin: (e: React.FormEvent) => void
  isMobile: boolean
}

function LoginForm({ 
  email, 
  setEmail, 
  password, 
  setPassword, 
  loginError, 
  loginLoading, 
  handleLogin,
  isMobile 
}: LoginFormProps) {
  return (
    <div className="w-full text-foreground">
      {/* Brand logo header (only shown on mobile) */}
      {isMobile && (
        <div className="flex items-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center p-1.5 overflow-hidden shrink-0">
            <img src="/RTA.webp" alt="Rumah Tahsin Al Fatih Logo" className="w-full h-full object-contain" />
          </div>
          <div className="text-base font-bold tracking-tight">
            Rumah Tahsin Al Fatih
          </div>
        </div>
      )}

      <h1 className="text-3xl font-extrabold tracking-tight">
        Selamat Datang
      </h1>
      <p className="mt-2 text-sm text-muted-foreground font-medium">
        Silakan masuk dengan akun Anda untuk melanjutkan.
      </p>

      <form onSubmit={handleLogin} className="mt-8 space-y-5">
        {loginError && (
          <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold flex items-start gap-2">
            <span className="shrink-0 mt-0.5">⚠️</span>
            <span>{loginError}</span>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
            Email
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@alfatih.id"
            required
            leftIcon={<Mail className="h-4.5 w-4.5" />}
            className="rounded-xl"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-extrabold text-muted-foreground uppercase tracking-wider">
            Kata Sandi
          </label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            leftIcon={<Lock className="h-4.5 w-4.5" />}
            className="rounded-xl"
          />
        </div>

        <Button
          type="submit"
          disabled={loginLoading}
          className="w-full h-11 bg-primary hover:bg-primary/95 text-primary-foreground rounded-xl font-bold gap-2 flex items-center justify-center cursor-pointer shadow-xs"
        >
          {loginLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Masuk</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </form>

      {/* Public Service Secondary Buttons (Styled like OAuth / iAuth buttons) */}
      <div className="mt-6 space-y-3">
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border/40" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-extrabold tracking-wider">
            <span className="bg-card px-2.5 text-muted-foreground">Layanan Publik</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Link href="/daftar" className="w-full">
            <Button
              type="button"
              variant="outline"
              className="w-full h-10 rounded-xl border-border/60 bg-background hover:bg-accent text-xs font-bold gap-2 flex items-center justify-center cursor-pointer shadow-2xs transition-all hover:border-primary/40"
            >
              <UserPlus className="w-4 h-4 text-primary shrink-0" />
              <span>Pendaftaran Online</span>
            </Button>
          </Link>

          <Link href="/bayar-spp" className="w-full">
            <Button
              type="button"
              variant="outline"
              className="w-full h-10 rounded-xl border-border/60 bg-background hover:bg-accent text-xs font-bold gap-2 flex items-center justify-center cursor-pointer shadow-2xs transition-all hover:border-primary/40"
            >
              <CreditCard className="w-4 h-4 text-primary shrink-0" />
              <span>Pembayaran SPP</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
