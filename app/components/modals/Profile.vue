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

const form = reactive({
  id: props.editData?.id || '',
  nama_paket: props.editData?.nama_paket || '',
  kecepatan_mbps: props.editData?.kecepatan_mbps || 0,
  harga: props.editData?.harga || 0
})

const isSubmitting = ref(false)

const submitForm = async () => {
  isSubmitting.value = true
  try {
    if (isEdit.value) {
      await $fetch(`/api/profiles/${form.id}`, {
        method: 'PUT',
        body: form
      })
    } else {
      await $fetch('/api/profiles', {
        method: 'POST',
        body: form
      })
    }
    emit('refresh')
    emit('close')
  } catch (error) {
    console.error(error)
    alert('Gagal menyimpan paket.')
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" @click.self="$emit('close')">
    <div class="bg-slate-900/98 backdrop-blur-2xl border border-amber-500/40 rounded-2xl p-6 w-full max-w-sm shadow-2xl relative">
      <button @click="$emit('close')" class="absolute top-4 right-4 text-slate-400 text-xl font-bold">✕</button>
      <h2 class="text-lg font-bold mb-4 text-amber-400">
        {{ isEdit ? '📦 Edit Paket' : '📦 Tambah Paket' }}
      </h2>
      
      <form @submit.prevent="submitForm" class="flex flex-col gap-4">
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Nama Paket</label>
          <input v-model="form.nama_paket" type="text" class="glass-input p-3 rounded-xl text-sm" required placeholder="Contoh: Paket Keluarga">
        </div>
        
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Kecepatan (Mbps)</label>
          <input v-model="form.kecepatan_mbps" type="number" class="glass-input p-3 rounded-xl text-sm" required>
        </div>
        
        <div>
          <label class="block text-xs text-slate-400 mb-1 font-semibold">Harga (Rp)</label>
          <input v-model="form.harga" type="number" class="glass-input p-3 rounded-xl text-sm font-bold text-emerald-400" required>
        </div>
        
        <button type="submit" :disabled="isSubmitting" class="w-full bg-amber-600 px-5 py-3 rounded-xl font-bold text-sm text-white mt-2 active:scale-95 disabled:opacity-50">
          {{ isSubmitting ? 'Menyimpan...' : (isEdit ? 'Update Paket' : 'Simpan Paket') }}
        </button>
      </form>
    </div>
  </div>
</template>