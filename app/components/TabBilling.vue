<script setup>
import { ref, computed } from 'vue'

const { data: customers, refresh: refreshCustomers } = await useFetch('/api/customers')

const searchQuery = ref('')
const selectedCustomer = ref(null)
const invoices = ref([])

const isKasirOpen = ref(false)
const isGenModalOpen = ref(false)
const genMode = ref('massal')

const filteredCustomers = computed(() => {
  if (!customers.value || !searchQuery.value) return []
  return customers.value.filter(c => c.nama.toLowerCase().includes(searchQuery.value.toLowerCase()))
})

const selectCustomerForHistory = async (cust) => {
  selectedCustomer.value = cust
  searchQuery.value = cust.nama
  await loadInvoices(cust.id)
}

const loadInvoices = async (customerId) => {
  invoices.value = await $fetch(`/api/invoices?customer_id=${customerId}`)
}

const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n || 0)

const sumTunggakan = computed(() => {
  return invoices.value.filter(i => i.sisa_tagihan > 0).reduce((acc, curr) => acc + curr.sisa_tagihan, 0)
})

const hapusTagihan = async (id) => {
  if (!confirm('Hapus tagihan? Uang yang sudah dibayar di tagihan ini akan kembali ke Deposit pelanggan.')) return
  try {
    await $fetch(`/api/invoices/${id}`, { method: 'DELETE' })
    await loadInvoices(selectedCustomer.value.id)
    refreshCustomers() 
  } catch (error) {
    alert('Gagal menghapus tagihan.')
  }
}

const openGenModal = (mode) => {
  genMode.value = mode
  isGenModalOpen.value = true
}

const refreshDataAll = async () => {
  await refreshCustomers()
  if (selectedCustomer.value) {
    selectedCustomer.value = customers.value.find(c => c.id === selectedCustomer.value.id)
    await loadInvoices(selectedCustomer.value.id)
  }
}
</script>

<template>
  <div class="space-y-4">
    
    <!-- TOMBOL MESIN KASIR -->
    <button @click="isKasirOpen = true" class="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 p-5 md:p-6 rounded-2xl font-bold text-white shadow-lg shadow-emerald-900/30 active:scale-95 transition-all flex items-center justify-center gap-3">
      <Icon name="solar:wallet-money-bold-duotone" class="text-4xl md:text-5xl opacity-90" />
      <span class="text-lg md:text-2xl tracking-wide">BUKA MESIN KASIR</span>
    </button>

    <!-- KOTAK INFO PENJELASAN DEPOSIT (Diminta User) -->
    <div class="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl flex gap-3 items-start">
      <Icon name="solar:info-circle-bold-duotone" class="text-indigo-400 text-2xl shrink-0 mt-0.5" />
      <div>
        <h3 class="text-xs font-bold text-indigo-300 uppercase mb-1">Informasi Pemotongan Deposit</h3>
        <p class="text-[11px] md:text-xs text-slate-400 leading-relaxed">
          Saat Anda membuat (Generate) tagihan baru, <b>Saldo Deposit pelanggan belum otomatis terpotong</b>. 
          Agar deposit tersebut memotong tunggakan tagihan, silakan buka <b class="text-emerald-400">Mesin Kasir</b>, pilih nama pelanggan, lalu klik Proses (tanpa memasukkan nominal jika hanya ingin menghabiskan deposit).
        </p>
      </div>
    </div>

    <!-- KARTU DETAIL TAGIHAN -->
    <div class="glass-card p-4 md:p-6 overflow-visible">
      <div class="flex justify-between items-center mb-5">
        <h2 class="text-sm md:text-base font-bold text-indigo-300 flex items-center gap-2">
          <Icon name="solar:clipboard-list-bold-duotone" class="text-lg" /> Detail Tagihan
        </h2>
        <div class="flex gap-2">
          <button @click="openGenModal('massal')" class="bg-indigo-600 hover:bg-indigo-500 px-3 py-2 rounded-lg text-xs font-bold text-white active:scale-95 flex items-center gap-1">
            <Icon name="solar:calendar-add-bold-duotone" /> Gen Massal
          </button>
        </div>
      </div>

      <!-- Cari Pelanggan -->
      <div class="relative mb-5">
        <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon name="solar:magnifer-linear" class="text-slate-400" />
        </div>
        <input v-model="searchQuery" type="text" placeholder="Cari & Pilih Pelanggan..." class="glass-input pl-10 p-3.5 md:p-4 rounded-xl text-sm font-medium" @input="selectedCustomer = null; invoices = []">
        
        <!-- Dropdown Pencarian -->
        <div v-if="searchQuery && !selectedCustomer && filteredCustomers.length > 0" class="absolute top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-slate-800 border border-slate-700 rounded-xl z-50 shadow-xl">
          <div v-for="c in filteredCustomers" :key="c.id" @click="selectCustomerForHistory(c)" class="p-3 md:p-4 text-sm border-b border-slate-700/50 hover:bg-indigo-500/20 cursor-pointer text-white flex justify-between items-center">
            <div>
              <span class="font-bold">{{ c.nama }}</span> 
              <span class="text-xs text-slate-400 block mt-0.5">📍 {{ c.grup || 'Tanpa Grup' }}</span>
            </div>
            <Icon name="solar:alt-arrow-right-line-duotone" class="text-slate-500 text-lg" />
          </div>
        </div>
      </div>

      <button v-if="selectedCustomer" @click="openGenModal('individu')" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 py-3 rounded-xl text-xs md:text-sm font-bold text-white mb-5 active:scale-95 flex items-center justify-center gap-2">
        <Icon name="solar:file-add-bold-duotone" class="text-lg" /> Buat Tagihan Manual Untuk User Ini
      </button>

      <!-- Summary Pelanggan -->
      <div v-if="selectedCustomer" class="mb-5 bg-slate-900/60 p-4 md:p-5 rounded-xl border border-slate-700/50 flex justify-between items-center">
        <div>
          <p class="text-[10px] md:text-xs text-slate-400 font-bold mb-1 flex items-center gap-1">
            <Icon name="solar:danger-triangle-bold-duotone" class="text-rose-400" /> Total Tunggakan
          </p>
          <p class="text-lg md:text-xl font-bold text-rose-400">{{ formatRp(sumTunggakan) }}</p>
        </div>
        <div class="text-right">
          <p class="text-[10px] md:text-xs text-slate-400 font-bold mb-1 flex items-center justify-end gap-1">
            <Icon name="solar:safe-2-bold-duotone" class="text-emerald-400" /> Saldo Deposit
          </p>
          <p class="text-lg md:text-xl font-bold text-emerald-400">{{ formatRp(selectedCustomer.saldo_deposit) }}</p>
        </div>
      </div>

      <!-- List Tagihan -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        <div v-if="!selectedCustomer" class="md:col-span-2 text-center text-slate-500 py-8 text-sm">
          <Icon name="solar:hand-shake-bold-duotone" class="text-4xl mx-auto mb-2 opacity-30" />
          Pilih pelanggan di atas untuk melihat history.
        </div>
        <div v-else-if="invoices.length === 0" class="md:col-span-2 text-center text-slate-500 py-8 text-xs border border-dashed border-slate-700/50 rounded-xl">
          <Icon name="solar:folder-error-bold-duotone" class="text-4xl mx-auto mb-2 opacity-30" />
          Belum ada tagihan untuk pelanggan ini.
        </div>
        
        <div v-for="inv in invoices" :key="inv.id" class="bg-slate-900/50 p-3 md:p-4 rounded-xl border flex justify-between items-center relative transition-all" :class="inv.sisa_tagihan === 0 ? 'border-slate-700/50 opacity-70' : 'border-rose-500/40'">
          <div @click="hapusTagihan(inv.id)" class="absolute -top-2 -right-2 bg-rose-600 hover:bg-rose-500 w-6 h-6 rounded-full flex items-center justify-center text-[10px] text-white font-bold shadow-lg border-2 border-slate-900 cursor-pointer">
            <Icon name="solar:trash-bin-trash-bold" />
          </div>
          
          <div class="text-left">
            <div class="font-bold text-white text-sm md:text-base flex items-center gap-1.5">
              {{ inv.periode }} 
              <span v-if="inv.is_prorata" class="text-[8px] bg-indigo-500/30 px-1.5 py-0.5 rounded text-indigo-300 border border-indigo-500/50">PRORATA</span>
            </div>
            <div class="text-[10px] md:text-xs text-slate-400 mt-1">Tagihan: {{ formatRp(inv.total_tagihan) }}</div>
          </div>
          
          <div class="text-right">
            <div class="text-[10px] font-bold px-2 py-1 rounded inline-flex items-center gap-1" :class="inv.sisa_tagihan === 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'">
              <Icon :name="inv.sisa_tagihan === 0 ? 'solar:check-circle-bold-duotone' : 'solar:close-circle-bold-duotone'" />
              {{ inv.sisa_tagihan === 0 ? 'LUNAS' : 'NUNGGAK' }}
            </div>
            <div class="text-xs md:text-sm font-bold mt-1.5" :class="inv.sisa_tagihan > 0 ? 'text-rose-400' : 'text-emerald-400'">
              {{ inv.sisa_tagihan > 0 ? formatRp(inv.sisa_tagihan) : 'Rp 0' }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <ModalsKasir v-if="isKasirOpen" @close="isKasirOpen = false" @refresh="refreshDataAll" />
    <ModalsGenInvoice v-if="isGenModalOpen" :mode="genMode" :customer-id="selectedCustomer?.id" @close="isGenModalOpen = false" @refresh="refreshDataAll" />
  </div>
</template>