import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined }

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables.")
}

const createClient = () => {
  const pool = new Pool({
    connectionString,
    max: Number(process.env.PG_POOL_MAX) || 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  })
  const adapter = new PrismaPg(pool)
  return new PrismaClient({ adapter })
}

let prismaClientInstance: PrismaClient

const SCHEMA_VERSION = '2026-12-04-nomor-admin-v1'

if (process.env.NODE_ENV === 'production') {
  prismaClientInstance = createClient()
} else {
  if (
    !globalForPrisma.prisma ||
    (globalForPrisma as any).__schemaVersion !== SCHEMA_VERSION ||
    !(globalForPrisma.prisma as any).pushSubscription ||
    !(globalForPrisma.prisma as any).kelasPrerequisite ||
    !(globalForPrisma.prisma as any).systemSetting ||
    !(globalForPrisma.prisma as any).riwayatSiswaKelas
  ) {
    globalForPrisma.prisma = createClient()
    ;(globalForPrisma as any).__schemaVersion = SCHEMA_VERSION
  }
  prismaClientInstance = globalForPrisma.prisma
}

export const prisma = prismaClientInstance
