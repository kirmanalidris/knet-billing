<script setup>
import { reactive, ref, computed } from 'vue'

const emit = defineEmits(['close', 'refresh'])
const props = defineProps({
  editData: {
    type: Object,
    default: null
  }
})

const isEdit = computed(() => props.editData !== null)
const { data: profiles } = await useFetch('/api/profiles')

const form = reactive({
  id: props.editData?.id || '',
  nama: props.editData?.nama || '',
  alamat: props.editData?.alamat || '',
  telepon: props.editData?.telepon || '',
  grup: props.editData?.grup || '',
  tgl_pasang: props.editData?.tgl_pasang ? new Date(props.editData.tgl_pasang).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
  profile_id: props.editData?.profile_id || '',
  use_install_date: props.editData?.use_install_date || false,
  saldo_deposit: props.editData?.saldo_deposit || 0
})

const isSubmitting = ref(false)

const pickContact = async () => {
  if ('contacts' in navigator && 'ContactsManager' in window) {
    try {
      const contacts = await navigator.contacts.select(['tel'], { multiple: false })
      if (contacts.length > 0 && contacts[0].tel && contacts[0].tel.length > 0) {
        form.telepon = contacts[0].tel[0].replace(/[^\d+]/g, '')
      }
    } catch (ex) {
      console.log(ex)
    }
  } else {
    alert('Browser HP Anda belum mendukung fitur pick contact otomatis.')
  }
}

const submitForm = async () => {
  isSubmitting.value = true
  try {
    if (isEdit.value) {
      await $fetch(`/api/customers/${form.id}`, {
        method: 'PUT',
        body: form
      })
    } else {
      await $fetch('/api/customers', {
        method: 'POST',
        body: form
      })
    }
    emit('refresh')
    emit('close')
  } catch (error) {
    console.error(error)
    alert('Gagal menyimpan pelanggan. Pastikan data lengkap.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-900/98 backdrop-blur-2xl border border-violet-500/40 rounded-2xl p-5 w-full max-w-md shadow-2xl relative max-h-[60vh] overflow-y-auto">
      <button @click="$emit('close')" class="absolute top-4 right-4 text-slate-400 text-xl font-bold">✕</button>
      <h2 class="text-lg font-bold mb-4 text-indigo-300">
        {{ isEdit ? '👥 Edit Pelanggan' : '👥 Tambah Pelanggan' }}
      </h2>
      
      <form @submit.prevent="submitForm" class="flex flex-col gap-3">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Nama Lengkap</label>
          <input v-model="form.nama" type="text" class="glass-input p-2.5 rounded-xl text-sm" required>
        </div>
        
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Alamat</label>
          <input v-model="form.alamat" type="text" class="glass-input p-2.5 rounded-xl text-sm" required>
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">No. HP / WA</label>
            <div class="flex gap-1">
              <input v-model="form.telepon" type="tel" class="glass-input p-2.5 rounded-xl text-sm w-full" placeholder="08123...">
              <button type="button" @click="pickContact" class="bg-indigo-600/50 border border-indigo-500/50 text-white rounded-xl px-2 active:scale-95 text-xs" title="Ambil dari Kontak HP">📱</button>
            </div>
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Grup / Lokasi</label>
            <input v-model="form.grup" type="text" class="glass-input p-2.5 rounded-xl text-sm" placeholder="Misal: Blok A">
          </div>
        </div>
        
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Tgl Pasang (PSB)</label>
            <input v-model="form.tgl_pasang" type="date" class="glass-input p-2.5 rounded-xl text-sm" required>
          </div>
          <div>
            <label class="block text-xs text-slate-400 mb-1 font-semibold">Pilih Paket</label>
            <select v-model="form.profile_id" class="glass-input p-2.5 rounded-xl text-sm" required>
              <option value="" disabled>-- Pilih --</option>
              <option v-for="p in profiles" :key="p.id" :value="p.id">{{ p.nama_paket }}</option>
            </select>
          </div>
        </div>

        <div class="mt-2 flex items-center justify-between bg-slate-800/80 p-3 rounded-xl border border-slate-700/50 shadow-inner">
          <div class="pr-3">
            <label class="block text-[11px] text-white font-bold mb-0.5">Tagih Sesuai Tgl Pasang</label>
            <p class="text-[9px] text-slate-400 leading-tight">OFF = Ditagih prorata di tgl 24<br>ON = Ditagih penuh di tgl pasang</p>
          </div>
          <label class="relative inline-flex items-center cursor-pointer shrink-0">
            <input v-model="form.use_install_date" type="checkbox" class="sr-only peer">
            <div class="w-11 h-6 bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
          </label>
        </div>
        
        <div v-if="form.saldo_deposit > 0 || isEdit" class="bg-slate-900/60 border border-slate-700/50 p-3 rounded-xl mt-1">
          <label class="block text-xs text-emerald-400 mb-1 font-bold">Saldo Deposit</label>
          <input v-model="form.saldo_deposit" type="number" class="glass-input p-2.5 rounded-lg text-sm">
        </div>

        <button type="submit" :disabled="isSubmitting" class="w-full bg-indigo-600 px-5 py-3 rounded-xl font-bold text-sm text-white mt-2 active:scale-95 disabled:opacity-50">
          {{ isSubmitting ? 'Menyimpan...' : (isEdit ? 'Update Pelanggan' : 'Simpan Pelanggan') }}
        </button>
      </form>
    </div>
  </div>
</template>