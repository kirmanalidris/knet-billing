import { prisma } from '../utils/prisma'
import ExcelJS from 'exceljs'

export default defineEventHandler(async (event) => {
  // 1. Ambil semua data dari database
  const customers = await prisma.customer.findMany({ include: { profile: true } })
  const invoices = await prisma.invoice.findMany()
  const expenses = await prisma.expense.findMany()

  // 2. Kalkulasi Laba Rugi & Pajak (Format Sukirman)
  let omset = 0
  let opex = 0
  let capex = 0
  let bandwidthCost = 0

  customers.forEach(c => {
    if (c.profile) omset += (c.profile.harga || 0)
  })

  expenses.forEach(e => {
    if (e.kategori === 'OPEX') {
      opex += e.nominal
      // Deteksi pengeluaran khusus bandwidth dari kata kunci deskripsi
      if (e.deskripsi.toLowerCase().includes('bandwidth')) {
        bandwidthCost += e.nominal
      }
    } else {
      capex += e.nominal
    }
  })

  const dpp = omset / 1.11
  const ppn = omset - dpp
  const bhp = dpp * 0.0175
  const labaBersih = omset - ppn - bhp - opex - capex
  const pph = labaBersih > 0 ? labaBersih * 0.22 : 0
  const setoranJDP = ppn + bhp + pph + bandwidthCost

  // 3. Buat Workbook ExcelJS
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'K-NET Billing System'

  // Helper untuk styling Header Biru (Format JDP)
  const styleHeader = (row: ExcelJS.Row) => {
    row.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F81BD' } }
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
      cell.alignment = { vertical: 'middle', horizontal: 'center' }
    })
  }

  // ================= SHEET 1: DATA PELANGGAN =================
  const s1 = workbook.addWorksheet('Data Pelanggan')
  s1.columns = [
    { header: 'Nama', key: 'n', width: 25 },
    { header: 'No HP', key: 'hp', width: 15 },
    { header: 'Grup', key: 'g', width: 15 },
    { header: 'Tgl Pasang', key: 't', width: 15 },
    { header: 'Paket', key: 'p', width: 20 },
    { header: 'Harga', key: 'h', width: 15 },
    { header: 'Piutang', key: 'pi', width: 15 },
    { header: 'Deposit', key: 'd', width: 15 }
  ]
  styleHeader(s1.getRow(1))
  s1.getColumn('h').numFmt = '#,##0'
  s1.getColumn('pi').numFmt = '#,##0'
  s1.getColumn('d').numFmt = '#,##0'

  customers.forEach(c => {
    const p = c.profile || {}
    const piutang = invoices.filter(i => i.customer_id === c.id && i.sisa_tagihan > 0).reduce((s, i) => s + i.sisa_tagihan, 0)
    s1.addRow({
      n: c.nama,
      hp: c.telepon || '',
      g: c.grup || '',
      t: c.tgl_pasang ? new Date(c.tgl_pasang).toISOString().split('T')[0] : '',
      p: p.nama_paket || '-',
      h: p.harga || 0,
      pi: piutang,
      d: c.saldo_deposit || 0
    })
  })

  // ================= SHEET 2: DATA TAGIHAN =================
  const s2 = workbook.addWorksheet('Data Tagihan')
  s2.columns = [
    { header: 'Periode', key: 'per', width: 20 },
    { header: 'Nama Pelanggan', key: 'n', width: 25 },
    { header: 'Total Tagihan', key: 'tt', width: 15 },
    { header: 'Sisa Tagihan', key: 'st', width: 15 },
    { header: 'Status', key: 'sts', width: 15 }
  ]
  styleHeader(s2.getRow(1))
  s2.getColumn('tt').numFmt = '#,##0'
  s2.getColumn('st').numFmt = '#,##0'

  invoices.forEach(inv => {
    const cust = customers.find(c => c.id === inv.customer_id)
    s2.addRow({
      per: inv.periode,
      n: cust ? cust.nama : 'Unknown',
      tt: inv.total_tagihan,
      st: inv.sisa_tagihan,
      sts: inv.sisa_tagihan === 0 ? 'LUNAS' : 'NUNGGAK'
    })
  })

  // ================= SHEET 3: DATA PENGELUARAN =================
  const s3 = workbook.addWorksheet('Data Pengeluaran')
  s3.columns = [
    { header: 'Tanggal', key: 'tgl', width: 15 },
    { header: 'Kategori', key: 'kat', width: 15 },
    { header: 'Deskripsi', key: 'desc', width: 30 },
    { header: 'Nominal', key: 'nom', width: 15 }
  ]
  styleHeader(s3.getRow(1))
  s3.getColumn('nom').numFmt = '#,##0'

  expenses.forEach(e => {
    s3.addRow({
      tgl: e.tanggal ? new Date(e.tanggal).toISOString().split('T')[0] : '',
      kat: e.kategori,
      desc: e.deskripsi,
      nom: e.nominal
    })
  })

  // ================= SHEET 4: SIMULASI PAJAK (FORMAT SUKIRMAN) =================
  const s4 = workbook.addWorksheet('Simulasi Pajak')
  s4.columns = [
    { header: '', key: 'no', width: 8 },
    { header: '', key: 'desc', width: 40 },
    { header: '', key: 'val', width: 20 },
    { header: '', key: 'ket', width: 25 }
  ]
  s4.getColumn('val').numFmt = '#,##0'

  // Baris kosong (Row 1-4)
  for (let i = 0; i < 4; i++) s4.addRow({})

  // Row 5: Bulan Berjalan
  const currentMonth = new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' }).toUpperCase()
  s4.addRow({ no: currentMonth }).font = { bold: true }

  // Row 6: Title Pendapatan
  const row6 = s4.addRow({ no: 'Rekap Pendapatan Pop JDP' })
  s4.mergeCells('A6:D6')
  row6.getCell('no').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F81BD' } }
  row6.getCell('no').font = { bold: true, color: { argb: 'FFFFFFFF' } }
  row6.getCell('no').alignment = { horizontal: 'center' }

  // Row 7: Header Tabel Pendapatan
  const row7 = s4.addRow({ no: 'No', desc: 'Deskripsi Pendapatan Perbulan', val: 'Pendapatan', ket: 'KETERANGAN' })
  row7.eachCell(cell => {
    cell.font = { bold: true }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } }
    cell.alignment = { horizontal: 'center' }
  })

  // Row 8-10: Isi Pendapatan
  s4.addRow({ no: 1, desc: 'Rumahan / PPOE', val: Math.round(omset) })
  s4.addRow({ no: 2, desc: 'Voucher / Lainnya', val: 0 })
  const row10 = s4.addRow({ desc: 'Total Pendapatan', val: Math.round(omset) })
  row10.getCell('desc').font = { bold: true }
  row10.getCell('val').font = { bold: true }

  s4.addRow({}) // Row 11

  // Row 12: Title Kewajiban Pajak
  const row12 = s4.addRow({ no: 'Kewajiban Pajak PPN, PPH dan BHP USO' })
  s4.mergeCells('A12:D12')
  row12.getCell('no').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC0504D' } } // Merah
  row12.getCell('no').font = { bold: true, color: { argb: 'FFFFFFFF' } }
  row12.getCell('no').alignment = { horizontal: 'center' }

  // Row 13: Subtitle Titipan Pajak
  const row13 = s4.addRow({ no: 'Kewajiban Titipan Pajak ke ISP' })
  s4.mergeCells('A13:D13')
  row13.getCell('no').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F81BD' } } // Biru
  row13.getCell('no').font = { bold: true, color: { argb: 'FFFFFFFF' } }
  row13.getCell('no').alignment = { horizontal: 'center' }

  // Row 14-16: Rincian Pajak
  s4.addRow({ no: 1, desc: 'Dasar Pengenaan Pajak', val: Math.round(dpp) })
  s4.addRow({ no: 2, desc: 'PPN 11 %', val: Math.round(ppn) })
  s4.addRow({ no: 3, desc: 'BHP USO 1,75%', val: Math.round(bhp) })

  s4.addRow({}) // Row 17

  // Row 18-20: Rincian Biaya
  s4.addRow({ no: 1, desc: 'Total Biaya Operasional Tetap (CAPEX)', val: Math.round(capex) })
  s4.addRow({ no: 2, desc: 'Total Biaya Operasional Rutin (OPEX)', val: Math.round(opex) })
  const row20 = s4.addRow({ desc: 'Total Biaya Operasional', val: Math.round(capex + opex) })
  row20.getCell('desc').font = { bold: true }
  row20.getCell('val').font = { bold: true }

  s4.addRow({}) // Row 21

  // Row 22-23: Laba Bersih dan PPh
  const row22 = s4.addRow({ desc: 'Laba Bersih', val: Math.round(labaBersih) })
  row22.getCell('desc').font = { bold: true }
  row22.getCell('val').font = { bold: true }
  s4.addRow({ desc: 'PPH Badan', val: Math.round(pph) })

  s4.addRow({}) // Row 24

  // Row 25: Keuntungan Pop Site
  const row25 = s4.addRow({ desc: 'Keuntungan Pop Site JDP', val: Math.round(labaBersih - pph) })
  row25.getCell('desc').font = { bold: true }
  row25.getCell('val').font = { bold: true, color: { argb: 'FF00B050' } } // Hijau

  s4.addRow({}) // Row 26
  s4.addRow({}) // Row 27

  // Row 28: Setoran JDP
  const row28 = s4.addRow({ desc: 'Setoran Ke JDP', val: Math.round(setoranJDP), ket: '*Pajak + Bandwidth' })
  row28.getCell('desc').font = { bold: true }
  row28.getCell('val').font = { bold: true, color: { argb: 'FFFF0000' } } // Merah
  row28.getCell('ket').font = { italic: true, size: 9, color: { argb: 'FF808080' } }

  // 4. Kirim File ke Client sebagai File Download
  setResponseHeader(event, 'Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  setResponseHeader(event, 'Content-Disposition', `attachment; filename="FORMAT_PENDAPATAN_POP_SITE_${new Date().toISOString().split('T')[0]}.xlsx"`)

  const buffer = await workbook.xlsx.writeBuffer()
  return buffer
})