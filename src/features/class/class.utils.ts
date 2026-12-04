import type { Kelas, FormFieldSchema } from "./types"

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
}

export function checkHasUnsavedChanges(
  kelas: Kelas | null,
  formSchema: FormFieldSchema[],
  infoState: Partial<Kelas>
): boolean {
  if (!kelas) return false

  // Normalize formSchema (replace legacy 'select' with 'dropdown')
  const normalizeSchema = (schema: any[]): FormFieldSchema[] => {
    if (!Array.isArray(schema)) return []
    return schema.map((item) => ({
      ...item,
      type: item.type === "select" ? "dropdown" : item.type
    }))
  }

  // Check formSchema changes
  const normalizedCurrent = normalizeSchema(formSchema)
  let dbSchema: any[] = []
  if (Array.isArray(kelas.formSchema)) {
    dbSchema = kelas.formSchema
  } else {
    try {
      dbSchema = JSON.parse(kelas.formSchema || "[]")
    } catch {
      dbSchema = []
    }
  }
  const normalizedDb = normalizeSchema(dbSchema)
  const formSchemaChanged = JSON.stringify(normalizedCurrent) !== JSON.stringify(normalizedDb)

  // Check infoState changes
  let infoChanged = false
  const fields: Array<keyof Kelas> = ["nama", "biaya", "kapasitas", "periodeId", "deskripsi", "instruksi", "nomorAdmin", "aktif", "jadwal", "gambarUrls"]
  for (const field of fields) {
    const val1 = infoState[field]
    const val2 = kelas[field]
    if (field === "jadwal" || field === "gambarUrls") {
      const arr1 = Array.isArray(val1) ? val1 : []
      const arr2 = Array.isArray(val2) ? val2 : []
      if (JSON.stringify(arr1) !== JSON.stringify(arr2)) {
        infoChanged = true
        break
      }
    } else {
      let norm1 = val1 === undefined || val1 === null ? "" : String(val1)
      let norm2 = val2 === undefined || val2 === null ? "" : String(val2)
      
      if (field === "periodeId") {
        if (norm1 === "global") norm1 = ""
        if (norm2 === "global") norm2 = ""
      }
      
      if (norm1 !== norm2) {
        infoChanged = true
        break
      }
    }
  }

  return formSchemaChanged || infoChanged
}
