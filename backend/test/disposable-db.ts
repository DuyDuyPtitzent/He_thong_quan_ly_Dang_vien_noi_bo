import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/infrastructure/database/generated/prisma/client'

/** The disposable runner chooses a unique database and role on an ephemeral loopback port. */
export async function moCoSoDuLieuKiemThu() {
  const run = process.env.KIEM_THU_RUN_ID
  const connection = process.env.KET_NOI_CO_SO_DU_LIEU
  if (!run || !/^[0-9a-f]{32}$/.test(run) || !connection) throw new Error('Thiếu danh tính DB disposable.')
  const expected = 'kiem_thu_' + run
  const url = new URL(connection)
  if (url.protocol !== 'postgresql:' || url.hostname !== '127.0.0.1' || !url.port ||
      url.username !== expected || url.pathname !== '/' + expected || url.search || url.hash) {
    throw new Error('Từ chối kết nối ngoài DB disposable của lượt chạy.')
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg(connection) })
  try {
    const [row] = await prisma.$queryRaw<{ db: string; actor: string }[]>`SELECT current_database() AS db, current_user AS actor`
    if (row?.db !== expected || row.actor !== expected) throw new Error('Danh tính PostgreSQL không khớp.')
    return prisma
  } catch (error) {
    await prisma.$disconnect()
    throw error
  }
}