import { prisma } from "@/lib/prisma"

export class GroupService {
  static async listAllKelompok() {
    const kelompokList = await prisma.kelompok.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        periode: { select: { id: true, nama: true } },
        kelas: {
          select: {
            nama: true,
            periodeId: true,
            periode: { select: { id: true, nama: true } }
          }
        }
      }
    })

    return Promise.all(
      kelompokList.map(async (k) => {
        const siswaCount = await prisma.siswaKelompok.count({
          where: {
            kelompokId: k.id,
            siswa: { status: { in: ["Aktif", "Cuti"] } }
          }
        })

        const lulusCount = await prisma.siswaKelompok.count({
          where: {
            kelompokId: k.id,
            siswa: { status: "Lulus" }
          }
        })

        const periodeNama = k.periode?.nama || k.kelas.periode?.nama || null
        const effectivePeriodeId = k.periodeId || k.kelas.periodeId || null

        return {
          id: k.id,
          kelasId: k.kelasId,
          periodeId: effectivePeriodeId,
          nama: k.nama,
          deskripsi: k.deskripsi,
          jadwal: k.jadwal,
          kapasitas: k.kapasitas,
          prefixNis: k.prefixNis,
          lastSeq: k.lastSeq,
          createdAt: k.createdAt,
          updatedAt: k.updatedAt,
          kelas_nama: k.kelas?.nama || "—",
          periode_nama: periodeNama,
          siswa_count: siswaCount,
          lulus_count: lulusCount
        }
      })
    )
  }

  static async getKelompokDetail(id: string) {
    const kelompok = await prisma.kelompok.findUnique({
      where: { id },
      include: {
        periode: { select: { id: true, nama: true } },
        kelas: {
          select: {
            nama: true,
            periodeId: true,
            periode: { select: { id: true, nama: true } }
          }
        }
      }
    })
    if (!kelompok) return null

    const studentJunctions = await prisma.siswaKelompok.findMany({
      where: {
        kelompokId: id
      },
      include: {
        siswa: true
      },
      orderBy: {
        siswa: {
          nama: "asc"
        }
      }
    })

    const students = studentJunctions.map((j) => j.siswa)
    const activeSeatsCount = students.filter((s) => s.status === "Aktif" || s.status === "Cuti").length
    const lulusCount = students.filter((s) => s.status === "Lulus").length
    const periodeNama = kelompok.periode?.nama || kelompok.kelas.periode?.nama || null
    const effectivePeriodeId = kelompok.periodeId || kelompok.kelas.periodeId || null

    return {
      id: kelompok.id,
      kelasId: kelompok.kelasId,
      periodeId: effectivePeriodeId,
      nama: kelompok.nama,
      deskripsi: kelompok.deskripsi,
      jadwal: kelompok.jadwal,
      kapasitas: kelompok.kapasitas,
      prefixNis: kelompok.prefixNis,
      lastSeq: kelompok.lastSeq,
      createdAt: kelompok.createdAt,
      updatedAt: kelompok.updatedAt,
      kelas_nama: kelompok.kelas?.nama || "—",
      periode_nama: periodeNama,
      siswa_count: activeSeatsCount,
      lulus_count: lulusCount,
      siswa: students
    }
  }

  static async createKelompok(data: {
    nama: string
    deskripsi?: string
    kelasId: string
    periodeId?: string | null
    jadwal: any
    kapasitas?: number
    prefixNis?: string
  }) {
    const kelasDoc = await prisma.kelas.findUnique({
      where: { id: data.kelasId }
    })
    if (!kelasDoc) {
      throw new Error("Kelas induk tidak ditemukan")
    }

    return prisma.kelompok.create({
      data: {
        kelasId: data.kelasId,
        periodeId: data.periodeId || null,
        nama: data.nama,
        deskripsi: data.deskripsi || "",
        jadwal: data.jadwal ?? [],
        kapasitas: data.kapasitas ?? 30,
        prefixNis: (data.prefixNis ?? "").trim(),
        lastSeq: 1
      }
    })
  }

  static async updateKelompok(id: string, data: {
    nama: string
    deskripsi?: string
    kelasId: string
    periodeId?: string | null
    jadwal: any
    kapasitas?: number
    prefixNis?: string
  }) {
    const existing = await prisma.kelompok.findUnique({
      where: { id }
    })
    if (!existing) {
      throw new Error("Kelompok tidak ditemukan")
    }

    const kelasDoc = await prisma.kelas.findUnique({
      where: { id: data.kelasId }
    })
    if (!kelasDoc) {
      throw new Error("Kelas induk tidak ditemukan")
    }

    const normalizedPrefixNis =
      data.prefixNis !== undefined ? data.prefixNis.trim() : (existing.prefixNis ?? "").trim()
    const prefixChanged = normalizedPrefixNis !== (existing.prefixNis ?? "").trim()

    await prisma.kelompok.update({
      where: { id },
      data: {
        kelasId: data.kelasId,
        ...(data.periodeId !== undefined ? { periodeId: data.periodeId || null } : {}),
        nama: data.nama,
        deskripsi: data.deskripsi || "",
        jadwal: data.jadwal ?? [],
        kapasitas: data.kapasitas ?? 30,
        prefixNis: normalizedPrefixNis,
        ...(prefixChanged ? { lastSeq: 1 } : {})
      }
    })

    return this.getKelompokDetail(id)
  }

  static async deleteKelompok(id: string) {
    const existing = await prisma.kelompok.findUnique({
      where: { id }
    })
    if (!existing) {
      throw new Error("Kelompok tidak ditemukan")
    }

    return prisma.kelompok.delete({
      where: { id }
    })
  }

  static async removeSiswaFromKelompok(kelompokId: string, nis: string) {
    return prisma.siswaKelompok.delete({
      where: {
        siswaNis_kelompokId: {
          siswaNis: nis,
          kelompokId: kelompokId
        }
      }
    })
  }

  static async moveSiswaKelompok(sourceGroupId: string, targetGroupId: string, nis: string) {
    const targetGroup = await prisma.kelompok.findUnique({
      where: { id: targetGroupId }
    })
    if (!targetGroup) {
      throw new Error("Kelompok belajar tujuan tidak ditemukan")
    }

    const sourceGroup = await prisma.kelompok.findUnique({
      where: { id: sourceGroupId }
    })
    if (!sourceGroup) {
      throw new Error("Kelompok belajar asal tidak ditemukan")
    }

    if (targetGroup.kelasId !== sourceGroup.kelasId) {
      throw new Error("Kelompok tujuan harus berada dalam kelas induk yang sama")
    }

    const siswa = await prisma.siswa.findUnique({
      where: { nis }
    })
    if (!siswa) {
      throw new Error("Siswa tidak ditemukan")
    }

    const isMember = await prisma.siswaKelompok.findUnique({
      where: {
        siswaNis_kelompokId: {
          siswaNis: nis,
          kelompokId: sourceGroupId
        }
      }
    })
    if (!isMember) {
      throw new Error("Siswa tidak terdaftar di kelompok asal")
    }

    return prisma.$transaction([
      prisma.siswaKelompok.delete({
        where: {
          siswaNis_kelompokId: {
            siswaNis: nis,
            kelompokId: sourceGroupId
          }
        }
      }),
      prisma.siswaKelompok.upsert({
        where: {
          siswaNis_kelompokId: {
            siswaNis: nis,
            kelompokId: targetGroupId
          }
        },
        create: {
          siswaNis: nis,
          kelompokId: targetGroupId
        },
        update: {}
      })
    ])
  }

  static async assignStudentsToGroup(groupId: string, nises: string[]) {
    const kelompok = await prisma.kelompok.findUnique({
      where: { id: groupId },
      include: {
        kelas: {
          include: {
            parentPrerequisites: true
          }
        }
      }
    })
    if (!kelompok) {
      throw new Error("Kelompok belajar tidak ditemukan")
    }

    const prerequisiteIds = kelompok.kelas.parentPrerequisites.map((p) => p.parentKelasId)

    // Validate students exist and if class has prerequisites, ensure students belong to prerequisite classes
    const eligibleStudents = await prisma.siswa.findMany({
      where: {
        nis: { in: nises },
        status: { in: ["Aktif", "Lulus"] },
        ...(prerequisiteIds.length > 0
          ? {
              OR: [
                { siswaKelas: { some: { kelasId: { in: prerequisiteIds } } } },
                { riwayatKelas: { some: { kelasId: { in: prerequisiteIds } } } }
              ]
            }
          : {})
      },
      include: {
        siswaKelas: true,
        siswaKelompok: true
      }
    })

    if (eligibleStudents.length === 0) {
      throw new Error("Tidak ada siswa memenuhi kriteria prasyarat yang dapat ditambahkan.")
    }

    const now = new Date()
    const results: string[] = []

    for (const student of eligibleStudents) {
      const currentKelasId = student.siswaKelas[0]?.kelasId
      const targetKelasId = kelompok.kelasId

      await prisma.$transaction(async (tx) => {
        // If student was in a different class before, handle mutation/promotion logic
        if (currentKelasId && currentKelasId !== targetKelasId) {
          // 1. Close any open class history in RiwayatSiswaKelas
          await tx.riwayatSiswaKelas.updateMany({
            where: {
              siswaNis: student.nis,
              tanggalSelesai: null
            },
            data: {
              tanggalSelesai: now,
              statusLulus: true,
              catatan: `Lulus & Ditempatkan ke ${kelompok.kelas.nama} (${kelompok.nama})`
            }
          })

          // 2. Remove old class junctions so student has only 1 active class
          await tx.siswaKelas.deleteMany({
            where: { siswaNis: student.nis }
          })

          // 3. Remove old group junctions so student has only 1 active group
          await tx.siswaKelompok.deleteMany({
            where: { siswaNis: student.nis }
          })
        } else {
          // If in the same class, just clear old group assignments in that class
          await tx.siswaKelompok.deleteMany({
            where: { siswaNis: student.nis }
          })
        }

        // 4. Link student to target class
        await tx.siswaKelas.upsert({
          where: {
            siswaNis_kelasId: {
              siswaNis: student.nis,
              kelasId: targetKelasId
            }
          },
          create: {
            siswaNis: student.nis,
            kelasId: targetKelasId
          },
          update: {}
        })

        // 5. Link student to target group
        await tx.siswaKelompok.upsert({
          where: {
            siswaNis_kelompokId: {
              siswaNis: student.nis,
              kelompokId: groupId
            }
          },
          create: {
            siswaNis: student.nis,
            kelompokId: groupId
          },
          update: {}
        })

        // 6. Create new active history in RiwayatSiswaKelas
        const existingOpenHistory = await tx.riwayatSiswaKelas.findFirst({
          where: {
            siswaNis: student.nis,
            kelasId: targetKelasId,
            tanggalSelesai: null
          }
        })

        if (!existingOpenHistory) {
          await tx.riwayatSiswaKelas.create({
            data: {
              siswaNis: student.nis,
              kelasId: targetKelasId,
              kelompokId: groupId,
              tanggalMulai: now,
              statusLulus: false,
              catatan: `Penempatan ke ${kelompok.kelas.nama} (${kelompok.nama})`
            }
          })
        }

        // 7. Ensure student status is Aktif
        if (student.status !== "Aktif") {
          await tx.siswa.update({
            where: { nis: student.nis },
            data: { status: "Aktif" }
          })
        }
      })

      results.push(student.nis)
    }

    return results
  }
}
