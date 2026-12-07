<script setup>
import { ref } from 'vue'

const props = defineProps({
  mode: String, // 'individu' atau 'massal'
  customerId: String
})
const emit = defineEmits(['close', 'refresh'])

const bulanList = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
const d = new Date()
const selectedBulan = ref(bulanList[d.getMonth()])
const inputTahun = ref(d.getFullYear())
const isSubmitting = ref(false)

const submitGenerate = async () => {
  isSubmitting.value = true
  try {
    const bulan_num = bulanList.indexOf(selectedBulan.value) + 1
    
    const res = await $fetch('/api/invoices/generate', {
      method: 'POST',
      body: {
        mode: props.mode,
        customer_id: props.customerId,
        bulan_str: selectedBulan.value,
        bulan_num: bulan_num,
        tahun_num: inputTahun.value
      }
    })
    
    alert(`Sukses!\n✅ Dibuat: ${res.dibuat} tagihan baru\n⏭️ Dilewati: ${res.dilewati} (sudah ada / belum waktunya)`)
    emit('refresh')
    emit('close')
  } catch (error) {
    console.error(error)
    alert('Gagal membuat tagihan.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-900/98 backdrop-blur-2xl border border-indigo-500/40 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
      <button @click="$emit('close')" class="absolute top-4 right-4 text-slate-400 text-xl font-bold">✕</button>
      <h2 class="text-lg font-bold mb-4 text-indigo-300">📅 Buat Tagihan {{ mode === 'massal' ? 'Massal' : 'Manual' }}</h2>
      
      <div class="space-y-4">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Bulan</label>
          <select v-model="selectedBulan" class="glass-input p-3 rounded-xl text-sm">
            <option v-for="b in bulanList" :key="b" :value="b">{{ b }}</option>
          </select>
        </div>
        
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Tahun</label>
          <input v-model="inputTahun" type="number" class="glass-input p-3 rounded-xl text-sm">
        </div>
        
        <button @click="submitGenerate" :disabled="isSubmitting" class="w-full bg-indigo-600 py-3 mt-2 rounded-xl font-bold text-sm text-white active:scale-95 disabled:opacity-50">
          {{ isSubmitting ? 'Memproses...' : 'Proses Generate' }}
        </button>
      </div>
    </div>
  </div>
</template>