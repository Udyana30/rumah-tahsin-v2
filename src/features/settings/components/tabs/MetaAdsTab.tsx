"use client"

import * as React from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Loader2, Save, Send, Target } from "lucide-react"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function MetaAdsTab() {
  const { data: initialData, isLoading: fetching, mutate } = useSWR(
    "/api/settings/marketing",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  )

  const [saving, setSaving] = React.useState(false)
  const [testing, setTesting] = React.useState(false)

  const [enabled, setEnabled] = React.useState(false)
  const [pixelId, setPixelId] = React.useState("")
  const [capiToken, setCapiToken] = React.useState("")
  const [testEventCode, setTestEventCode] = React.useState("")

  // Populate state once initialData arrives from SWR cache or API fetch
  React.useEffect(() => {
    if (initialData) {
      setEnabled(!!initialData.enabled)
      setPixelId(initialData.pixelId || "")
      setCapiToken(initialData.capiToken || "")
      setTestEventCode(initialData.testEventCode || "")
    }
  }, [initialData])

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch("/api/settings/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled,
          pixelId,
          capiToken,
          testEventCode,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan")
      toast.success("Pengaturan Meta Ads berhasil disimpan!")
      mutate()
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan")
    } finally {
      setSaving(false)
    }
  }

  const handleTestCapi = async () => {
    setTesting(true)
    try {
      const res = await fetch("/api/settings/marketing/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pixelId,
          capiToken,
          testEventCode,
        }),
      })

      const data = await res.json()
      if (res.ok && data.ok) {
        toast.success("Uji koneksi Meta CAPI berhasil terkirim ke Events Manager!")
      } else {
        toast.error(data.error || "Gagal mengirim event uji coba")
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal melakukan pengujian")
    } finally {
      setTesting(false)
    }
  }

  if (fetching && !initialData) {
    return (
      <div className="flex items-center justify-center py-16">
        <LoadingSpinner label="Memuat Konfigurasi..." size="sm" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-400/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold">Meta Ads</CardTitle>
                <CardDescription className="text-xs">
                  Integrasi Meta Datasets (Pixel & Conversion API) & Traffic Attribution
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-muted/50 px-3 py-1.5 rounded-xl border border-border/50">
              <Label htmlFor="meta-switch" className="text-xs font-semibold cursor-pointer">
                {enabled ? "Aktif" : "Non-Aktif"}
              </Label>
              <Switch
                id="meta-switch"
                checked={enabled}
                onCheckedChange={setEnabled}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">

          <form onSubmit={handleSave} autoComplete="off" name="meta_ads_settings_form" className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pixelId" className="text-xs font-semibold">
                Meta Pixel ID
              </Label>
              <Input
                id="pixelId"
                name="meta_pixel_id_field"
                autoComplete="off"
                placeholder="Contoh: 123456789012345"
                value={pixelId}
                onChange={(e) => setPixelId(e.target.value)}
                className="h-10 text-sm font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                ID Pixel Meta yang didapatkan dari Meta Events Manager.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="capiToken" className="text-xs font-semibold">
                Meta CAPI Access Token (Conversion API)
              </Label>
              <Input
                id="capiToken"
                name="meta_capi_token_field"
                type="password"
                autoComplete="new-password"
                placeholder="Contoh: EAAG..."
                value={capiToken}
                onChange={(e) => setCapiToken(e.target.value)}
                className="h-10 text-sm font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Access token server-side dari Meta Events Manager (Settings → Generate Access Token).
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="testEventCode" className="text-xs font-semibold">
                Test Event Code (Opsional)
              </Label>
              <Input
                id="testEventCode"
                name="meta_test_code_field"
                autoComplete="off"
                placeholder="Contoh: TEST12345"
                value={testEventCode}
                onChange={(e) => setTestEventCode(e.target.value)}
                className="h-10 text-sm font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Kode uji coba event Meta Ads saat melakukan testing di tab Test Events.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleTestCapi}
                disabled={testing || !pixelId || !capiToken}
                className="h-10 text-xs font-semibold gap-2"
              >
                {testing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Uji Koneksi Meta CAPI
              </Button>

              <Button
                type="submit"
                disabled={saving}
                className="h-10 text-xs font-bold gap-2 min-w-[120px]"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Simpan Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

