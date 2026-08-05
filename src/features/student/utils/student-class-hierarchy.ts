import { Student, Kelas } from "../types"

/**
 * Calculates the topological tier/level of a class based on prerequisite dependencies.
 */
export function getClassLevel(
  kelasId: string,
  kelasList: Kelas[],
  visited = new Set<string>()
): number {
  if (!kelasId || visited.has(kelasId)) return 0
  visited.add(kelasId)

  const kObj = kelasList.find((k: any) => k.id === kelasId)
  if (!kObj) return 0

  const pIds: string[] =
    kObj.prerequisiteIds ||
    (kObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
    (kObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
    (kObj as any).prerequisites?.map((p: any) => p.prerequisiteKelasId || p.id) ||
    []

  if (pIds.length === 0) {
    if ((kObj as any).isTingkatLanjut || kObj.nama?.toLowerCase().includes("lanjutan")) {
      return 1
    }
    return 0
  }
  const levels = pIds.map((pid) => getClassLevel(pid, kelasList, new Set(visited)))
  return 1 + Math.max(...levels)
}

/**
 * Returns equivalent (same tier level) classes for a given student.
 * STRICT SOP: NEVER returns higher tier classes or falls back to all kelasList!
 */
export function getEquivalentClasses(
  student: Student | null,
  kelasList: Kelas[],
  riwayatKelasList: any[] = []
): Kelas[] {
  if (!student || !kelasList.length) return kelasList

  const currentKelasId =
    (student as any).siswaKelas?.[0]?.kelasId ||
    student.kelas_ids?.[0] ||
    kelasList.find((k: any) => k.nama === student.kelas)?.id ||
    ""

  if (!currentKelasId) return kelasList

  const currentKelas = kelasList.find((k) => k.id === currentKelasId)
  const currentLevel = getClassLevel(currentKelasId, kelasList)

  const lowerPrereqIds = new Set<string>()
  const collectLowerPrereqs = (kelasId: string) => {
    if (!kelasId) return
    const targetObj = kelasList.find((k: any) => k.id === kelasId)
    if (!targetObj) return

    const pIds: string[] =
      targetObj.prerequisiteIds ||
      (targetObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
      (targetObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
      (targetObj as any).prerequisites?.map((p: any) => p.prerequisiteKelasId || p.id) ||
      []

    pIds.forEach((pid) => {
      if (!lowerPrereqIds.has(pid)) {
        lowerPrereqIds.add(pid)
        collectLowerPrereqs(pid)
      }
    })
  }
  collectLowerPrereqs(currentKelasId)

  if (Array.isArray(riwayatKelasList)) {
    riwayatKelasList.forEach((r) => {
      if (r.kelasId) {
        lowerPrereqIds.add(r.kelasId)
        collectLowerPrereqs(r.kelasId)
      }
    })
  }

  const upperPrereqIds = new Set<string>()
  const collectUpperClasses = (kelasId: string) => {
    if (!kelasId) return
    kelasList.forEach((k: any) => {
      const pIds: string[] =
        k.prerequisiteIds ||
        (k as any).prerequisiteClasses?.map((p: any) => p.id) ||
        (k as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
        (k as any).prerequisites?.map((p: any) => p.prerequisiteKelasId || p.id) ||
        []
      if (pIds.includes(kelasId) && !upperPrereqIds.has(k.id)) {
        upperPrereqIds.add(k.id)
        collectUpperClasses(k.id)
      }
    })
  }
  collectUpperClasses(currentKelasId)

  const result = kelasList.filter((k) => {
    // 1. Cannot be lower prerequisite
    if (lowerPrereqIds.has(k.id)) return false
    // 2. Cannot be upper prerequisite (higher tier class)
    if (upperPrereqIds.has(k.id)) return false

    const targetLevel = getClassLevel(k.id, kelasList)
    // 3. Must be exact same level/tier
    return targetLevel === currentLevel
  })

  // Make sure current class is present in the list
  if (currentKelas && !result.some((k) => k.id === currentKelas.id)) {
    result.unshift(currentKelas)
  }

  // STRICT SOP: Fallback MUST NOT return all kelasList (which contains higher tier classes)!
  if (result.length > 0) return result
  return currentKelas ? [currentKelas] : []
}

/**
 * Returns higher tier classes suitable for promotion ("Naik Kelas").
 */
export function getHigherTierClasses(
  student: Student | null,
  kelasList: Kelas[],
  riwayatKelasList: any[] = []
): Kelas[] {
  if (!student || !kelasList.length) return kelasList

  const currentKelasId =
    (student as any).siswaKelas?.[0]?.kelasId ||
    student.kelas_ids?.[0] ||
    kelasList.find((k: any) => k.nama === student.kelas)?.id ||
    ""

  if (!currentKelasId) return kelasList

  const excludedIds = new Set<string>()

  const collectPrereqTree = (kelasId: string) => {
    if (!kelasId) return
    excludedIds.add(kelasId)

    const targetObj = kelasList.find((k: any) => k.id === kelasId)
    if (!targetObj) return

    const pIds: string[] =
      targetObj.prerequisiteIds ||
      (targetObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
      (targetObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
      (targetObj as any).prerequisites?.map((p: any) => p.prerequisiteKelasId || p.id) ||
      []

    pIds.forEach((pid) => {
      if (!excludedIds.has(pid)) {
        collectPrereqTree(pid)
      }
    })
  }

  if (currentKelasId) {
    collectPrereqTree(currentKelasId)
  }

  if (Array.isArray(riwayatKelasList)) {
    riwayatKelasList.forEach((r) => {
      if (r.kelasId) {
        collectPrereqTree(r.kelasId)
      }
    })
  }

  const currentLevel = getClassLevel(currentKelasId, kelasList)

  const filtered = kelasList.filter((k) => {
    if (excludedIds.has(k.id)) return false
    const targetLevel = getClassLevel(k.id, kelasList)
    return targetLevel > currentLevel
  })

  return filtered
}

