import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { mode, customer_id, bulan_str, bulan_num, tahun_num } = body

  // 1. Kumpulkan pelanggan mana saja yang akan digenerate
  let customers = []
  if (mode === 'individu') {
    if (!customer_id) throw createError({ statusCode: 400, message: 'ID Pelanggan wajib diisi' })
    const c = await prisma.customer.findUnique({ where: { id: customer_id }, include: { profile: true } })
    if (c) customers.push(c)
  } else {
    customers = await prisma.customer.findMany({ include: { profile: true } })
  }

  let dibuat = 0
  let dilewati = 0

  // 2. Looping pembuatan tagihan untuk setiap pelanggan
  for (const cust of customers) {
    if (!cust.profile || cust.profile.harga === 0) {
      dilewati++
      continue
    }

    const useInstallDate = cust.use_install_date === true
    let joinDate = cust.tgl_pasang ? new Date(cust.tgl_pasang) : null
    let tglPasangDay = joinDate ? joinDate.getDate() : 24 // Menggunakan tgl 24 sesuai memori K-NET

    const invoiceDay = useInstallDate ? tglPasangDay : 24
    const invDate = new Date(tahun_num, bulan_num - 1, invoiceDay)
    invDate.setHours(0, 0, 0, 0)

    const periodeDinamis = `${invoiceDay} ${bulan_str} ${tahun_num}`

    // 3. Cek Duplikat (Lewati jika tagihan bulan ini sudah ada)
    const existing = await prisma.invoice.findFirst({
      where: { customer_id: cust.id, periode: periodeDinamis }
    })

    if (existing) {
      dilewati++
      continue
    }

    // 4. Logika Prorata (Khusus tagihan pertama)
    let totalTagihanAwal = cust.profile.harga
    let isProrata = false
    const hasAnyInvoice = await prisma.invoice.findFirst({ where: { customer_id: cust.id } })

    if (useInstallDate) {
      if (joinDate && invDate < joinDate) { dilewati++; continue }
      totalTagihanAwal = cust.profile.harga
    } else {
      if (joinDate) {
        if (invDate < joinDate) { dilewati++; continue }
        if (!hasAnyInvoice) {
          const diffDays = Math.ceil((invDate.getTime() - joinDate.getTime()) / (1000 * 60 * 60 * 24))
          if (diffDays === 0) {
            totalTagihanAwal = cust.profile.harga
          } else if (diffDays > 0 && diffDays <= 31) {
            const calcProrata = Math.round((cust.profile.harga / 30) * diffDays)
            totalTagihanAwal = Math.ceil(calcProrata / 1000) * 1000 // Pembulatan ke atas ribuan
            isProrata = true
          }
        }
      } else {
        if (!hasAnyInvoice) {
          if (tglPasangDay === 24) {
            const regDate = new Date(cust.created_at)
            if (bulan_num === (regDate.getMonth() + 1) && tahun_num === regDate.getFullYear()) { dilewati++; continue }
          } else {
            let hariPakai = 24 - tglPasangDay
            if (hariPakai <= 0) hariPakai += 30
            const calcProrata = Math.round((cust.profile.harga / 30) * hariPakai)
            totalTagihanAwal = Math.ceil(calcProrata / 1000) * 1000
            isProrata = true
          }
        }
      }
    }

    // 5. Eksekusi Simpan ke Database
    await prisma.invoice.create({
      data: {
        customer_id: cust.id,
        total_tagihan: totalTagihanAwal,
        sisa_tagihan: totalTagihanAwal,
        periode: periodeDinamis,
        bulan_num: bulan_num,
        tahun: tahun_num,
        is_prorata: isProrata
      }
    })
    dibuat++
  }

  return { success: true, dibuat, dilewati }
})