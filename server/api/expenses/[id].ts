import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  const method = event.node.req.method
  const id = getRouterParam(event, 'id')

  if (method === 'DELETE') {
    return await prisma.expense.delete({ where: { id } })
  }
})