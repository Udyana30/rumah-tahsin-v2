import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { CreateStaffInput, UpdateStaffInput } from "../types/staff.types"

export class StaffService {
  static async listStaff() {
    const users = await prisma.user.findMany({
      where: { role: { not: "master_admin" } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        mustChangePassword: true,
        createdAt: true,
        updatedAt: true
      }
    })
    return users
  }

  static async createStaff(data: CreateStaffInput) {
    const cleanEmail = data.email.toLowerCase().trim()
    const cleanUsername = data.username.toLowerCase().trim()

    // Check duplicate email
    const existingEmail = await prisma.user.findUnique({
      where: { email: cleanEmail }
    })
    if (existingEmail) {
      throw new Error("Email sudah terdaftar dalam sistem.")
    }

    // Check duplicate username
    const existingUsername = await prisma.user.findFirst({
      where: { username: cleanUsername }
    })
    if (existingUsername) {
      throw new Error("Username sudah digunakan oleh pegawai lain.")
    }

    const passwordHash = await bcrypt.hash(data.password, 10)

    const newUser = await prisma.user.create({
      data: {
        name: data.name.trim(),
        email: cleanEmail,
        username: cleanUsername,
        passwordHash,
        role: data.role,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    })

    return newUser
  }

  static async updateStaff(id: string, data: UpdateStaffInput) {
    const existing = await prisma.user.findUnique({
      where: { id }
    })
    if (!existing) {
      throw new Error("Pegawai tidak ditemukan.")
    }

    // Guard master_admin account modifications
    if (existing.role === "master_admin") {
      if (data.role && data.role !== "master_admin") {
        throw new Error("Role Master Admin (Owner) tidak dapat diubah.")
      }
      if (data.isActive === false) {
        throw new Error("Akun Master Admin (Owner) tidak dapat dinonaktifkan.")
      }
    }

    const updateData: any = {}

    if (data.name) updateData.name = data.name.trim()

    if (data.email && data.email.toLowerCase().trim() !== existing.email) {
      const cleanEmail = data.email.toLowerCase().trim()
      const checkEmail = await prisma.user.findUnique({ where: { email: cleanEmail } })
      if (checkEmail && checkEmail.id !== id) {
        throw new Error("Email sudah terdaftar.")
      }
      updateData.email = cleanEmail
    }

    if (data.username && data.username.toLowerCase().trim() !== existing.username) {
      const cleanUsername = data.username.toLowerCase().trim()
      const checkUser = await prisma.user.findFirst({ where: { username: cleanUsername } })
      if (checkUser && checkUser.id !== id) {
        throw new Error("Username sudah digunakan.")
      }
      updateData.username = cleanUsername
    }

    if (data.role && existing.role !== "master_admin") {
      updateData.role = data.role
    }

    if (typeof data.isActive === "boolean" && existing.role !== "master_admin") {
      updateData.isActive = data.isActive
    }

    if (data.password && data.password.length > 0) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10)
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true
      }
    })

    return updated
  }

  static async toggleStatus(id: string) {
    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing) throw new Error("Pegawai tidak ditemukan.")
    if (existing.role === "master_admin") throw new Error("Akun Master Admin tidak dapat dinonaktifkan.")

    return prisma.user.update({
      where: { id },
      data: { isActive: !existing.isActive },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        isActive: true
      }
    })
  }

  static async deleteStaff(id: string) {
    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing) throw new Error("Pegawai tidak ditemukan.")
    if (existing.role === "master_admin") throw new Error("Akun Master Admin tidak dapat dihapus.")

    return prisma.user.delete({ where: { id } })
  }
}
