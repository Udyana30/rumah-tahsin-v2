export type StaffRole = "master_admin" | "admin" | "bendahara"

export interface StaffUser {
  id: string
  name: string
  email: string
  username?: string | null
  role: StaffRole
  isActive: boolean
  mustChangePassword?: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateStaffInput {
  name: string
  email: string
  username: string
  password: string
  role: StaffRole
}

export interface UpdateStaffInput {
  name?: string
  email?: string
  username?: string
  password?: string
  role?: StaffRole
  isActive?: boolean
}
