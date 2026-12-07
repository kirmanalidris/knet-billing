<script setup>
import { ref, computed } from 'vue'
import { Icon } from '@iconify/vue'

const emit = defineEmits(['close'])
const { data: customers } = await useFetch('/api/customers')

const targetType = ref('all')
const selectedGroup = ref('')
const messageText = ref('')
const selectedManualIds = ref([])
const selectAllManual = ref(false)

// Ambil daftar grup unik dari data pelanggan
const groups = computed(() => {
  if (!customers.value) return []
  return [...new Set(customers.value.map(c => c.grup).filter(g => g && g.trim() !== ''))]
})

// Checkbox select all manual list
const toggleSelectAllManual = (e) => {
  selectAllManual.value = e.target.checked
  if (selectAllManual.value) {
    selectedManualIds.value = customers.value.filter(c => c.telepon).map(c => c.id)
  } else {
    selectedManualIds.value = []
  }
}

// 1. Eksekusi Broadcast via SMS Bawaan HP
const executeSms = () => {
  const targets = getTargetCustomers()
  if (targets.length === 0) return alert('Tidak ada nomor telepon yang valid pada target ini.')
  if (!messageText.value.trim()) return alert('Isi pesan tidak boleh kosong!')

  // Gabungkan nomor telepon dipisahkan dengan titik koma (dukungan bawaan mobile OS)
  const phoneNumbers = targets.map(c => c.telepon.replace(/[^\d+]/g, '')).join(';')
  const finalMsg = messageText.value.replace(/{nama}/g, 'Pelanggan K-NET')

  window.location.href = `sms:${phoneNumbers}?body=${encodeURIComponent(finalMsg)}`
}

// 2. Eksekusi Broadcast via Antrean WhatsApp Web / App
const waQueue = ref([])
const waCurrentIndex = ref(0)
const isQueueActive = ref(false)

const executeWaQueue = () => {
  const targets = getTargetCustomers()
  if (targets.length === 0) return alert('Tidak ada nomor telepon yang valid pada target ini.')
  if (!messageText.value.trim()) return alert('Isi pesan tidak boleh kosong!')

  waQueue.value = targets.map(c => {
    let phone = c.telepon.trim()
    if (phone.startsWith('0')) phone = '62' + phone.substring(1)
    phone = phone.replace(/[^\d]/g, '')

    const msg = messageText.value.replace(/{nama}/g, c.nama)
    return { nama: c.nama, hp: phone, pesan: msg }
  })

  waCurrentIndex.value = 0
  isQueueActive.value = true
}

const getTargetCustomers = () => {
  if (!customers.value) return []
  if (targetType.value === 'all') {
    return customers.value.filter(c => c.telepon && c.telepon.trim() !== '')
  } else if (targetType.value === 'group') {
    if (!selectedGroup.value) return []
    return customers.value.filter(c => c.grup === selectedGroup.value && c.telepon && c.telepon.trim() !== '')
  } else if (targetType.value === 'selected') {
    return customers.value.filter(c => selectedManualIds.value.includes(c.id) && c.telepon)
  }
  return []
}

const sendNextWa = () => {
  if (waCurrentIndex.value >= waQueue.value.length) return
  const cur = waQueue.value[waCurrentIndex.value]
  const url = `https://api.whatsapp.com/send?phone=${cur.hp}&text=${encodeURIComponent(cur.pesan)}`
  
  window.open(url, '_blank')
  waCurrentIndex.value++
}

const skipNextWa = () => {
  waCurrentIndex.value++
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-900/98 backdrop-blur-2xl border border-teal-500/40 rounded-2xl p-5 md:p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
      <button @click="$emit('close')" class="absolute top-4 right-4 text-slate-400 text-xl font-bold">✕</button>
      
      <h2 class="text-lg font-bold mb-4 text-teal-400 flex items-center gap-2">
        <Icon icon="solar:chat-round-dots-bold-duotone" class="text-xl" />
        Broadcast SMS & WhatsApp Masal
      </h2>
      
      <!-- MODE ANTRIAN WHATSAPP BERJALAN -->
      <div v-if="isQueueActive" class="space-y-4">
        <div v-if="waCurrentIndex < waQueue.length" class="p-4 bg-slate-800 border border-slate-700 rounded-xl text-center space-y-3">
          <p class="text-xs text-slate-400">Mengirim antrean ke- <b class="text-white">{{ waCurrentIndex + 1 }}</b> dari <b class="text-white">{{ waQueue.length }}</b></p>
          <p class="text-sm font-bold text-emerald-400">{{ waQueue[waCurrentIndex].nama }} ({{ waQueue[waCurrentIndex].hp }})</p>
          
          <div class="flex gap-2 pt-2">
            <button @click="sendNextWa" class="flex-1 bg-emerald-600 hover:bg-emerald-500 py-3 rounded-xl font-bold text-white text-xs active:scale-95 flex items-center justify-center gap-1">
              <Icon icon="solar:plain-bold" /> Kirim WhatsApp Sekarang
            </button>
            <button @click="skipNextWa" class="bg-slate-700 hover:bg-slate-600 px-4 py-3 rounded-xl text-slate-300 text-xs active:scale-95">
              Lewati
            </button>
          </div>
        </div>

        <div v-else class="p-6 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-xl text-center space-y-2">
          <Icon icon="solar:check-circle-bold-duotone" class="text-4xl mx-auto" />
          <p class="font-bold text-sm">Selesai! Semua antrean broadcast telah diproses.</p>
          <button @click="isQueueActive = false" class="bg-slate-800 px-4 py-2 rounded-xl text-xs font-bold text-white mt-2">Tutup / Ulangi</button>
        </div>
      </div>

      <!-- FORM UTAMA BROADCAST -->
      <div v-else class="flex flex-col gap-4">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Target Penerima</label>
          <select v-model="targetType" class="glass-input p-3 rounded-xl text-sm">
            <option value="all">Semua Pelanggan (yang memiliki No. HP)</option>
            <option value="group">Berdasarkan Grup / Wilayah</option>
            <option value="selected">Pilih Manual (Daftar Checklist)</option>
          </select>
        </div>

        <!-- Opsi Pilih Grup -->
        <div v-if="targetType === 'group'">
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Pilih Grup / Lokasi</label>
          <select v-model="selectedGroup" class="glass-input p-3 rounded-xl text-sm">
            <option value="" disabled>-- Pilih Grup --</option>
            <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
          </select>
        </div>

        <!-- Opsi Pilih Manual -->
        <div v-if="targetType === 'selected'">
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Pilih Pelanggan</label>
          <div class="border border-slate-700/50 rounded-xl overflow-hidden bg-slate-950/40 max-h-40 overflow-y-auto">
            <table class="w-full text-left border-collapse text-xs">
              <thead class="bg-slate-900 sticky top-0 text-slate-400">
                <tr>
                  <th class="w-10 p-2.5 text-center"><input type="checkbox" :checked="selectAllManual" @change="toggleSelectAllManual" /></th>
                  <th class="p-2.5">Nama & Nomor HP</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                <tr v-for="c in customers" :key="c.id">
                  <td class="p-2.5 text-center">
                    <input type="checkbox" :value="c.id" v-model="selectedManualIds" :disabled="!c.telepon" />
                  </td>
                  <td class="p-2.5" :class="!c.telepon ? 'text-slate-600' : 'text-slate-200'">
                    {{ c.nama }} <span class="text-[10px] text-slate-400 block font-mono">{{ c.telepon || 'Tidak ada nomor' }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Area Pesan -->
        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="text-xs text-slate-400 font-semibold">Isi Pesan Broadcast</label>
            <span class="text-[10px] text-indigo-400">Gunakan <code class="bg-indigo-500/20 px-1 py-0.5 rounded">{nama}</code> untuk sapaan otomatis</span>
          </div>
          <textarea v-model="messageText" class="glass-input p-3 rounded-xl text-sm min-h-[120px]" placeholder="Halo {nama}, diingatkan bahwa tagihan internet K-NET bulan ini..."></textarea>
        </div>

        <!-- Tombol Eksekusi -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <button @click="executeSms" class="bg-teal-600 hover:bg-teal-500 py-3.5 rounded-xl font-bold text-xs text-white active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-teal-900/30">
            <Icon icon="solar:chat-square-code-bold-duotone" class="text-lg" />
            <span>Kirim via SMS Bawaan HP</span>
          </button>
          <button @click="executeWaQueue" class="bg-emerald-600 hover:bg-emerald-500 py-3.5 rounded-xl font-bold text-xs text-white active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-emerald-900/30">
            <Icon icon="solar:chat-round-line-bold-duotone" class="text-lg" />
            <span>Mulai Antrean WhatsApp</span>
          </button>
        </div>
      </div>
      
    </div>
  </div>
</template>