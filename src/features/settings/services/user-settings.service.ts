import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export interface UserProfileUpdate {
  name: string
  username?: string
  email?: string
}

export interface PasswordChangeInput {
  userId: string
  oldPassword: string
  newPassword: string
}

export class UserSettingsService {
  static async getUserProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        username: true,
        mustChangePassword: true,
        createdAt: true,
      },
    })

    if (!user) throw new Error("Pengguna tidak ditemukan")
    return user
  }

  static async updateUserProfile(userId: string, data: UserProfileUpdate) {
    if (!data.name?.trim()) {
      throw new Error("Nama tidak boleh kosong")
    }

    const updateData: any = { name: data.name.trim() }

    if (data.username !== undefined) {
      const cleanUsername = data.username.trim()
      if (cleanUsername) {
        const existing = await prisma.user.findFirst({
          where: {
            username: cleanUsername,
            id: { not: userId }
          }
        })
        if (existing) {
          throw new Error("Username sudah digunakan oleh pengguna lain")
        }
        updateData.username = cleanUsername
      }
    }

    if (data.email !== undefined) {
      const cleanEmail = data.email.trim().toLowerCase()
      if (cleanEmail) {
        const existing = await prisma.user.findFirst({
          where: {
            email: cleanEmail,
            id: { not: userId }
          }
        })
        if (existing) {
          throw new Error("Email sudah digunakan oleh pengguna lain")
        }
        updateData.email = cleanEmail
      }
    }

    return prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        username: true,
        updatedAt: true,
      },
    })
  }

  static async changePassword({ userId, oldPassword, newPassword }: PasswordChangeInput) {
    if (!newPassword || newPassword.length < 6) {
      throw new Error("Password baru minimal 6 karakter")
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    })

    if (!user) throw new Error("Pengguna tidak ditemukan")

    const isMatch = await bcrypt.compare(oldPassword, user.passwordHash)
    if (!isMatch) {
      throw new Error("Password lama tidak sesuai")
    }

    const hashed = await bcrypt.hash(newPassword, 12)

    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: hashed,
        mustChangePassword: false,
      },
    })

    return { success: true }
  }
}
