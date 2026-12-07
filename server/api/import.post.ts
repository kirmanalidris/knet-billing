import { prisma } from '../utils/prisma'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { profiles, customers, invoices, expenses } = body

  let stats = { profiles: 0, customers: 0, invoices: 0, expenses: 0 }

  // 1. Import Master Paket (Profiles)
  if (profiles && Array.isArray(profiles)) {
    for (const p of profiles) {
      await prisma.profile.upsert({
        where: { id: p.id },
        update: {
          nama_paket: p.nama_paket,
          kecepatan_mbps: parseInt(p.kecepatan_mbps) || 0,
          harga: parseFloat(p.harga) || 0
        },
        create: {
          id: p.id,
          nama_paket: p.nama_paket,
          kecepatan_mbps: parseInt(p.kecepatan_mbps) || 0,
          harga: parseFloat(p.harga) || 0
        }
      })
      stats.profiles++
    }
  }

  // 2. Import Data Pelanggan (Customers)
  if (customers && Array.isArray(customers)) {
    for (const c of customers) {
      // Pastikan profile_id valid, jika tidak arahkan ke paket default pertama
      let profileId = c.profile_id
      const checkProfile = await prisma.profile.findUnique({ where: { id: profileId } })
      if (!checkProfile) {
        const fallbackProf = await prisma.profile.findFirst()
        profileId = fallbackProf ? fallbackProf.id : undefined
      }

      if (profileId) {
        await prisma.customer.upsert({
          where: { id: c.id || undefined },
          update: {
            nama: c.nama,
            alamat: c.alamat || 'Sukabumi',
            telepon: c.telepon || null,
            grup: c.grup || '',
            tgl_pasang: c.tgl_pasang ? new Date(c.tgl_pasang) : new Date(),
            use_install_date: Boolean(c.use_install_date),
            saldo_deposit: parseFloat(c.saldo_deposit) || 0,
            profile_id: profileId
          },
          create: {
            id: c.id,
            nama: c.nama,
            alamat: c.alamat || 'Sukabumi',
            telepon: c.telepon || null,
            grup: c.grup || '',
            tgl_pasang: c.tgl_pasang ? new Date(c.tgl_pasang) : new Date(),
            use_install_date: Boolean(c.use_install_date),
            saldo_deposit: parseFloat(c.saldo_deposit) || 0,
            profile_id: profileId,
            created_at: c.created_at ? new Date(c.created_at) : new Date()
          }
        })
        stats.customers++
      }
    }
  }

  // 3. Import Data Tagihan (Invoices) - Opsional jika ingin history tagihan lama ikut masuk
  if (invoices && Array.isArray(invoices)) {
    for (const inv of invoices) {
      // Pastikan customer terkait ada di database agar tidak kena foreign key error
      const checkCust = await prisma.customer.findUnique({ where: { id: inv.customer_id } })
      if (checkCust) {
        await prisma.invoice.upsert({
          where: { id: inv.id },
          update: {
            total_tagihan: parseFloat(inv.total_tagihan) || 0,
            sisa_tagihan: parseFloat(inv.sisa_tagihan) || 0,
            periode: inv.periode,
            bulan_num: parseInt(inv.bulan_num) || 1,
            tahun: parseInt(inv.tahun) || 2026,
            is_prorata: Boolean(inv.is_prorata)
          },
          create: {
            id: inv.id,
            customer_id: inv.customer_id,
            total_tagihan: parseFloat(inv.total_tagihan) || 0,
            sisa_tagihan: parseFloat(inv.sisa_tagihan) || 0,
            periode: inv.periode,
            bulan_num: parseInt(inv.bulan_num) || 1,
            tahun: parseInt(inv.tahun) || 2026,
            is_prorata: Boolean(inv.is_prorata),
            created_at: inv.created_at ? new Date(inv.created_at) : new Date()
          }
        })
        stats.invoices++
      }
    }
  }

  return {
    success: true,
    message: `Migrasi Berhasil! Diimpor: ${stats.profiles} Paket, ${stats.customers} Pelanggan, dan ${stats.invoices} Tagihan.`
  }
})