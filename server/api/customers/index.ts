export default defineEventHandler(async (event) => {
  const method = event.node.req.method

  // MENGAMBIL DATA (GET)
  if (method === 'GET') {
    return await prisma.customer.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        profile: true, // Gabungkan data paket yang dipilih user
        invoices: {
          where: { sisa_tagihan: { gt: 0 } } // Ambil tagihan yang masih nunggak saja
        }
      }
    })
  }

  // MENAMBAH DATA (POST)
  if (method === 'POST') {
    const body = await readBody(event)
    return await prisma.customer.create({
      data: {
        nama: body.nama,
        alamat: body.alamat,
        telepon: body.telepon || null,
        grup: body.grup || null,
        tgl_pasang: new Date(body.tgl_pasang),
        use_install_date: body.use_install_date || false,
        saldo_deposit: parseFloat(body.saldo_deposit) || 0,
        profile_id: body.profile_id
      }
    })
  }
})