<template>
  <div class="pb-10">
    <!-- Header Gradien Biru Khas Gemini -->
    <div class="bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 text-white pt-6 pb-20 px-5 rounded-b-[2rem] relative overflow-hidden">
      <!-- Efek Glow Biru Muda -->
      <div class="absolute -right-10 -top-10 w-44 h-44 bg-cyan-300/20 rounded-full blur-2xl"></div>
      <div class="absolute -left-10 bottom-0 w-32 h-32 bg-indigo-500/30 rounded-full blur-xl"></div>

      <div class="flex justify-between items-center relative z-10">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
            <Icon icon="solar:wi-fi-router-bold-duotone" class="text-2xl text-cyan-200" />
          </div>
          <div class="min-w-0">
            <p class="text-blue-100 text-xs">Selamat datang kembali,</p>
            <h1 class="text-lg font-bold tracking-wide leading-tight truncate">Budi Santoso</h1>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <NuxtLink
            to="/user/notification"
            aria-label="Notifikasi"
            class="w-9 h-9 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center relative hover:bg-white/25 transition"
          >
            <span class="w-2 h-2 rounded-full bg-rose-400 absolute top-2 right-2"></span>
            <Icon icon="solar:bell-bing-bold-duotone" class="text-lg text-white" />
          </NuxtLink>

          <div class="flex items-center gap-1.5 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-medium">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>WiFi Aktif</span>
          </div>
        </div>
      </div>

      <!-- Info Paket -->
      <div class="mt-5 relative z-10">
        <p class="text-xs text-blue-100">Paket Berlangganan</p>
        <div class="flex items-baseline justify-between gap-2 mt-0.5">
          <h2 class="text-2xl font-extrabold tracking-tight truncate">Home Fiber 30 Mbps</h2>
          <span class="text-xs bg-white/15 text-blue-50 border border-white/25 px-2.5 py-0.5 rounded-md font-medium shrink-0">
            ID: WF-88291
          </span>
        </div>
      </div>
    </div>

    <!-- Floating Card Total Tagihan -->
    <div class="px-5 -mt-14 relative z-20">
      <div class="bg-white rounded-2xl p-4 shadow-md shadow-blue-900/5 border border-slate-100">
        <div class="flex justify-between items-start gap-2 border-b border-slate-100 pb-3">
          <div class="min-w-0">
            <p class="text-xs text-slate-400">Total Tagihan</p>
            <p class="text-2xl font-extrabold text-slate-800 mt-0.5 tracking-tight">
              {{ formatRupiah(totalBillAmount) }}
            </p>
            <p class="text-[11px] text-slate-500 mt-0.5">
              {{ unpaidBills.length }} tagihan belum lunas ({{ unpaidPeriodsText }})
            </p>
          </div>

          <span
            v-if="hasOverdueBill"
            class="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-rose-50 text-rose-600 shrink-0"
          >
            Ada Tunggakan
          </span>
          <span
            v-else
            class="px-2.5 py-1 text-[11px] font-semibold rounded-full bg-amber-50 text-amber-600 shrink-0"
          >
            Belum Lunas
          </span>
        </div>

        <div class="flex items-center justify-between gap-2 pt-3">
          <p class="text-xs text-slate-500 leading-snug">
            {{ hasOverdueBill ? 'Lewat jatuh tempo:' : 'Jatuh tempo:' }}
            <strong class="text-slate-700">{{ nearestDueDate }}</strong>
          </p>
          <NuxtLink
            to="/user/invoice"
            class="bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-sm shadow-blue-500/25 transition inline-flex items-center gap-1.5 shrink-0"
          >
            <Icon icon="solar:card-send-bold-duotone" class="text-base" />
            <span>{{ hasOverdueBill ? 'Lunasi Tagihan' : 'Bayar Sekarang' }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Ringkasan Data Digunakan Bulan Ini -->
    <div class="px-5 mt-4">
      <button
        type="button"
        @click="showUsageModal = true"
        class="w-full text-left bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs hover:border-blue-100 active:scale-[0.99] transition flex items-center justify-between gap-3"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
            <Icon icon="solar:chart-2-bold-duotone" class="text-xl" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-slate-800 truncate">Data Digunakan Bulan Ini</p>
            <p class="text-[11px] text-slate-500 mt-0.5 truncate">
              Download {{ monthlyUsage.downloadGb }} GB • Upload {{ monthlyUsage.uploadGb }} GB
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <span class="text-sm font-extrabold text-blue-600">{{ totalUsedGb }} GB</span>
          <Icon icon="solar:alt-arrow-right-linear" class="text-slate-300 text-base" />
        </div>
      </button>
    </div>

    <!-- Menu Layanan Cepat (Grid 4 Kolom) -->
    <div class="px-5 mt-6">
      <h3 class="text-sm font-bold text-slate-800 mb-3">Layanan Mandiri</h3>
      <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 grid grid-cols-4 gap-3 text-center">
        <button type="button" @click="showWifiModal = true" class="flex flex-col items-center group">
          <div class="w-11 h-11 rounded-2xl bg-blue-50 flex items-center justify-center mb-1.5 group-active:scale-95 transition">
            <Icon icon="solar:key-minimalistic-bold-duotone" class="text-2xl text-blue-600" />
          </div>
          <span class="text-[11px] font-medium text-slate-600 leading-tight">Ganti Sandi WiFi</span>
        </button>

        <NuxtLink to="/user/live-trafic" class="flex flex-col items-center group">
          <div class="w-11 h-11 rounded-2xl bg-cyan-50 flex items-center justify-center mb-1.5 group-active:scale-95 transition">
            <Icon icon="solar:graph-new-up-bold-duotone" class="text-2xl text-cyan-600" />
          </div>
          <span class="text-[11px] font-medium text-slate-600 leading-tight">Live Trafic</span>
        </NuxtLink>

        <NuxtLink to="/user/invoice" class="flex flex-col items-center group">
          <div class="w-11 h-11 rounded-2xl bg-sky-50 flex items-center justify-center mb-1.5 group-active:scale-95 transition">
            <Icon icon="solar:history-bold-duotone" class="text-2xl text-sky-600" />
          </div>
          <span class="text-[11px] font-medium text-slate-600 leading-tight">Riwayat Bayar</span>
        </NuxtLink>

        <NuxtLink to="/user/profile" class="flex flex-col items-center group">
          <div class="w-11 h-11 rounded-2xl bg-indigo-50 flex items-center justify-center mb-1.5 group-active:scale-95 transition">
            <Icon icon="solar:router-bold-duotone" class="text-2xl text-indigo-600" />
          </div>
          <span class="text-[11px] font-medium text-slate-600 leading-tight">Info Router</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Banner Upgrade Paket (Gradien Biru Gemini) -->
    <div class="px-5 mt-6">
      <div class="bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-500 rounded-2xl p-4 text-white flex items-center justify-between shadow-sm shadow-blue-500/20">
        <div>
          <span class="text-[10px] uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded font-semibold">
            Upgrade Hemat
          </span>
          <h4 class="font-bold text-sm mt-1">Tambah Kecepatan ke 50 Mbps</h4>
          <p class="text-xs text-blue-50 mt-0.5">Cuma tambah Rp 50.000/bulan!</p>
        </div>
        <NuxtLink
          to="/user/profile"
          aria-label="Detail Paket dan Router"
          class="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center shrink-0 hover:bg-white/30 transition"
        >
          <Icon icon="solar:alt-arrow-right-bold-duotone" class="text-xl text-white" />
        </NuxtLink>
      </div>
    </div>

    <!-- Modal Data Digunakan Bulan Ini -->
    <div
      v-if="showUsageModal"
      @click.self="showUsageModal = false"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end justify-center"
    >
      <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-xl">
        <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>

        <div class="flex justify-between items-center mb-4">
          <div class="flex items-center gap-2.5">
            <div class="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <Icon icon="solar:chart-2-bold-duotone" class="text-xl" />
            </div>
            <div>
              <h3 class="font-bold text-slate-800 text-sm">Data Digunakan Bulan Ini</h3>
              <p class="text-[11px] text-slate-400">Periode Desember 2026 • WF-88291</p>
            </div>
          </div>
          <button
            type="button"
            @click="showUsageModal = false"
            aria-label="Tutup modal pemakaian data"
            class="text-slate-400 hover:text-slate-600"
          >
            <Icon icon="solar:close-circle-bold-duotone" class="text-2xl" />
          </button>
        </div>

        <div class="bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 rounded-2xl p-4 text-white">
          <p class="text-xs text-blue-100">Total Trafik Terpakai</p>
          <p class="text-3xl font-extrabold mt-0.5 tracking-tight">{{ totalUsedGb }} GB</p>
          <p class="text-[11px] text-blue-100 mt-1">
            Kecepatan penuh 30 Mbps • Tidak ada batasan kuota
          </p>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 text-left">
          <div class="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
            <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Icon icon="solar:download-minimalistic-bold-duotone" class="text-blue-600 text-sm" />
              <span>Download</span>
            </div>
            <p class="text-base font-extrabold text-slate-800 mt-1">{{ monthlyUsage.downloadGb }} GB</p>
          </div>
          <div class="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
            <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
              <Icon icon="solar:upload-minimalistic-bold-duotone" class="text-sky-600 text-sm" />
              <span>Upload</span>
            </div>
            <p class="text-base font-extrabold text-slate-800 mt-1">{{ monthlyUsage.uploadGb }} GB</p>
          </div>
        </div>

        <button
          type="button"
          @click="showUsageModal = false"
          class="mt-5 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-2xl text-xs transition"
        >
          Tutup
        </button>
      </div>
    </div>

    <!-- Modal Ganti Password WiFi -->
    <div
      v-if="showWifiModal"
      @click.self="showWifiModal = false"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end justify-center"
    >
      <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-xl">
        <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>
        <div class="flex justify-between items-center mb-4">
          <div class="flex items-center gap-2">
            <Icon icon="solar:shield-keyhole-bold-duotone" class="text-xl text-blue-600" />
            <h3 class="font-bold text-slate-800">Ubah Nama & Sandi WiFi</h3>
          </div>
          <button type="button" @click="showWifiModal = false" aria-label="Tutup modal" class="text-slate-400 hover:text-slate-600">
            <Icon icon="solar:close-circle-bold-duotone" class="text-2xl" />
          </button>
        </div>
        <form @submit.prevent="saveWifiConfig" class="space-y-3">
          <div>
            <label class="text-xs text-slate-500">Nama WiFi (SSID)</label>
            <input
              v-model="wifiSsid"
              type="text"
              class="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label class="text-xs text-slate-500">Password Baru</label>
            <input
              v-model="wifiPassword"
              type="password"
              placeholder="Minimal 8 karakter"
              class="w-full mt-1 px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <button
            type="submit"
            class="w-full bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white font-semibold py-2.5 rounded-xl text-sm mt-2 shadow-sm transition"
          >
            Simpan Perubahan
          </button>
        </form>
      </div>
    </div>

    <!-- Toast Notifikasi -->
    <div
      v-if="toastMessage"
      class="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 whitespace-nowrap"
    >
      <Icon icon="solar:check-circle-bold" class="text-emerald-400 text-base" />
      <span>{{ toastMessage }}</span>
    </div>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'user' })

const showWifiModal = ref(false)
const showUsageModal = ref(false)
const wifiSsid = ref('Budi_Home_5G')
const wifiPassword = ref('')
const toastMessage = ref('')

// Pemakaian data bulan ini (dalam GB)
const monthlyUsage = ref({
  downloadGb: 432,
  uploadGb: 68
})

const totalUsedGb = computed(
  () => monthlyUsage.value.downloadGb + monthlyUsage.value.uploadGb
)

// Seluruh tagihan yang belum dibayar
const unpaidBills = ref([
  { id: 'INV-11', period: 'Nov', dueDate: '10 Nov 2026', amount: 250000, overdue: true },
  { id: 'INV-12', period: 'Des', dueDate: '10 Des 2026', amount: 250000, overdue: false }
])

const totalBillAmount = computed(() =>
  unpaidBills.value.reduce((sum, bill) => sum + bill.amount, 0)
)

const hasOverdueBill = computed(() =>
  unpaidBills.value.some((bill) => bill.overdue)
)

const unpaidPeriodsText = computed(() =>
  unpaidBills.value.map((bill) => bill.period).join(' & ')
)

const nearestDueDate = computed(() => {
  const overdueBill = unpaidBills.value.find((bill) => bill.overdue)
  return overdueBill ? overdueBill.dueDate : unpaidBills.value[0]?.dueDate || '-'
})

const saveWifiConfig = () => {
  showWifiModal.value = false
  wifiPassword.value = ''
  toastMessage.value = `Pengaturan WiFi "${wifiSsid.value}" disimpan`
  setTimeout(() => {
    toastMessage.value = ''
  }, 2500)
}

const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(n)
</script>