import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export class AuthService {
  static async authenticate(identifier: string, password: string) {
    if (!identifier || !password) {
      return null
    }

    const clean = identifier.toLowerCase().trim()

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: clean },
          { username: clean }
        ]
      }
    })

    if (!user) {
      return null
    }

    if (user.isActive === false) {
      throw new Error("AKUN_NONAKTIF")
    }

    const isValid = await bcrypt.compare(password, user.passwordHash)
    if (!isValid) {
      return null
    }

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword
    }
  }

  static async getUserById(id: string) {
    return prisma.user.findUnique({
      where: { id }
    })
  }
}
