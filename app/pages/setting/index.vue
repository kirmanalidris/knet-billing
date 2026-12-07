<script setup>
const fileInput = ref(null)
const isRestoring = ref(false)

const downloadBackup = () => {
  // Arahkan langsung browser ke API backup untuk mengunduh
  window.location.href = '/api/backup-db'
}

const importDatabase = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!confirm('PERHATIAN! Semua data di sistem saat ini akan DIHAPUS dan DITIMPA oleh file backup ini. Lanjutkan?')) {
    event.target.value = ''
    return
  }

  isRestoring.value = true
  const reader = new FileReader()
  
  reader.onload = async (e) => {
    try {
      const jsonData = JSON.parse(e.target.result)
      
      const res = await $fetch('/api/restore-db', {
        method: 'POST',
        body: jsonData
      })
      
      alert('Berhasil! Database K-NET telah dipulihkan sepenuhnya.')
      window.location.reload() // Muat ulang layar agar data baru muncul
    } catch (err) {
      console.error(err)
      alert('Gagal memulihkan data. Pastikan file yang dipilih adalah JSON backup K-NET.')
    } finally {
      isRestoring.value = false
      event.target.value = ''
    }
  }
  reader.readAsText(file)
}
  
import { ref } from 'vue'
import { Icon } from '@iconify/vue'

const { data: profiles, refresh: refreshProfiles } = await useFetch('/api/profiles')

const isProfileModalOpen = ref(false)
const profileToEdit = ref(null)
const isImporting = ref(false)

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0)

const openAddModal = () => {
  profileToEdit.value = null
  isProfileModalOpen.value = true
}

const openEditModal = (prof) => {
  profileToEdit.value = prof
  isProfileModalOpen.value = true
}

const deleteProfile = async (id) => {
  if (!confirm('Hapus paket ini?')) return
  try {
    await $fetch(`/api/profiles/${id}`, { method: 'DELETE' })
    refreshProfiles()
  } catch (error) {
    alert('Gagal menghapus! Paket tidak bisa dihapus karena sedang dipakai oleh pelanggan.')
  }
}

// 1. Fungsi Export Data ke file JSON/Excel
const exportData = async () => {
  try {
    // Ambil data lengkap pelanggan dan paket dari API
    const customers = await $fetch('/api/customers')
    const invoices = await $fetch('/api/invoices')

    const backupData = {
      app: "K-NET Billing System",
      export_date: new Date().toISOString(),
      profiles: profiles.value,
      customers: customers,
      invoices: invoices
    }

    // Buat file virtual dan unduh otomatis ke komputer/HP
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute("href", dataStr)
    downloadAnchor.setAttribute("download", `KNET_Backup_Billing_${new Date().toISOString().split('T')[0]}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()

    alert('Export data berhasil! File cadangan telah diunduh.')
  } catch (err) {
    console.error(err)
    alert('Gagal melakukan export data.')
  }
}

const handleFileUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      isImporting.value = true
      const jsonData = JSON.parse(e.target.result)

      const res = await $fetch('/api/import', {
        method: 'POST',
        body: jsonData
      })

      alert(res.message || 'Data berhasil diimpor ke database!')
      window.location.reload()
    } catch (err) {
      console.error(err)
      alert('Gagal mengimpor file. Pastikan format JSON cadangan benar.')
    } finally {
      isImporting.value = false
    }
  }
  reader.readAsText(file)
}
</script>

<template>
  <div class="space-y-6">
    
    <!-- MASTER PAKET SECTION -->
    <div class="glass-card p-4 md:p-6 border-l-4 border-l-amber-500">
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-sm md:text-base font-bold text-amber-400 flex items-center gap-2">
          <Icon icon="solar:box-bold-duotone" class="text-lg" /> Master Paket Internet
        </h2>
        <button @click="openAddModal" class="bg-amber-600 hover:bg-amber-500 px-3.5 py-2 rounded-xl text-xs font-bold text-white active:scale-95 transition-all flex items-center gap-1">
          <Icon icon="solar:add-circle-bold-duotone" /> Tambah Paket
        </button>
      </div>
      
      <div class="w-full overflow-x-auto border border-slate-700/50 rounded-xl bg-slate-950/40">
        <table class="w-full text-left border-collapse">
          <thead class="bg-slate-900/90 text-[0.7rem] uppercase text-slate-400">
            <tr>
              <th class="p-3.5">Nama Paket & Kecepatan</th>
              <th class="p-3.5">Harga Bulanan</th>
              <th class="p-3.5 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/5">
            <tr v-for="p in profiles" :key="p.id" class="hover:bg-slate-800/40 transition-colors">
              <td class="p-3.5">
                <div class="font-bold text-indigo-300 text-xs md:text-sm">{{ p.nama_paket }}</div>
                <div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                  <Icon icon="solar:speedometer-bold-duotone" class="text-indigo-400" /> {{ p.kecepatan_mbps }} Mbps
                </div>
              </td>
              <td class="p-3.5 text-emerald-400 font-mono text-xs md:text-sm font-bold">{{ formatRp(p.harga) }}</td>
              <td class="p-3.5 flex justify-center gap-1.5">
                <button @click="openEditModal(p)" class="bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all">Edit</button>
                <button @click="deleteProfile(p.id)" class="bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition-all">Hapus</button>
              </td>
            </tr>
            <tr v-if="!profiles || profiles.length === 0">
              <td colspan="3" class="p-8 text-center text-slate-500 text-xs">Belum ada paket internet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- DATABASE & BACKUP CARD -->
    <div class="glass-card p-4 md:p-6 border-l-4 border-l-indigo-500">
      <div class="flex items-center gap-3 mb-4">
        <Icon icon="solar:database-bold-duotone" class="text-indigo-400 text-3xl shrink-0" />
        <div>
          <h2 class="text-sm md:text-base font-bold text-indigo-300">Backup & Restore DB (JSON)</h2>
          <p class="text-[11px] md:text-xs text-slate-400 mt-0.5 leading-relaxed">
            Download JSON untuk cadangan, atau upload JSON lama untuk memulihkan data.
          </p>
        </div>
      </div>
      
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-700/50 pt-4">
        <!-- RAHASIA AGAR BISA DI-KLIK DI HP ANDROID -->
        <input 
          type="file" 
          id="import-db-file" 
          ref="fileInput" 
          class="hidden" 
          accept=".json,application/json,text/plain" 
          @change="importDatabase"
        >
        
        <!-- TOMBOL BACKUP -->
        <button 
          @click="downloadBackup" 
          class="w-full bg-indigo-900/50 hover:bg-indigo-800/50 border border-indigo-700/50 text-indigo-300 py-3.5 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          <Icon icon="solar:download-square-bold-duotone" class="text-lg" />
          Backup Data (JSON)
        </button>
        
        <!-- TOMBOL RESTORE -->
        <button 
          @click="() => fileInput.click()" 
          :disabled="isRestoring"
          class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 py-3.5 rounded-xl text-xs font-bold transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Icon v-if="!isRestoring" icon="solar:upload-square-bold-duotone" class="text-lg text-emerald-400" />
          <Icon v-else icon="solar:refresh-circle-bold-duotone" class="text-lg animate-spin text-emerald-400" />
          {{ isRestoring ? 'Memproses...' : 'Restore Data (JSON)' }}
        </button>
      </div>
    </div>
    <!-- Panggil Modal Profile -->
    <ModalsProfile 
      v-if="isProfileModalOpen"
      :edit-data="profileToEdit"
      @close="isProfileModalOpen = false"
      @refresh="refreshProfiles"
    />
  </div>
</template>