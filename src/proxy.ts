import { withAuth } from "next-auth/middleware"

export const proxy = withAuth({
  pages: {
    signIn: "/login",
  },
})

export const config = {
  matcher: [
    "/",
    "/students/:path*",
    "/classes/:path*",
    "/groups/:path*",
    "/registrants/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/payments/:path*",
    "/staff/:path*",
  ],
}
