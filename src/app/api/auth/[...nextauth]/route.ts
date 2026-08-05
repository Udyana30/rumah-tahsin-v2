import NextAuth, { NextAuthOptions } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { AuthService } from "@/services/auth.service"

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email atau Username", type: "text" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          const authenticatedUser = await AuthService.authenticate(
            credentials.email,
            credentials.password
          )

          if (!authenticatedUser) {
            return null
          }

          return {
            id: authenticatedUser.id,
            email: authenticatedUser.email,
            name: authenticatedUser.name,
            role: authenticatedUser.role,
            username: authenticatedUser.username || "",
            mustChangePassword: authenticatedUser.mustChangePassword
          }
        } catch (err: any) {
          if (err.message === "AKUN_NONAKTIF") {
            throw new Error("AKUN_NONAKTIF")
          }
          return null
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as any).role
        token.username = (user as any).username
        token.mustChangePassword = user.mustChangePassword
      }
      return token
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.username = token.username as string
        session.user.mustChangePassword = token.mustChangePassword as boolean
      }
      return session
    }
  },
  session: {
    strategy: "jwt",
    maxAge: process.env.NEXTAUTH_SESSION_MAX_AGE_HOURS
      ? parseInt(process.env.NEXTAUTH_SESSION_MAX_AGE_HOURS, 10) * 60 * 60
      : 8 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
