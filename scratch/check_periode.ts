import { prisma } from "../src/lib/prisma"

async function main() {
  const p = await prisma.periodePendaftaran.findFirst()
  console.log("Sample Periode Record:", p)
}

main().catch(console.error).finally(() => prisma.$disconnect())
