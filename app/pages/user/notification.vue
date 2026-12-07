<template>
  <div class="pb-10">
    <!-- Top App Bar -->
    <div class="bg-white/90 backdrop-blur-md p-5 sticky top-0 z-30 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-2.5 min-w-0">
        <NuxtLink
          to="/user"
          aria-label="Kembali ke Beranda"
          class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 hover:bg-blue-100 active:scale-95 transition"
        >
          <Icon icon="solar:alt-arrow-left-bold-duotone" class="text-lg" />
        </NuxtLink>
        <div class="flex items-center gap-2 min-w-0">
          <h1 class="text-base font-bold text-slate-800 truncate">Notifikasi</h1>
          <span
            v-if="unreadCount > 0"
            class="text-[11px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded-full shrink-0"
          >
            {{ unreadCount }}
          </span>
        </div>
      </div>

      <button
        type="button"
        :disabled="unreadCount === 0"
        @click="markAllAsRead"
        class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 transition"
        :class="
          unreadCount > 0
            ? 'text-blue-600 bg-blue-50 hover:bg-blue-100 active:scale-95'
            : 'text-slate-400 bg-slate-100 cursor-default'
        "
      >
        <Icon icon="solar:check-read-bold-duotone" class="text-sm" />
        <span>Tandai dibaca</span>
      </button>
    </div>

    <div class="p-5 space-y-4">
      <!-- Filter Kategori -->
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          v-for="tab in filterTabs"
          :key="tab.id"
          type="button"
          @click="activeFilter = tab.id"
          :class="
            activeFilter === tab.id
              ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/20'
              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
          "
          class="px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition flex items-center gap-1.5"
        >
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.id === 'unread' && unreadCount > 0"
            :class="activeFilter === 'unread' ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'"
            class="text-[10px] font-bold px-1.5 py-0.2 rounded-full"
          >
            {{ unreadCount }}
          </span>
        </button>
      </div>

      <!-- Daftar Notifikasi -->
      <div
        v-if="filteredNotifications.length > 0"
        class="bg-white rounded-2xl border border-slate-100 shadow-2xs divide-y divide-slate-100 overflow-hidden"
      >
        <div
          v-for="item in filteredNotifications"
          :key="item.id"
          @click="openNotification(item)"
          :class="item.unread ? 'bg-blue-50/45 hover:bg-blue-50/70' : 'bg-white hover:bg-slate-50/80'"
          class="p-4 flex items-start gap-3 cursor-pointer active:bg-slate-100/70 transition relative"
        >
          <!-- Indikator garis kiri untuk pesan belum dibaca -->
          <span
            v-if="item.unread"
            class="absolute left-0 top-3 bottom-3 w-1 bg-blue-600 rounded-r-full"
          ></span>

          <div
            :class="item.iconStyle"
            class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          >
            <Icon :icon="item.icon" class="text-xl" />
          </div>

          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <p
                :class="item.unread ? 'text-slate-900' : 'text-slate-700'"
                class="text-xs font-bold leading-snug"
              >
                {{ item.title }}
              </p>
              <span
                v-if="item.unread"
                class="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1"
              ></span>
            </div>

            <p class="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-2">
              {{ item.message }}
            </p>

            <div class="mt-2.5 flex items-center justify-between gap-2">
              <span class="text-[10px] font-medium text-slate-400">{{ item.time }}</span>
              <NuxtLink
                v-if="item.link"
                :to="item.link"
                @click.stop="item.unread = false"
                class="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 hover:text-blue-700 shrink-0"
              >
                <span>{{ item.linkLabel }}</span>
                <Icon icon="solar:alt-arrow-right-linear" class="text-xs" />
              </NuxtLink>
              <span
                v-else
                class="text-[10px] font-medium text-slate-400"
              >
                Ketuk detail
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div
        v-else
        class="bg-white rounded-2xl border border-slate-100 p-8 text-center shadow-2xs"
      >
        <div class="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Icon icon="solar:bell-off-bold-duotone" class="text-2xl" />
        </div>
        <p class="text-sm font-bold text-slate-700">Tidak Ada Notifikasi</p>
        <p class="text-xs text-slate-400 mt-1">
          Semua pemberitahuan pada kategori ini sudah terbaca.
        </p>
      </div>
    </div>

    <!-- Modal Detail Notifikasi -->
    <div
      v-if="selectedItem"
      @click.self="selectedItem = null"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end justify-center"
    >
      <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-xl">
        <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>

        <div class="flex items-start gap-3.5">
          <div
            :class="selectedItem.iconStyle"
            class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
          >
            <Icon :icon="selectedItem.icon" class="text-2xl" />
          </div>
          <div class="min-w-0 flex-1">
            <span class="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {{ selectedItem.categoryLabel }}
            </span>
            <h3 class="text-sm font-bold text-slate-800 mt-0.5 leading-snug">
              {{ selectedItem.title }}
            </h3>
            <p class="text-[11px] text-slate-400 mt-0.5">{{ selectedItem.time }}</p>
          </div>
        </div>

        <div class="mt-4 bg-slate-50 rounded-2xl p-4 border border-slate-100">
          <p class="text-xs text-slate-600 leading-relaxed">
            {{ selectedItem.message }}
          </p>
        </div>

        <div class="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            @click="selectedItem = null"
            class="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-2xl text-xs transition"
          >
            Tutup
          </button>
          <NuxtLink
            v-if="selectedItem.link"
            :to="selectedItem.link"
            @click="selectedItem = null"
            class="flex-1 bg-gradient-to-r from-blue-600 to-sky-500 text-white font-bold py-3 rounded-2xl text-xs text-center shadow-xs hover:opacity-95 transition"
          >
            {{ selectedItem.linkLabel }}
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Toast Konfirmasi -->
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

const activeFilter = ref('all')
const selectedItem = ref(null)
const toastMessage = ref('')

const filterTabs = [
  { id: 'all', label: 'Semua' },
  { id: 'unread', label: 'Belum Dibaca' },
  { id: 'billing', label: 'Tagihan' },
  { id: 'network', label: 'Jaringan' }
]

const notifications = ref([
  {
    id: 1,
    category: 'billing',
    categoryLabel: 'Info Tagihan',
    unread: true,
    title: 'Tagihan Desember 2026 Telah Terbit',
    message:
      'Tagihan bulanan Home Fiber 30 Mbps sebesar Rp 250.000 sudah tersedia dengan jatuh tempo 10 Des 2026. Lakukan pembayaran tepat waktu untuk menghindari denda keterlambatan.',
    time: 'Hari ini • 08:15',
    icon: 'solar:bill-list-bold-duotone',
    iconStyle: 'bg-blue-50 text-blue-600',
    link: '/user/invoice',
    linkLabel: 'Lihat Tagihan'
  },
  {
    id: 2,
    category: 'billing',
    categoryLabel: 'Pengingat Tunggakan',
    unread: true,
    title: 'Pengingat Tagihan Sebelumnya',
    message:
      'Masih terdapat tagihan periode November 2026 sebesar Rp 250.000 yang belum tercatat lunas. Segera selesaikan agar layanan internet Anda tetap berjalan lancar tanpa isolir.',
    time: 'Kemarin • 16:40',
    icon: 'solar:info-circle-bold-duotone',
    iconStyle: 'bg-amber-50 text-amber-600',
    link: '/user/invoice',
    linkLabel: 'Bayar Sekarang'
  },
  {
    id: 3,
    category: 'network',
    categoryLabel: 'Pemeliharaan Jaringan',
    unread: false,
    title: 'Pemeliharaan Jaringan Terjadwal',
    message:
      'Akan dilakukan pengecekan dan optimasi jalur fiber optic area Sukabumi pada pukul 01:00 - 03:00 WIB. Gangguan koneksi singkat mungkin terjadi selama proses berlangsung.',
    time: '03 Des 2026',
    icon: 'solar:wi-fi-router-bold-duotone',
    iconStyle: 'bg-sky-50 text-sky-600',
    link: '',
    linkLabel: ''
  },
  {
    id: 4,
    category: 'billing',
    categoryLabel: 'Konfirmasi Pembayaran',
    unread: false,
    title: 'Pembayaran Oktober 2026 Diterima',
    message:
      'Pembayaran tagihan periode Oktober 2026 sebesar Rp 250.000 melalui BCA Virtual Account telah berhasil dikonfirmasi oleh sistem.',
    time: '14 Okt 2026',
    icon: 'solar:check-circle-bold-duotone',
    iconStyle: 'bg-emerald-50 text-emerald-600',
    link: '/user/invoice',
    linkLabel: 'Lihat Riwayat'
  }
])

const unreadCount = computed(() =>
  notifications.value.filter((item) => item.unread).length
)

const filteredNotifications = computed(() => {
  if (activeFilter.value === 'unread') {
    return notifications.value.filter((item) => item.unread)
  }
  if (activeFilter.value === 'billing' || activeFilter.value === 'network') {
    return notifications.value.filter((item) => item.category === activeFilter.value)
  }
  return notifications.value
})

const openNotification = (item) => {
  item.unread = false
  selectedItem.value = item
}

const markAllAsRead = () => {
  if (unreadCount.value === 0) return
  notifications.value.forEach((item) => {
    item.unread = false
  })
  toastMessage.value = 'Semua notifikasi ditandai sudah dibaca'
  setTimeout(() => {
    toastMessage.value = ''
  }, 2500)
}
</script>