<script setup>
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'

const { data: customers } = await useFetch('/api/customers')
const { data: invoices } = await useFetch('/api/invoices')
const { data: expenses, refresh: refreshExpenses } = await useFetch('/api/expenses')

const formExp = ref({
  tanggal: new Date().toISOString().split('T')[0],
  kategori: 'OPEX',
  deskripsi: '',
  nominal: ''
})
const isSubmitting = ref(false)

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0)

// 1. OMSET KESELURUHAN: Total harga paket dari semua pelanggan aktif
const totalOmsetBulanan = computed(() => {
  if (!customers.value) return 0
  return customers.value.reduce((sum, c) => sum + (c.profile?.harga || 0), 0)
})

// Ambil bulan dan tahun saat ini untuk filter tagihan bulan ini
const d = new Date()
const currentMonthNum = d.getMonth() + 1
const currentYear = d.getFullYear()

// 2. PENDAPATAN BULAN INI (TERTAGIH): Dari invoice bulan berjalan yang sudah dibayar
const pendapatanTertagihBulanIni = computed(() => {
  if (!invoices.value) return 0
  const currentInvoices = invoices.value.filter(i => i.bulan_num === currentMonthNum && i.tahun === currentYear)
  return currentInvoices.reduce((sum, inv) => sum + (inv.total_tagihan - inv.sisa_tagihan), 0)
})

// 3. SISA BELUM DITAGIH (PIUTANG BULAN INI): Sisa tagihan bulan berjalan yang belum lunas
const sisaBelumDitagihBulanIni = computed(() => {
  if (!invoices.value) return 0
  const currentInvoices = invoices.value.filter(i => i.bulan_num === currentMonthNum && i.tahun === currentYear)
  return currentInvoices.reduce((sum, inv) => sum + inv.sisa_tagihan, 0)
})

// Total Pengeluaran (Capex + Opex)
const totalOpex = computed(() => {
  if (!expenses.value) return 0
  return expenses.value.filter(e => e.kategori === 'OPEX').reduce((sum, e) => sum + e.nominal, 0)
})

const totalCapex = computed(() => {
  if (!expenses.value) return 0
  return expenses.value.filter(e => e.kategori === 'CAPEX').reduce((sum, e) => sum + e.nominal, 0)
})

// Laba Bersih = Pendapatan Tertagih - Total Pengeluaran
const labaBersih = computed(() => {
  return pendapatanTertagihBulanIni.value - (totalOpex.value + totalCapex.value)
})

const addExpense = async () => {
  if (!formExp.value.deskripsi || !formExp.value.nominal) return alert('Deskripsi dan nominal wajib diisi!')
  isSubmitting.value = true
  try {
    await $fetch('/api/expenses', {
      method: 'POST',
      body: formExp.value
    })
    formExp.value.deskripsi = ''
    formExp.value.nominal = ''
    refreshExpenses()
  } catch (err) {
    alert('Gagal menyimpan pengeluaran.')
  } finally {
    isSubmitting.value = false
  }
}

const deleteExpense = async (id) => {
  if (!confirm('Hapus catatan pengeluaran ini?')) return
  await $fetch(`/api/expenses/${id}`, { method: 'DELETE' })
  refreshExpenses()
}




  // State untuk animasi loading tombol download
const isDownloading = ref(false)

const downloadExcel = async () => {
  isDownloading.value = true
  try {
    const response = await fetch('/api/export-excel')
    if (!response.ok) throw new Error('Gagal mengunduh file Excel')
    
    // Ubah response menjadi Blob (file biner)
    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    
    // Buat elemen link tersembunyi untuk memicu download di browser
    const a = document.createElement('a')
    a.href = url
    a.download = `FORMAT_PENDAPATAN_POP_SITE_${new Date().toISOString().split('T')[0]}.xlsx`
    document.body.appendChild(a)
    a.click()
    
    // Bersihkan elemen
    a.remove()
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error(error)
    alert('Terjadi kesalahan saat mengunduh Excel. Pastikan API export-excel tersedia.')
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    
    <!-- HEADER LAPORAN KEUANGAN -->
    <div class="glass-card p-5 border-l-4 border-l-indigo-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div class="flex items-center gap-3">
        <Icon icon="solar:pie-chart-2-bold-duotone" class="text-indigo-400 text-3xl shrink-0" />
        <div>
          <h2 class="text-base font-bold text-indigo-300">Dashboard & Analisis Finansial (PnL)</h2>
          <p class="text-xs text-slate-400 mt-0.5">Rekapitulasi omset potensial, pendapatan tertagih bulan ini, piutang, dan pengeluaran.</p>
        </div>
      </div>
      
      <!-- TOMBOL DOWNLOAD EXCEL LENGKAP -->
      <button 
        @click="downloadExcel" 
        :disabled="isDownloading"
        class="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:text-slate-400 px-4 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 w-full sm:w-auto"
      >
        <Icon v-if="!isDownloading" icon="solar:document-text-bold-duotone" class="text-lg" />
        <Icon v-else icon="solar:refresh-circle-bold-duotone" class="text-lg animate-spin" />
        <span>{{ isDownloading ? 'Menyiapkan File...' : 'Unduh Laporan Lengkap (XLSX)' }}</span>
      </button>
    </div>

    <!-- KARTU STATISTIK KEUANGAN YANG AKURAT -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      
      <!-- Omset Potensial Bulanan -->
      <div class="glass-card p-4 flex items-center gap-4 border-indigo-500/30">
        <div class="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-2xl font-bold">
          <Icon icon="solar:chart-square-bold-duotone" />
        </div>
        <div>
          <p class="text-[10px] uppercase font-bold text-slate-400">Omset Potensial / Bln</p>
          <p class="text-base md:text-lg font-extrabold text-indigo-300 mt-0.5">{{ formatRp(totalOmsetBulanan) }}</p>
        </div>
      </div>

      <!-- Pendapatan Tertagih Bulan Ini -->
      <div class="glass-card p-4 flex items-center gap-4 border-emerald-500/30">
        <div class="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-2xl font-bold">
          <Icon icon="solar:wallet-money-bold-duotone" />
        </div>
        <div>
          <p class="text-[10px] uppercase font-bold text-slate-400">Tertagih Bulan Ini</p>
          <p class="text-base md:text-lg font-extrabold text-emerald-400 mt-0.5">{{ formatRp(pendapatanTertagihBulanIni) }}</p>
        </div>
      </div>

      <!-- Sisa Belum Ditagih / Nunggak Bulan Ini -->
      <div class="glass-card p-4 flex items-center gap-4 border-rose-500/30">
        <div class="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center text-2xl font-bold">
          <Icon icon="solar:danger-triangle-bold-duotone" />
        </div>
        <div>
          <p class="text-[10px] uppercase font-bold text-slate-400">Belum Ditagih (Piutang)</p>
          <p class="text-base md:text-lg font-extrabold text-rose-400 mt-0.5">{{ formatRp(sisaBelumDitagihBulanIni) }}</p>
        </div>
      </div>

      <!-- Laba Bersih -->
      <div class="glass-card p-4 flex items-center gap-4 border-teal-500/30">
        <div class="w-12 h-12 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center text-2xl font-bold">
          <Icon icon="solar:wad-of-money-bold-duotone" />
        </div>
        <div>
          <p class="text-[10px] uppercase font-bold text-slate-400">Laba Bersih (PnL)</p>
          <p class="text-base md:text-lg font-extrabold text-teal-300 mt-0.5">{{ formatRp(labaBersih) }}</p>
        </div>
      </div>

    </div>

    <!-- FORM & TABEL PENGELUARAN (CAPEX / OPEX) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      <!-- Form Tambah Pengeluaran -->
      <div class="glass-card p-5 h-fit">
        <h3 class="text-sm font-bold text-amber-400 mb-4 flex items-center gap-2">
          <Icon icon="solar:pen-new-square-bold-duotone" /> Catat Pengeluaran Baru
        </h3>

        <form @submit.prevent="addExpense" class="space-y-3">
          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Kategori</label>
            <select v-model="formExp.kategori" class="glass-input p-2.5 rounded-xl text-xs">
              <option value="OPEX">OPEX (Operasional: Listrik, Bandwidth dll)</option>
              <option value="CAPEX">CAPEX (Modal/Aset: Alat, Kabel, Splicer dll)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Tanggal</label>
            <input v-model="formExp.tanggal" type="date" class="glass-input p-2.5 rounded-xl text-xs" required />
          </div>

          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Deskripsi Pengeluaran</label>
            <input v-model="formExp.deskripsi" type="text" placeholder="Contoh: Bayar Bandwidth JDP" class="glass-input p-2.5 rounded-xl text-xs" required />
          </div>

          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Nominal (Rp)</label>
            <input v-model="formExp.nominal" type="number" placeholder="3000000" class="glass-input p-2.5 rounded-xl text-xs font-bold text-rose-400" required />
          </div>

          <button type="submit" :disabled="isSubmitting" class="w-full bg-amber-600 hover:bg-amber-500 py-3 rounded-xl font-bold text-xs text-white active:scale-95 transition-all shadow-lg shadow-amber-900/30">
            {{ isSubmitting ? 'Menyimpan...' : 'Simpan Pengeluaran' }}
          </button>
        </form>
      </div>

      <!-- Tabel Histori Pengeluaran -->
      <div class="glass-card p-5 md:col-span-2">
        <h3 class="text-sm font-bold text-indigo-300 mb-4 flex items-center gap-2">
          <Icon icon="solar:history-bold-duotone" /> Histori Capex & Opex
        </h3>

        <div class="w-full overflow-x-auto border border-slate-700/50 rounded-xl bg-slate-950/40 max-h-[400px] overflow-y-auto">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="bg-slate-900 sticky top-0 text-slate-400 uppercase text-[0.65rem]">
              <tr>
                <th class="p-3">Tanggal</th>
                <th class="p-3">Kategori</th>
                <th class="p-3">Deskripsi</th>
                <th class="p-3">Nominal</th>
                <th class="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5">
              <tr v-for="ex in expenses" :key="ex.id" class="hover:bg-slate-800/40">
                <td class="p-3 font-mono text-slate-300">{{ ex.tanggal.split('T')[0] }}</td>
                <td class="p-3">
                  <span :class="ex.kategori === 'OPEX' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'" class="px-2 py-0.5 rounded text-[10px] font-bold border">
                    {{ ex.kategori }}
                  </span>
                </td>
                <td class="p-3 font-medium text-white">{{ ex.deskripsi }}</td>
                <td class="p-3 font-mono font-bold text-rose-400">{{ formatRp(ex.nominal) }}</td>
                <td class="p-3 text-center">
                  <button @click="deleteExpense(ex.id)" class="text-rose-400 hover:text-rose-300 p-1">
                    <Icon icon="solar:trash-bin-trash-bold-duotone" class="text-base" />
                  </button>
                </td>
              </tr>
              <tr v-if="!expenses || expenses.length === 0">
                <td colspan="5" class="p-8 text-center text-slate-500">Belum ada catatan pengeluaran.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  </div>
</template>