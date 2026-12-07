import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method
  const id = getRouterParam(event, 'id') 

  // UPDATE DATA (EDIT)
  if (method === 'PUT') {
    const body = await readBody(event)
    return await prisma.customer.update({
      where: { id },
      data: {
        nama: body.nama,
        alamat: body.alamat,
        telepon: body.telepon,
        grup: body.grup,
        // DUA BARIS INI YANG SEBELUMNYA TERLEWAT:
        tgl_pasang: new Date(body.tgl_pasang), 
        use_install_date: Boolean(body.use_install_date), 
        
        saldo_deposit: parseFloat(body.saldo_deposit) || 0,
        profile_id: body.profile_id
      }
    })
  }

  // HAPUS DATA (DELETE)
  if (method === 'DELETE') {
    return await prisma.customer.delete({
      where: { id }
    })
  }
})