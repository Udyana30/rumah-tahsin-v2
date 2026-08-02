import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export class AuthService {
  static async authenticate(email: string, password: string) {
    if (!email || !password) {
      return null
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    })

    if (!user) {
      return null
    }

    const isValid = await bcrypt.compare(password, user.passwordHash)
    if (!isValid) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword
    }
  }

  static async getUserById(id: string) {
    return prisma.user.findUnique({
      where: { id }
    })
  }
}
