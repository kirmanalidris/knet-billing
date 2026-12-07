import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const customerId = body.customer_id
  const amount = parseFloat(body.amount)

  // 1. Ambil data pelanggan dan tagihan yang masih nunggak (diurutkan dari yang paling lama)
  const cust = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { 
      invoices: { 
        where: { sisa_tagihan: { gt: 0 } },
        orderBy: [{ tahun: 'asc' }, { bulan_num: 'asc' }]
      } 
    }
  })

  if (!cust) throw createError({ statusCode: 404, message: 'Pelanggan tidak ditemukan' })

  // 2. Tambahkan uang bayar dengan sisa deposit sebelumnya
  let uangTersedia = cust.saldo_deposit + amount

  // 3. Potong tagihan satu per satu (Sistem FIFO)
  for (let inv of cust.invoices) {
    if (uangTersedia <= 0) break
    
    if (uangTersedia >= inv.sisa_tagihan) {
      uangTersedia -= inv.sisa_tagihan
      await prisma.invoice.update({ where: { id: inv.id }, data: { sisa_tagihan: 0 } })
    } else {
      await prisma.invoice.update({ where: { id: inv.id }, data: { sisa_tagihan: inv.sisa_tagihan - uangTersedia } })
      uangTersedia = 0
    }
  }

  // 4. Simpan sisa uang (jika ada) ke deposit pelanggan
  await prisma.customer.update({
    where: { id: customerId },
    data: { saldo_deposit: uangTersedia }
  })

  return { success: true, sisa_deposit: uangTersedia }
})