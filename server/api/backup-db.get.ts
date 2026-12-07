import { prisma } from '../utils/prisma'

export default defineEventHandler(async (event) => {
  // 1. Tarik semua data dari database MySQL
  const profiles = await prisma.profile.findMany()
  const customers = await prisma.customer.findMany()
  const invoices = await prisma.invoice.findMany()
  const expenses = await prisma.expense.findMany()

  // 2. Susun data persis seperti format localStorage JSON lama
  const backupData = {
    profiles,
    customers,
    invoices,
    expenses,
    payments: [] // Dikosongkan sebagai kompatibilitas jika web lama butuh array ini
  }

  // 3. Paksa browser untuk mendownload sebagai file .json
  const dateStr = new Date().toISOString().split('T')[0]
  setResponseHeader(event, 'Content-Type', 'application/json')
  setResponseHeader(event, 'Content-Disposition', `attachment; filename="Backup_KNET_Billing_${dateStr}.json"`)

  return backupData
})