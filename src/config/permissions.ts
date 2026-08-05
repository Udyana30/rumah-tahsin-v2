export type UserRole = "master_admin" | "admin" | "bendahara"

export type Permission =
  | "staff:manage"
  | "group:manage"
  | "group:read"
  | "class:manage"
  | "student:manage"
  | "student:read"
  | "registration:manage"
  | "payment:manage"
  | "report:view"
  | "setting:manage"
  | "file:upload"

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  master_admin: ["*"] as any,
  admin: [
    "group:manage",
    "group:read",
    "class:manage",
    "student:manage",
    "student:read",
    "registration:manage",
    "setting:manage",
    "file:upload",
    "report:view",
  ],
  bendahara: [
    "payment:manage",
    "student:read",
    "group:read",
    "registration:manage",
    "report:view",
    "setting:manage",
    "file:upload",
  ],
}

export function hasPermission(role: UserRole | string | undefined | null, permission: Permission): boolean {
  if (!role) return false
  if (role === "master_admin") return true
  const permissions = ROLE_PERMISSIONS[role as UserRole] || []
  return permissions.includes("*" as any) || permissions.includes(permission)
}
