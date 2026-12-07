import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method

  if (method === 'GET') {
    return await prisma.expense.findMany({
      orderBy: { tanggal: 'desc' }
    })
  }

  if (method === 'POST') {
    const body = await readBody(event)
    return await prisma.expense.create({
      data: {
        tanggal: body.tanggal ? new Date(body.tanggal) : new Date(),
        kategori: body.kategori || 'OPEX', // 'OPEX' atau 'CAPEX'
        deskripsi: body.deskripsi,
        nominal: parseFloat(body.nominal) || 0
      }
    })
  }
})