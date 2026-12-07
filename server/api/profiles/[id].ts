import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method
  const id = getRouterParam(event, 'id')

  if (method === 'PUT') {
    const body = await readBody(event)
    return await prisma.profile.update({
      where: { id },
      data: {
        nama_paket: body.nama_paket,
        kecepatan_mbps: parseInt(body.kecepatan_mbps),
        harga: parseFloat(body.harga)
      }
    })
  }

  if (method === 'DELETE') {
    try {
      // Prisma akan otomatis menolak hapus jika paket ini masih dipakai pelanggan (Relational Constraint)
      return await prisma.profile.delete({ where: { id } })
    } catch (error) {
      throw createError({ statusCode: 400, statusMessage: 'Paket sedang digunakan oleh pelanggan' })
    }
  }
})