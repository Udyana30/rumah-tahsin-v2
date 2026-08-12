import * as React from "react"
import { 
  Type, AlignLeft, Hash, ChevronDown, CircleDot, CheckSquare, 
  Upload, Plus, Trash2, ArrowUp, ArrowDown, Undo, Redo
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectTrigger, SelectValue } from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem 
} from "@/components/ui/dropdown-menu"
import { FileUpload } from "@/components/ui/file-upload"
import { FormFieldSchema } from "../types"

export const FIELD_TYPE_COLORS: Record<string, { bg: string, text: string, border: string }> = {
  text: { bg: "bg-blue-50 dark:bg-blue-950/20", text: "text-blue-600 dark:text-blue-400", border: "border-blue-200 dark:border-blue-900/50" },
  textarea: { bg: "bg-indigo-50 dark:bg-indigo-950/20", text: "text-indigo-600 dark:text-indigo-400", border: "border-indigo-200 dark:border-indigo-900/50" },
  number: { bg: "bg-amber-50 dark:bg-amber-950/20", text: "text-amber-600 dark:text-amber-400", border: "border-amber-200 dark:border-amber-900/50" },
  dropdown: { bg: "bg-purple-50 dark:bg-purple-950/20", text: "text-purple-600 dark:text-purple-400", border: "border-purple-200 dark:border-purple-900/50" },
  radio: { bg: "bg-pink-50 dark:bg-pink-950/20", text: "text-pink-600 dark:text-pink-400", border: "border-pink-200 dark:border-pink-900/50" },
  checkbox: { bg: "bg-emerald-50 dark:bg-emerald-950/20", text: "text-emerald-600 dark:text-emerald-400", border: "border-emerald-200 dark:border-emerald-900/50" },
  file: { bg: "bg-cyan-50 dark:bg-cyan-950/20", text: "text-cyan-600 dark:text-cyan-400", border: "border-cyan-200 dark:border-cyan-900/50" },
}

export const FIELD_TYPES = [
  { type: "text", label: "Text Pendek", icon: Type },
  { type: "textarea", label: "Text Panjang", icon: AlignLeft },
  { type: "number", label: "Angka", icon: Hash },
  { type: "dropdown", label: "Dropdown", icon: ChevronDown },
  { type: "radio", label: "Radio Button", icon: CircleDot },
  { type: "checkbox", label: "Checkbox", icon: CheckSquare },
  { type: "file", label: "Upload File", icon: Upload },
] as const

const makeNewField = (type: FormFieldSchema["type"], existingSchema: FormFieldSchema[] = []): FormFieldSchema => {
  const defaultLabel = type === "file" ? "Upload Berkas" : "Pertanyaan Baru"
  let slug = defaultLabel.toLowerCase().trim().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "")
  if (!slug) slug = "field"

  let candidateId = `f_${slug}`
  let counter = 1
  const existingIds = new Set((existingSchema || []).map((f) => f.id))
  while (existingIds.has(candidateId)) {
    candidateId = `f_${slug}_${counter}`
    counter++
  }

  return {
    id: candidateId,
    type,
    label: defaultLabel,
    placeholder: "",
    required: false,
    options: ["dropdown", "radio", "checkbox"].includes(type) ? ["Opsi 1", "Opsi 2"] : []
  }
}

interface ClassFormBuilderTabProps {
  formSchema: FormFieldSchema[]
  onChange: (newSchema: FormFieldSchema[]) => void
}

export function ClassFormBuilderTab({ formSchema, onChange }: ClassFormBuilderTabProps) {
  const [justAddedId, setJustAddedId] = React.useState<string | null>(null)
  const [history, setHistory] = React.useState<FormFieldSchema[][]>([formSchema])
  const [pointer, setPointer] = React.useState<number>(0)
  const [isFabOpen, setIsFabOpen] = React.useState(false)

  // Sync history when formSchema changes from outside (e.g., reset or load)
  const [prevSerializedSchema, setPrevSerializedSchema] = React.useState<string>(JSON.stringify(formSchema))
  
  React.useEffect(() => {
    const currentSerialized = JSON.stringify(formSchema)
    if (currentSerialized !== prevSerializedSchema) {
      setPrevSerializedSchema(currentSerialized)
      const currentPointerSerialized = history[pointer] ? JSON.stringify(history[pointer]) : ""
      if (currentSerialized !== currentPointerSerialized) {
        setHistory([formSchema])
        setPointer(0)
      }
    }
  }, [formSchema, history, pointer, prevSerializedSchema])

  const updateSchemaWithHistory = (nextSchema: FormFieldSchema[]) => {
    const newHistory = history.slice(0, pointer + 1)
    newHistory.push(nextSchema)
    setHistory(newHistory)
    setPointer(newHistory.length - 1)
    onChange(nextSchema)
  }

  const handleUndo = React.useCallback(() => {
    if (pointer > 0) {
      const prevPointer = pointer - 1
      setPointer(prevPointer)
      onChange(history[prevPointer])
    }
  }, [pointer, history, onChange])

  const handleRedo = React.useCallback(() => {
    if (pointer < history.length - 1) {
      const nextPointer = pointer + 1
      setPointer(nextPointer)
      onChange(history[nextPointer])
    }
  }, [pointer, history, onChange])

  // Keyboard shortcut listener
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey
      const isShift = e.shiftKey
      
      if (isCtrl) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault()
          if (isShift) {
            handleRedo()
          } else {
            handleUndo()
          }
        } else if (e.key.toLowerCase() === "y") {
          e.preventDefault()
          handleRedo()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [handleUndo, handleRedo])

  // Default text field initialization when user explicitly clears or visits empty schema
  const hasInitializedRef = React.useRef(false)
  React.useEffect(() => {
    if (formSchema.length === 0 && !hasInitializedRef.current) {
      hasInitializedRef.current = true
    }
  }, [formSchema])

  const handleAddField = (type: FormFieldSchema["type"]) => {
    const field = makeNewField(type, formSchema)
    const nextSchema = [...formSchema, field]
    updateSchemaWithHistory(nextSchema)
    setJustAddedId(field.id)
  }

  const handleUpdateField = (idx: number, updates: Partial<FormFieldSchema>) => {
    const nextSchema = [...formSchema]
    nextSchema[idx] = { ...nextSchema[idx], ...updates } as FormFieldSchema
    updateSchemaWithHistory(nextSchema)
  }

  const handleRemoveField = (idx: number) => {
    const nextSchema = formSchema.filter((_, i) => i !== idx)
    updateSchemaWithHistory(nextSchema)
  }

  const handleMoveField = (idx: number, direction: number) => {
    const nextSchema = [...formSchema]
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= nextSchema.length) return
    
    // Swap items
    const temp = nextSchema[idx]
    nextSchema[idx] = nextSchema[targetIdx]
    nextSchema[targetIdx] = temp
    updateSchemaWithHistory(nextSchema)
  }

  return (
    <div 
      className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-6 rounded-2xl space-y-6 relative pb-24" 
      data-testid="class-form-builder-tab"
    >
      
      {/* Header tab dan deskripsi */}
      <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-4">
        <div>
          <h3 className="text-sm font-black text-foreground">Formulir Pendaftaran Kelas</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Buat dan susun kustomisasi kolom formulir pendaftaran yang wajib diisi oleh calon pendaftar kelas ini.
          </p>
        </div>
        
        {/* Aksi Undo / Redo */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleUndo}
            disabled={pointer === 0}
            title="Undo (Ctrl+Z)"
            className="w-8 h-8 rounded-lg bg-background border-black/5 dark:border-white/5 hover:bg-foreground/5 transition-all text-muted-foreground disabled:opacity-30 animate-all duration-250"
          >
            <Undo className="w-3.5 h-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleRedo}
            disabled={pointer === history.length - 1}
            title="Redo (Ctrl+Shift+Z)"
            className="w-8 h-8 rounded-lg bg-background border-black/5 dark:border-white/5 hover:bg-foreground/5 transition-all text-muted-foreground disabled:opacity-30 animate-all duration-250"
          >
            <Redo className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* List of Form Fields */}
      <div className="space-y-4" data-testid="form-fields-list">
        {formSchema.map((field, idx) => (
          <FieldEditorItem
            key={field.id}
            idx={idx}
            field={field}
            totalCount={formSchema.length}
            onUpdate={(u) => handleUpdateField(idx, u)}
            onRemove={() => handleRemoveField(idx)}
            onMove={(dir) => handleMoveField(idx, dir)}
            isFocused={justAddedId === field.id}
            onFocused={() => setJustAddedId(null)}
          />
        ))}

        {formSchema.length === 0 && (
          <div className="border border-dashed border-border/15 rounded-2xl bg-card/10 py-16 text-center text-xs font-semibold text-muted-foreground animate-pulse">
            Menyiapkan formulir...
          </div>
        )}
      </div>

      {/* Floating Action Button (FAB) Speed Dial */}
      <div className="absolute bottom-6 right-6 z-40">
        {/* Backdrop overlay to close FAB when clicking outside */}
        {isFabOpen && (
          <div 
            className="fixed inset-0 z-30 cursor-default bg-black/5 dark:bg-black/10 backdrop-blur-[1px]" 
            onClick={() => setIsFabOpen(false)} 
          />
        )}
        
        <div className="relative z-40 flex flex-col items-end">
          {/* Opsi Tipe Field (Muncul ke Atas) */}
          {isFabOpen && (
            <div className="mb-3 flex flex-col gap-2 z-50 items-end animate-in fade-in slide-in-from-bottom-5 duration-200">
              {FIELD_TYPES.map((f) => {
                const tColors = FIELD_TYPE_COLORS[f.type] || FIELD_TYPE_COLORS.text
                return (
                  <button
                    key={f.type}
                    type="button"
                    data-testid={`add-field-${f.type}`}
                    onClick={() => {
                      handleAddField(f.type)
                      setIsFabOpen(false)
                    }}
                    className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl border shadow-[2px_4px_10px_rgba(0,0,0,0.05)] hover:scale-[1.03] active:scale-95 transition-all text-xs font-bold cursor-pointer whitespace-nowrap ${tColors.bg} ${tColors.text} ${tColors.border}`}
                  >
                    <span className="text-[9px] font-black uppercase tracking-wider">
                      {f.label}
                    </span>
                    <div className="w-6 h-6 rounded-lg bg-current/10 flex items-center justify-center shrink-0">
                      <f.icon className="w-3.5 h-3.5" />
                    </div>
                  </button>
                )
              })}
            </div>
          )}
          
          {/* Main Toggle Button */}
          <button
            type="button"
            onClick={() => setIsFabOpen(!isFabOpen)}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer shadow-[4px_4px_10px_rgba(0,0,0,0.15),-4px_-4px_10px_rgba(255,255,255,0.7)] dark:shadow-[4px_4px_10px_rgba(0,0,0,0.4),-4px_-4px_10px_rgba(255,255,255,0.05)] border border-black/5 dark:border-white/5 focus:outline-none z-50 ${
              isFabOpen
                ? "bg-gradient-to-r from-red-500 to-rose-600 text-white rotate-45"
                : "bg-gradient-to-r from-primary to-pink-600 text-white hover:scale-105 active:scale-95"
            }`}
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>

    </div>
  )
}

interface FieldEditorItemProps {
  idx: number
  field: FormFieldSchema
  totalCount: number
  onUpdate: (updates: Partial<FormFieldSchema>) => void
  onRemove: () => void
  onMove: (dir: number) => void
  isFocused: boolean
  onFocused: () => void
}

function FieldEditorItem({
  idx,
  field,
  totalCount,
  onUpdate,
  onRemove,
  onMove,
  isFocused,
  onFocused
}: FieldEditorItemProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const activeType = FIELD_TYPES.find((t) => t.type === field.type)

  React.useEffect(() => {
    if (isFocused && inputRef.current) {
      inputRef.current.focus()
      onFocused()
    }
  }, [isFocused, onFocused])

  return (
    <div 
      className="bg-[#e4e8f1]/60 dark:bg-[#121620]/60 shadow-[inset_1px_1px_3px_rgba(0,0,0,0.06),_1px_1px_3px_rgba(255,255,255,0.6)] dark:shadow-[inset_1.5px_1.5px_3px_rgba(0,0,0,0.4),_1px_1px_2px_rgba(255,255,255,0.02)] border border-black/5 dark:border-white/5 p-6 rounded-2xl flex gap-4 transition-all duration-250"
      data-testid={`field-${field.id}`}
    >
      {/* Up/Down order reordering buttons */}
      <div className="flex flex-col gap-1.5 shrink-0 justify-center">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={idx === 0}
          className="w-6 h-6 rounded-lg bg-background border border-border/10 flex items-center justify-center disabled:opacity-30 hover:bg-foreground/5 cursor-pointer active:scale-90"
        >
          <ArrowUp className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={idx === totalCount - 1}
          className="w-6 h-6 rounded-lg bg-background border border-border/10 flex items-center justify-center disabled:opacity-30 hover:bg-foreground/5 cursor-pointer active:scale-90"
        >
          <ArrowDown className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      {/* Editor Body */}
      <div className="flex-1 space-y-4">
        
        {/* Row 1: Type icon, Type selector dropdown and Delete button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[9px] font-black uppercase tracking-wider transition-all duration-200 cursor-pointer active:scale-95 shadow-[1px_1px_3px_rgba(0,0,0,0.05)] ${
                    (FIELD_TYPE_COLORS[field.type] || FIELD_TYPE_COLORS.text).bg
                  } ${
                    (FIELD_TYPE_COLORS[field.type] || FIELD_TYPE_COLORS.text).text
                  } ${
                    (FIELD_TYPE_COLORS[field.type] || FIELD_TYPE_COLORS.text).border
                  }`}
                >
                  {activeType && <activeType.icon className="w-3.5 h-3.5" />}
                  <span>{activeType?.label || "Pilih Tipe"}</span>
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="rounded-xl border border-black/5 dark:border-white/5 bg-white dark:bg-[#1a202c] p-1.5 shadow-xl min-w-[170px] z-50">
                {FIELD_TYPES.map((t) => {
                  const tColors = FIELD_TYPE_COLORS[t.type] || FIELD_TYPE_COLORS.text
                  const Icon = t.icon
                  const isSelected = field.type === t.type
                  return (
                    <DropdownMenuItem
                      key={t.type}
                      onClick={() => {
                        const newType = t.type
                        const updates: Partial<FormFieldSchema> = { type: newType }
                        if (
                          ["dropdown", "radio", "checkbox"].includes(newType) &&
                          (!field.options || field.options.length === 0)
                        ) {
                          updates.options = ["Opsi 1", "Opsi 2"]
                        }
                        onUpdate(updates)
                      }}
                      className={`flex items-center gap-2.5 px-3 py-1.5 text-[9px] font-black uppercase tracking-wider rounded-lg cursor-pointer transition-all duration-150 ${
                        isSelected
                          ? `${tColors.bg} ${tColors.text} shadow-sm`
                          : "text-foreground hover:bg-black/5 dark:hover:bg-white/5"
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 ${tColors.text}`} />
                      <span>{t.label}</span>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onRemove}
            className="rounded-lg border-destructive/20 text-destructive bg-destructive/5 hover:bg-destructive hover:text-white h-7 w-7 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>

        {/* Input Details */}
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">Label Pertanyaan</Label>
            <Input
              ref={inputRef}
              value={field.label}
              onChange={(e) => onUpdate({ label: e.target.value })}
              placeholder="Contoh: Nama Orang Tua / Wali"
              className="rounded-xl border-border/15 bg-background h-9 text-xs font-bold"
            />
          </div>

          {/* Placeholders (if not choice option fields) */}
          {!["radio", "checkbox", "dropdown", "file"].includes(field.type) && (
            <div className="space-y-1">
              <Label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground">Placeholder Text (Opsional)</Label>
              <Input
                value={field.placeholder || ""}
                onChange={(e) => onUpdate({ placeholder: e.target.value })}
                placeholder="Petunjuk pengisian..."
                className="rounded-xl border-border/15 bg-background h-9 text-xs"
              />
            </div>
          )}

          {/* Choices fields configuration */}
          {["dropdown", "radio", "checkbox"].includes(field.type) && (
            <div className="space-y-2 pt-1">
              <Label className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">Pilihan Opsi</Label>
              <div className="space-y-1.5">
                {(field.options || []).map((opt, oi) => (
                  <div key={oi} className="flex gap-2">
                    <Input
                      value={opt}
                      onChange={(e) => {
                        const nextOptions = [...(field.options || [])]
                        nextOptions[oi] = e.target.value
                        onUpdate({ options: nextOptions })
                      }}
                      className="rounded-lg border-border/15 bg-background h-8 text-xs"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => {
                        const nextOptions = (field.options || []).filter((_, idx) => idx !== oi)
                        onUpdate({ options: nextOptions })
                      }}
                      className="rounded-lg h-8 w-8 shrink-0 border-border/25"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const nextOptions = [...(field.options || []), `Opsi ${(field.options?.length || 0) + 1}`]
                    onUpdate({ options: nextOptions })
                  }}
                  className="rounded-lg text-[10px] font-bold h-7 gap-1.5 border-dashed border-primary/20 text-primary hover:bg-primary/5"
                >
                  <Plus className="w-3 h-3" /> Tambah Opsi
                </Button>
              </div>
            </div>
          )}

          {/* Required settings switch */}
          <div className="flex items-center gap-2 pt-1.5">
            <Switch
              checked={field.required}
              onCheckedChange={(v) => onUpdate({ required: v })}
              className="data-[state=checked]:bg-primary scale-75"
            />
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Wajib Diisi</span>
          </div>
        </div>

        {/* Live Client Preview block */}
        <div className="pt-4 border-t border-border/10 space-y-2 pointer-events-none opacity-60 select-none">
          <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground block">
            Pratinjau Pengisian
          </span>
          <div className="p-4 rounded-xl border border-border/10 bg-background/55">
            <Label className="text-xs font-bold text-foreground block mb-2">
              {field.label || "Pertanyaan"}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {renderPreviewField(field)}
          </div>
        </div>

      </div>
    </div>
  )
}

function renderPreviewField(field: FormFieldSchema) {
  if (field.type === "text") return (
    <Input placeholder={field.placeholder || "Tulis jawaban pendek..."} className="rounded-lg border-border/15 bg-background h-9 text-xs" disabled />
  )
  if (field.type === "textarea") return (
    <Textarea placeholder={field.placeholder || "Tulis jawaban panjang..."} rows={2} className="rounded-lg border-border/15 bg-background text-xs" disabled />
  )
  if (field.type === "number") return (
    <NumberInput value={12} onChange={() => {}} placeholder={field.placeholder || "Contoh: 12"} className="rounded-lg border-border/15 bg-background h-9 text-xs" disabled />
  )
  if (field.type === "dropdown") return (
    <Select disabled>
      <SelectTrigger className="rounded-lg border-border/15 bg-background h-9 text-xs text-muted-foreground">
        <SelectValue placeholder="Pilih Opsi..." />
      </SelectTrigger>
    </Select>
  )
  if (field.type === "radio") return (
    <RadioGroup className="space-y-1.5">
      {(field.options || []).map((o, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <RadioGroupItem value={o} checked={idx === 0} className="border-border/20 text-primary" disabled />
          <span className="text-xs text-muted-foreground">{o}</span>
        </div>
      ))}
    </RadioGroup>
  )
  if (field.type === "checkbox") return (
    <div className="space-y-1.5">
      {(field.options || []).map((o, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <Checkbox checked={idx === 0} className="border-border/20 data-[state=checked]:bg-primary" disabled />
          <span className="text-xs text-muted-foreground">{o}</span>
        </div>
      ))}
    </div>
  )
  if (field.type === "file") return (
    <FileUpload 
      placeholder="Tarik & lepas berkas Anda di sini, atau klik untuk memilih" 
      showProgress={false} 
      hideFileList 
    />
  )
  return null
}
