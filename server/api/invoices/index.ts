import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method

  if (method === 'GET') {
    // Ambil parameter ID pelanggan dari URL (jika ada)
    const query = getQuery(event)
    const customerId = query.customer_id as string

    if (customerId) {
      return await prisma.invoice.findMany({
        where: { customer_id: customerId },
        orderBy: [{ tahun: 'desc' }, { bulan_num: 'desc' }]
      })
    }
    
    return await prisma.invoice.findMany({
      orderBy: [{ tahun: 'desc' }, { bulan_num: 'desc' }]
    })
  }
})