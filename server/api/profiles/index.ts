export default defineEventHandler(async (event) => {
  const method = event.node.req.method

  // MENGAMBIL DATA (GET)
  if (method === 'GET') {
    return await prisma.profile.findMany({
      orderBy: { harga: 'asc' } // Urutkan dari harga termurah
    })
  }

  // MENAMBAH DATA (POST)
  if (method === 'POST') {
    const body = await readBody(event)
    return await prisma.profile.create({
      data: {
        nama_paket: body.nama_paket,
        kecepatan_mbps: parseInt(body.kecepatan_mbps),
        harga: parseFloat(body.harga)
      }
    })
  }
})