import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method
  const id = getRouterParam(event, 'id')

  if (method === 'DELETE') {
    const inv = await prisma.invoice.findUnique({ where: { id } })
    if (!inv) return { success: false }

    // Jika tagihan sudah dicicil/dibayar, kembalikan uangnya ke saldo deposit
    const dibayar = inv.total_tagihan - inv.sisa_tagihan
    if (dibayar > 0) {
      await prisma.customer.update({
        where: { id: inv.customer_id },
        data: { saldo_deposit: { increment: dibayar } }
      })
    }

    await prisma.invoice.delete({ where: { id } })
    return { success: true }
  }
})