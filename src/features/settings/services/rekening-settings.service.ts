import { prisma } from "@/lib/prisma"

export interface BankAccountInput {
  id?: string
  type?: "bank" | "qris" | string
  bank: string
  noRekening: string
  atasNama: string
  imageUrl?: string | null
  color?: string | null
  isActive?: boolean
}

export class RekeningSettingsService {
  static async getBankAccounts() {
    return prisma.settingsRekening.findMany({
      orderBy: {
        createdAt: "asc"
      }
    })
  }

  static async createBankAccount(data: BankAccountInput) {
    const payload: any = {
      type: data.type || "bank",
      bank: data.bank.trim(),
      noRekening: data.noRekening.trim(),
      atasNama: data.atasNama.trim(),
      imageUrl: data.imageUrl || null,
      color: data.color || "default",
      isActive: data.isActive !== undefined ? data.isActive : true,
    }
    return prisma.settingsRekening.create({
      data: payload,
    })
  }

  static async updateBankAccount(id: string, data: BankAccountInput) {
    const payload: any = {
      type: data.type || "bank",
      bank: data.bank.trim(),
      noRekening: data.noRekening.trim(),
      atasNama: data.atasNama.trim(),
      imageUrl: data.imageUrl || null,
      color: data.color || "default",
      isActive: data.isActive !== undefined ? data.isActive : true,
    }
    return prisma.settingsRekening.update({
      where: { id },
      data: payload,
    })
  }

  static async deleteBankAccount(id: string) {
    return prisma.settingsRekening.delete({
      where: { id }
    })
  }

  static async updateBankAccounts(rekeningList: BankAccountInput[]) {
    return prisma.$transaction(async (tx) => {
      await tx.settingsRekening.deleteMany()

      if (rekeningList.length > 0) {
        const payloadList: any[] = rekeningList.map((r) => ({
          id: r.id || undefined,
          type: r.type || "bank",
          bank: r.bank.trim(),
          noRekening: r.noRekening.trim(),
          atasNama: r.atasNama.trim(),
          imageUrl: r.imageUrl || null,
          color: r.color || "default",
          isActive: r.isActive !== undefined ? r.isActive : true
        }))

        await tx.settingsRekening.createMany({
          data: payloadList
        })
      }

      return tx.settingsRekening.findMany({
        orderBy: {
          createdAt: "asc"
        }
      })
    })
  }
}
