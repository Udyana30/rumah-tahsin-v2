import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables.")
}

const createClient = () => {
  const pool = new Pool({ connectionString })
  const adapter = new PrismaPg(pool)
  return new PrismaClient({ adapter })
}

let prismaClientInstance: PrismaClient

if (process.env.NODE_ENV === 'production') {
  prismaClientInstance = createClient()
} else {
  if (!globalForPrisma.prisma || !(globalForPrisma.prisma as any).pushSubscription || !(globalForPrisma.prisma as any).kelasPrerequisite || !(globalForPrisma.prisma as any).systemSetting || !(globalForPrisma.prisma as any).riwayatSiswaKelas) {
    globalForPrisma.prisma = createClient()
  }
  prismaClientInstance = globalForPrisma.prisma
}

export const prisma = prismaClientInstance
