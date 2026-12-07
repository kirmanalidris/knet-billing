<script setup>
import { ref, computed } from 'vue'

const emit = defineEmits(['close', 'refresh'])
const { data: customers } = await useFetch('/api/customers')

const searchQuery = ref('')
const selectedCustomerId = ref('')
const amount = ref('')
const isSubmitting = ref(false)

const filteredCustomers = computed(() => {
  if (!customers.value || !searchQuery.value) return []
  return customers.value.filter(c => c.nama.toLowerCase().includes(searchQuery.value.toLowerCase()))
})

const selectCustomer = (cust) => {
  selectedCustomerId.value = cust.id
  searchQuery.value = cust.nama
}

const submitPayment = async () => {
  if (!selectedCustomerId.value) return alert('Pilih pelanggan!')
  
  isSubmitting.value = true
  try {
    await $fetch('/api/invoices/pay', {
      method: 'POST',
      body: {
        customer_id: selectedCustomerId.value,
        amount: parseFloat(amount.value)
      }
    })
    alert('Pembayaran Berhasil! Tagihan otomatis terpotong.')
    emit('refresh')
    emit('close')
  } catch (error) {
    alert('Terjadi kesalahan saat memproses pembayaran.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-900/98 backdrop-blur-2xl border border-emerald-500/40 rounded-2xl p-6 w-full max-w-md shadow-2xl relative overflow-visible">
      <button @click="$emit('close')" class="absolute top-4 right-4 text-slate-400 text-xl font-bold">✕</button>
      <h2 class="text-xl font-bold mb-2 text-emerald-400">💵 Mesin Kasir</h2>
      <p class="text-[10px] text-slate-400 mb-4 font-medium">Pembayaran akan otomatis melunasi tunggakan terlama.</p>
      
      <form @submit.prevent="submitPayment" class="flex flex-col gap-4">
        
        <div class="relative">
          <label class="block text-xs text-slate-400 mb-1 font-semibold uppercase">Cari Pelanggan</label>
          <input v-model="searchQuery" type="text" placeholder="Ketik nama..." class="glass-input p-3 rounded-xl text-sm" @input="selectedCustomerId = ''" required>
          
          <!-- Dropdown Pencarian -->
          <div v-if="searchQuery && !selectedCustomerId && filteredCustomers.length > 0" class="absolute top-full left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-slate-800 border border-slate-700 rounded-xl z-50 shadow-xl">
            <div v-for="c in filteredCustomers" :key="c.id" @click="selectCustomer(c)" class="p-3 text-sm border-b border-slate-700/50 hover:bg-emerald-500/20 cursor-pointer text-white">
              {{ c.nama }} <span class="text-xs text-slate-400 block">{{ c.grup || '-' }}</span>
            </div>
          </div>
        </div>

        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold uppercase">Nominal Bayar (Rp)</label>
          <input v-model="amount" type="number" placeholder="Contoh: 150000" class="glass-input p-3 rounded-xl w-full text-xl font-bold text-emerald-400">
        </div>
        
        <button type="submit" :disabled="isSubmitting || !selectedCustomerId" class="bg-gradient-to-r from-emerald-600 to-teal-500 py-3.5 mt-2 rounded-xl font-bold text-sm text-white active:scale-95 disabled:opacity-50">
          {{ isSubmitting ? 'Memproses...' : 'PROSES PEMBAYARAN' }}
        </button>
      </form>
    </div>
  </div>
</template>