import { prisma } from '../utils/prisma'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  if (!body || (!body.customers && !body.profiles)) {
    throw createError({ statusCode: 400, statusMessage: 'Format file JSON tidak valid' })
  }

  try {
    // 1. BERSIHKAN DATABASE (Hapus dari bawah ke atas agar relasi tidak nyangkut)
    await prisma.invoice.deleteMany()
    await prisma.expense.deleteMany()
    await prisma.customer.deleteMany()
    await prisma.profile.deleteMany()

    // 2. INSERT MASTER PAKET
    if (body.profiles && body.profiles.length > 0) {
      const profilesData = body.profiles.map((p: any) => ({
        id: p.id,
        nama_paket: p.nama_paket,
        kecepatan_mbps: parseInt(p.kecepatan_mbps) || 0,
        harga: parseFloat(p.harga) || 0
      }))
      await prisma.profile.createMany({ data: profilesData })
    }

    // 3. INSERT PELANGGAN
    if (body.customers && body.customers.length > 0) {
      const customersData = body.customers.map((c: any) => ({
        id: c.id,
        nama: c.nama,
        alamat: c.alamat || '-',
        telepon: c.telepon || null,
        grup: c.grup || null,
        tgl_pasang: c.tgl_pasang ? new Date(c.tgl_pasang) : new Date(),
        use_install_date: Boolean(c.use_install_date),
        saldo_deposit: parseFloat(c.saldo_deposit) || 0,
        profile_id: c.profile_id,
        created_at: c.created_at ? new Date(c.created_at) : new Date()
      }))
      await prisma.customer.createMany({ data: customersData })
    }

    // 4. INSERT TAGIHAN (INVOICES)
    if (body.invoices && body.invoices.length > 0) {
      const invoicesData = body.invoices.map((inv: any) => ({
        id: inv.id,
        customer_id: inv.customer_id,
        total_tagihan: parseFloat(inv.total_tagihan) || 0,
        sisa_tagihan: parseFloat(inv.sisa_tagihan) || 0,
        periode: inv.periode,
        bulan_num: parseInt(inv.bulan_num),
        tahun: parseInt(inv.tahun),
        is_prorata: Boolean(inv.is_prorata),
        created_at: inv.created_at ? new Date(inv.created_at) : new Date()
      }))
      await prisma.invoice.createMany({ data: invoicesData })
    }

    // 5. INSERT PENGELUARAN (EXPENSES)
    if (body.expenses && body.expenses.length > 0) {
      const expensesData = body.expenses.map((e: any) => ({
        id: e.id,
        tanggal: e.tanggal ? new Date(e.tanggal) : new Date(),
        kategori: e.kategori,
        deskripsi: e.deskripsi,
        nominal: parseFloat(e.nominal) || 0,
        created_at: e.created_at ? new Date(e.created_at) : new Date()
      }))
      await prisma.expense.createMany({ data: expensesData })
    }

    return { success: true, message: 'Restore Database Berhasil!' }
  } catch (error: any) {
    console.error("Restore Error:", error)
    throw createError({ statusCode: 500, statusMessage: 'Gagal merestore data: ' + error.message })
  }
})