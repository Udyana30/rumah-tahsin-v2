import { DefaultSession, DefaultUser } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      username?: string
      mustChangePassword: boolean
    } & DefaultSession["user"]
  }

  interface User extends DefaultUser {
    role: string
    username?: string
    mustChangePassword: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
    username?: string
    mustChangePassword: boolean
  }
}
