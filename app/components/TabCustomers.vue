<script setup>
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'

const { data: customers, refresh: refreshCustomers } = await useFetch('/api/customers')
const searchQuery = ref('')
const isCustomerModalOpen = useState('isCustomerModalOpen', () => false)
const customerToEdit = ref(null)
const isSmsModalOpen = ref(false)

const filteredCustomers = computed(() => {
  if (!customers.value) return []
  return customers.value.filter(c => {
    const keyword = searchQuery.value.toLowerCase()
    const matchName = c.nama.toLowerCase().includes(keyword)
    const matchPhone = c.telepon && c.telepon.includes(keyword)
    const matchGroup = c.grup && c.grup.toLowerCase().includes(keyword)
    return matchName || matchPhone || matchGroup
  })
})

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0)
const formatTgl = (tgl) => {
  if (!tgl) return '-'
  const d = new Date(tgl)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

const getTotalNunggak = (invoices) => {
  if (!invoices || invoices.length === 0) return 0
  return invoices.reduce((sum, inv) => sum + inv.sisa_tagihan, 0)
}

const sendWA = (cust) => {
  const piutang = getTotalNunggak(cust.invoices)
  const hargaPaket = cust.profile?.harga || 0
  
  if (piutang === 0) return alert('Tagihan pelanggan ini sudah lunas.')
  
  let tgk = piutang > hargaPaket ? piutang - hargaPaket : 0
  const dpp = Math.round(hargaPaket / 1.11)
  const ppn = hargaPaket - dpp

  const msg = `Assalamualaikum Bpk/Ibu ${cust.nama},\n\nBerikut rincian tagihan internet periode ${new Date().toLocaleString('id-ID',{month:'long'})}:\n\nBiaya Layanan : ${formatRp(dpp)}\nPPN (11%) : ${formatRp(ppn)}\nTunggakan : ${formatRp(tgk)}\n──────────────\nTotal Tagihan : ${formatRp(piutang)}\n\nTerima kasih,\nK-net|JDP`
  
  let waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`
  if (cust.telepon) {
    let phoneFormatted = cust.telepon.trim()
    if (phoneFormatted.startsWith('0')) phoneFormatted = '62' + phoneFormatted.substring(1)
    waUrl = `https://api.whatsapp.com/send?phone=${phoneFormatted}&text=${encodeURIComponent(msg)}`
  }
  window.open(waUrl, '_blank')
}

const openAddModal = () => {
  customerToEdit.value = null
  isCustomerModalOpen.value = true
}

const openEditModal = (cust) => {
  customerToEdit.value = cust
  isCustomerModalOpen.value = true
}

const deleteCustomer = async (id) => {
  if (!confirm('Hapus pelanggan dan semua histori tagihannya?')) return
  try {
    await $fetch(`/api/customers/${id}`, { method: 'DELETE' })
    refreshCustomers()
  } catch (error) {
    console.error(error)
    alert('Gagal menghapus pelanggan.')
  }
}
</script>

<template>
  <div class="space-y-4">
    <!-- INFO CARDS & PETUNJUK INDIKATOR -->
    <div class="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div class="flex items-start gap-3">
        <Icon icon="solar:users-group-two-rounded-bold-duotone" class="text-indigo-400 text-3xl shrink-0 mt-0.5" />
        <div>
          <h3 class="text-xs md:text-sm font-bold text-indigo-300 uppercase tracking-wide">Kelola Pelanggan K-NET</h3>
          <p class="text-[11px] md:text-xs text-slate-400 mt-0.5 leading-relaxed">
            Daftar seluruh pelanggan terintegrasi. Lingkaran status menandakan kewajiban tagihan berjalan.
          </p>
        </div>
      </div>
      
      <!-- Keterangan Indikator Status -->
      <div class="flex items-center gap-4 bg-slate-900/60 px-3 py-2 rounded-xl border border-slate-700/50 text-[10px] md:text-xs shrink-0 self-start md:self-auto">
        <div class="flex items-center gap-1.5">
          <div class="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"></div>
          <span class="text-slate-300 font-medium">Lunas</span>
        </div>
        <div class="flex items-center gap-1.5">
          <div class="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"></div>
          <span class="text-slate-300 font-medium">Nunggak</span>
        </div>
      </div>
    </div>

    <!-- MAIN CONTAINER CARD -->
    <div class="glass-card p-4 md:p-6">
      
      <!-- HEADER & AKSI UTAMA -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-5">
        <div class="flex items-center gap-2">
          <h2 class="text-sm md:text-base font-bold text-indigo-300 flex items-center gap-2">
            <Icon icon="solar:users-group-two-rounded-bold-duotone" class="text-indigo-400 text-lg" />
            Data Pelanggan
          </h2>
          <span class="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono">
            {{ customers?.length || 0 }} Active Users
          </span>
        </div>
        
        <!-- Action Buttons -->
        <div class="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button @click="openAddModal" class="flex-1 md:flex-none bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg shadow-indigo-900/30 active:scale-95 transition-all flex items-center justify-center gap-1.5">
            <Icon icon="solar:user-plus-bold-duotone" class="text-base" />
            <span>Tambah Pelanggan</span>
          </button>
          <button class="flex-1 md:flex-none bg-amber-600 hover:bg-amber-500 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white active:scale-95 transition-all flex items-center justify-center gap-1.5">
            <Icon icon="solar:calendar-mark-bold-duotone" class="text-base" />
            <span>Bulk PSB</span>
          </button>
          <button @click="isSmsModalOpen = true" class="flex-1 md:flex-none bg-teal-600 hover:bg-teal-500 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white active:scale-95 transition-all flex items-center justify-center gap-1.5">
            <Icon icon="solar:chat-round-dots-bold-duotone" class="text-base" />
            <span>SMS Masal</span>
          </button>
        </div>
      </div>

      <!-- SEARCH INPUT BAR -->
      <div class="relative mb-5">
        <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
          <Icon icon="solar:magnifer-linear" class="text-lg" />
        </div>
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Cari berdasarkan nama, nomor telepon, atau lokasi/grup..." 
          class="glass-input pl-10 pr-4 py-3 rounded-xl text-xs md:text-sm font-medium"
        />
        <button v-if="searchQuery" @click="searchQuery = ''" class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white">
          <Icon icon="solar:close-circle-bold" class="text-base" />
        </button>
      </div>
      
      <!-- TABLE CONTAINER -->
      <div class="w-full overflow-x-auto border border-slate-700/50 rounded-xl bg-slate-950/40">
        <table class="w-full text-left border-collapse min-w-[700px]">
          <thead class="bg-slate-900/90 border-b border-slate-700/50 sticky top-0 z-10 text-[0.7rem] uppercase text-slate-400 font-semibold tracking-wider">
            <tr>
              <th class="p-3.5 text-center w-12">Sts</th>
              <th class="p-3.5">Pelanggan & Detail</th>
              <th class="p-3.5">Tgl PSB</th>
              <th class="p-3.5">Harga Paket</th>
              <th class="p-3.5">Total Piutang</th>
              <th class="p-3.5 text-center w-28">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/5">
            <tr v-for="cust in filteredCustomers" :key="cust.id" class="hover:bg-slate-800/40 transition-colors">
              
              <!-- Status Dot -->
              <td class="p-3.5 text-center">
                <div 
                  :class="getTotalNunggak(cust.invoices) > 0 ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.8)]' : 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]'" 
                  class="w-3 h-3 rounded-full mx-auto"
                  :title="getTotalNunggak(cust.invoices) > 0 ? 'Ada Tunggakan Belum Lunas' : 'Tagihan Lunas'"
                ></div>
              </td>
              
              <!-- Detail Nama & Info -->
              <td class="p-3.5">
                <div class="font-bold text-white text-xs md:text-sm">{{ cust.nama }}</div>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] md:text-xs text-slate-400 mt-1">
                  <span v-if="cust.telepon" class="flex items-center gap-1 text-emerald-400 font-mono">
                    <Icon icon="solar:phone-calling-bold-duotone" /> {{ cust.telepon }}
                  </span>
                  <span v-if="cust.grup" class="flex items-center gap-1 text-slate-300">
                    <Icon icon="solar:map-point-wave-bold-duotone" class="text-indigo-400" /> {{ cust.grup }}
                  </span>
                  <span v-if="cust.profile" class="flex items-center gap-1 text-amber-300/80">
                    <Icon icon="solar:box-bold-duotone" /> {{ cust.profile.nama_paket }} ({{ cust.profile.kecepatan_mbps }}M)
                  </span>
                </div>
              </td>
              
              <!-- Tanggal Pasang -->
              <td class="p-3.5 text-indigo-300 font-mono text-xs">
                <div class="flex items-center gap-1">
                  <Icon icon="solar:calendar-minimalistic-bold-duotone" class="text-slate-400" />
                  {{ formatTgl(cust.tgl_pasang) }}
                </div>
              </td>
              
              <!-- Harga Paket -->
              <td class="p-3.5 text-slate-300 font-mono text-xs font-semibold">
                {{ formatRp(cust.profile?.harga) }}
              </td>
              
              <!-- Total Piutang / Tunggakan -->
              <td class="p-3.5 font-mono text-xs font-bold" :class="getTotalNunggak(cust.invoices) > 0 ? 'text-rose-400' : 'text-emerald-400'">
                <div class="flex items-center gap-1">
                  <Icon :icon="getTotalNunggak(cust.invoices) > 0 ? 'solar:danger-circle-bold-duotone' : 'solar:check-read-bold-duotone'" />
                  {{ formatRp(getTotalNunggak(cust.invoices)) }}
                </div>
              </td>
              
              <!-- Tombol Aksi Kustom -->
              <td class="p-3.5">
                <div class="flex flex-col gap-1.5">
                  <button 
                    @click.stop="sendWA(cust)" 
                    class="bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-1.2 rounded-lg transition-all flex items-center justify-center gap-1 w-full"
                    title="Kirim Rincian Tagihan WA"
                  >
                    <Icon icon="solar:chat-round-call-bold-duotone" class="text-xs" />
                    <span>WhatsApp</span>
                  </button>
                  
                  <div class="flex items-center gap-1">
                    <button 
                      @click.stop="openEditModal(cust)" 
                      class="flex-1 bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-400 border border-indigo-500/30 text-[10px] font-bold py-1 rounded-lg transition-all flex items-center justify-center gap-0.5"
                      title="Edit Data Pelanggan"
                    >
                      <Icon icon="solar:pen-new-square-bold-duotone" />
                      <span>Edit</span>
                    </button>
                    <button 
                      @click.stop="deleteCustomer(cust.id)" 
                      class="flex-1 bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 text-[10px] font-bold py-1 rounded-lg transition-all flex items-center justify-center gap-0.5"
                      title="Hapus Pelanggan"
                    >
                      <Icon icon="solar:trash-bin-trash-bold-duotone" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </td>

            </tr>
            
            <!-- Empty State -->
            <tr v-if="filteredCustomers.length === 0">
              <td colspan="6" class="p-10 text-center text-slate-500">
                <Icon icon="solar:users-group-two-rounded-bold-duotone" class="text-4xl mx-auto mb-2 opacity-30" />
                <p class="text-xs font-semibold">Tidak ada pelanggan yang cocok dengan pencarian.</p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Panggil Modal Form -->
    <ModalsCustomer 
      v-if="isCustomerModalOpen" 
      :edit-data="customerToEdit"
      @close="isCustomerModalOpen = false" 
      @refresh="refreshCustomers" 
    />
  </div>

  <ModalsSmsBroadcast v-if="isSmsModalOpen" @close="isSmsModalOpen = false" />
</template>