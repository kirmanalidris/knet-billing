<template>
  <div class="space-y-6">
    <!-- Header Halaman -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-5">
      <div class="flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-2xl bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/10">
          <Icon icon="solar:network-bold-duotone" class="text-2xl" />
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>PPPoE Secrets</span>
            <span class="text-[10px] font-mono font-semibold bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
              {{ secrets.length }} Akun
            </span>
          </h1>
          <p class="text-xs text-slate-400 font-mono mt-0.5">
            /ip/ppp/secret • Realtime RouterOS Engine
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2.5 w-full sm:w-auto">
        <!-- Toggle Tampilan Tabel / Kartu -->
        <div class="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            @click="viewMode = 'table'"
            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            :class="viewMode === 'table'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white'"
          >
            <Icon icon="solar:list-bold-duotone" class="text-base" />
            <span class="hidden md:inline">Tabel</span>
          </button>
          <button
            type="button"
            @click="viewMode = 'card'"
            class="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            :class="viewMode === 'card'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white'"
          >
            <Icon icon="solar:widget-4-bold-duotone" class="text-base" />
            <span class="hidden md:inline">Kartu</span>
          </button>
        </div>

        <!-- Tombol Refresh -->
        <button
          type="button"
          @click="loadSecrets"
          :disabled="loading"
          aria-label="Refresh data PPPoE"
          class="cursor-pointer p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-slate-300 hover:text-indigo-400 transition-all shadow-sm group disabled:opacity-60"
        >
          <Icon
            icon="solar:refresh-bold"
            class="text-lg transition-transform duration-500"
            :class="loading ? 'animate-spin text-indigo-400' : 'group-hover:rotate-180'"
          />
        </button>

        <!-- Tombol Tambah Secret -->
        <button
          type="button"
          @click="openCreateModal"
          class="flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
        >
          <Icon icon="solar:user-plus-bold-duotone" class="text-lg" />
          <span>Tambah Secret</span>
        </button>
      </div>
    </div>

    <!-- 4 Kartu Statistik -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
      <div
        @click="activeFilter = 'all'"
        class="glass-card p-4 rounded-2xl border bg-slate-900/40 hover:border-slate-700 cursor-pointer transition-all"
        :class="activeFilter === 'all' ? 'border-indigo-500/60 ring-1 ring-indigo-500/30' : 'border-slate-800/80'"
      >
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Pelanggan</span>
          <Icon icon="solar:users-group-rounded-bold-duotone" class="text-xl text-slate-400" />
        </div>
        <p class="text-2xl font-black text-white mt-2 font-mono">{{ secrets.length }}</p>
      </div>

      <div
        @click="activeFilter = 'online'"
        class="glass-card p-4 rounded-2xl border bg-emerald-950/10 hover:border-emerald-500/40 cursor-pointer transition-all"
        :class="activeFilter === 'online' ? 'border-emerald-400 ring-1 ring-emerald-500/40' : 'border-emerald-500/20'"
      >
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Active Online</span>
          <Icon icon="solar:wifi-router-bold-duotone" class="text-xl text-emerald-400" />
        </div>
        <p class="text-2xl font-black text-emerald-400 mt-2 font-mono">{{ onlineCount }}</p>
      </div>

      <div
        @click="activeFilter = 'offline'"
        class="glass-card p-4 rounded-2xl border bg-slate-900/40 hover:border-slate-700 cursor-pointer transition-all"
        :class="activeFilter === 'offline' ? 'border-slate-400 ring-1 ring-slate-500/40' : 'border-slate-800/80'"
      >
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Offline</span>
          <Icon icon="solar:moon-sleep-bold-duotone" class="text-xl text-slate-500" />
        </div>
        <p class="text-2xl font-black text-slate-300 mt-2 font-mono">{{ offlineCount }}</p>
      </div>

      <div
        @click="activeFilter = 'isolir'"
        class="glass-card p-4 rounded-2xl border bg-rose-950/10 hover:border-rose-500/40 cursor-pointer transition-all"
        :class="activeFilter === 'isolir' ? 'border-rose-400 ring-1 ring-rose-500/40' : 'border-rose-500/20'"
      >
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-rose-400 uppercase tracking-wider">Isolir</span>
          <Icon icon="solar:shield-warning-bold-duotone" class="text-xl text-rose-400" />
        </div>
        <p class="text-2xl font-black text-rose-400 mt-2 font-mono">{{ isolirCount }}</p>
      </div>
    </div>

    <!-- Search Bar & Filter Tabs -->
    <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-slate-900/60 p-2 rounded-2xl border border-slate-800/80 backdrop-blur-xl">
      <div class="relative flex-1">
        <span class="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
          <Icon icon="solar:magnifer-linear" class="text-base" />
        </span>
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari akun pelanggan, IP Address, profil paket..."
          class="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500/60 transition-all"
        />
      </div>

      <div class="flex gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 overflow-x-auto hide-scrollbar">
        <button
          v-for="tab in ['all', 'online', 'offline', 'isolir']"
          :key="tab"
          type="button"
          @click="activeFilter = tab"
          class="px-3 py-1.5 rounded-lg text-xs capitalize transition-all cursor-pointer whitespace-nowrap"
          :class="activeFilter === tab
            ? 'bg-indigo-600 text-white font-extrabold shadow'
            : 'text-slate-400 hover:text-slate-200 font-semibold'"
        >
          {{ tab }}
        </button>
      </div>
    </div>

    <!-- Error Alert -->
    <div
      v-if="errorMsg"
      class="bg-rose-950/40 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-2xl text-xs font-mono flex items-center justify-between gap-2"
    >
      <span>{{ errorMsg }}</span>
      <button type="button" @click="loadSecrets" class="underline font-bold text-rose-200 cursor-pointer">
        Coba Lagi
      </button>
    </div>

    <!-- Mode Tabel -->
    <div v-if="viewMode === 'table'" class="glass-card rounded-2xl border border-slate-800/80 overflow-hidden shadow-2xl">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-800 bg-slate-950/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              <th class="py-3.5 px-4">Status</th>
              <th class="py-3.5 px-4">Username / Service</th>
              <th class="py-3.5 px-4">Paket / Profile</th>
              <th class="py-3.5 px-4">Remote IP</th>
              <th class="py-3.5 px-4">Uptime / Last Logout</th>
              <th class="py-3.5 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/50 text-xs">
            <tr v-if="loading && secrets.length === 0">
              <td colspan="6" class="py-16 text-center text-slate-400">
                <Icon icon="solar:refresh-bold" class="text-3xl text-indigo-500 animate-spin mx-auto mb-2" />
                <span class="font-mono text-xs">Sinkronisasi data RouterOS...</span>
              </td>
            </tr>

            <tr v-else-if="filteredSecrets.length === 0">
              <td colspan="6" class="py-12 text-center text-slate-400 font-mono text-xs">
                Tidak ada data PPPoE secret yang sesuai filter.
              </td>
            </tr>

            <tr v-for="item in filteredSecrets" :key="item.id || item.name" class="hover:bg-slate-800/30 transition-colors">
              <td class="py-3.5 px-4">
                <span
                  v-if="isItemIsolir(item)"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                  ISOLIR
                </span>
                <span
                  v-else-if="item.isOnline"
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  ONLINE
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
                  OFFLINE
                </span>
              </td>

              <td class="py-3.5 px-4">
                <div class="font-bold text-white font-mono">{{ item.name }}</div>
                <div class="text-[11px] text-slate-400 font-mono">
                  {{ item.service || 'pppoe' }} • {{ item.lastCallerId || '-' }}
                </div>
                <div v-if="item.comment" class="text-[11px] text-indigo-300/80 mt-0.5">{{ item.comment }}</div>
              </td>

              <td class="py-3.5 px-4">
                <div class="font-semibold text-slate-200">{{ item.kecepatan_clean || item.profile }}</div>
                <div class="text-[11px] font-mono text-slate-400">
                  {{ item.profile }} • {{ item.harga_bulanan || '-' }}
                </div>
              </td>

              <td class="py-3.5 px-4 font-mono text-indigo-300">
                {{ item.remoteAddress || '-' }}
              </td>

              <td class="py-3.5 px-4 font-mono">
                <div class="text-slate-200">{{ item.isOnline ? (item.timeVal || 'Online') : '-' }}</div>
                <div class="text-[11px] text-slate-500">
                  {{ item.lastLoggedOut || '-' }}
                  <span v-if="item.lastDisconnectReason">({{ item.lastDisconnectReason }})</span>
                </div>
              </td>

              <td class="py-3.5 px-4 text-right">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="copyText(item.remoteAddress || item.name)"
                    title="Salin IP / Username"
                    class="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 cursor-pointer transition"
                  >
                    <Icon icon="solar:copy-linear" class="text-sm" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mode Kartu -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      <div
        v-for="item in filteredSecrets"
        :key="item.id || item.name"
        class="glass-card p-4 rounded-2xl border border-slate-800/80 hover:border-indigo-500/40 transition-all space-y-3"
      >
        <div class="flex items-start justify-between gap-2">
          <div>
            <h3 class="font-bold text-sm text-white font-mono">{{ item.name }}</h3>
            <p class="text-[11px] text-slate-400 font-mono">{{ item.kecepatan_clean || item.profile }} • {{ item.harga_bulanan || '-' }}</p>
          </div>
          <span
            v-if="isItemIsolir(item)"
            class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30"
          >
            ISOLIR
          </span>
          <span
            v-else-if="item.isOnline"
            class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
          >
            ONLINE
          </span>
          <span
            v-else
            class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700"
          >
            OFFLINE
          </span>
        </div>

        <div class="bg-slate-950/60 rounded-xl p-2.5 border border-slate-800/70 font-mono text-[11px] space-y-1 text-slate-300">
          <div class="flex justify-between">
            <span class="text-slate-500">Remote IP:</span>
            <span class="text-indigo-300">{{ item.remoteAddress || '-' }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Uptime:</span>
            <span>{{ item.isOnline ? (item.timeVal || '-') : '-' }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Last MAC:</span>
            <span>{{ item.lastCallerId || '-' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Tambah Secret -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="glass-card w-full max-w-md rounded-2xl border border-slate-700/80 p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 class="text-sm font-extrabold text-white font-mono">Tambah PPPoE Secret</h2>
          <button
            type="button"
            @click="showCreateModal = false"
            class="text-slate-400 hover:text-white cursor-pointer"
          >
            <Icon icon="solar:close-circle-bold" class="text-xl" />
          </button>
        </div>

        <form @submit.prevent="submitCreateSecret" class="space-y-3 text-xs">
          <div>
            <label class="block text-slate-400 font-mono mb-1">Username PPPoE</label>
            <input
              v-model="newSecret.name"
              type="text"
              required
              placeholder="contoh: budi@cikuray_01"
              class="glass-input rounded-xl px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label class="block text-slate-400 font-mono mb-1">Password</label>
            <input
              v-model="newSecret.password"
              type="text"
              required
              placeholder="11223344"
              class="glass-input rounded-xl px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label class="block text-slate-400 font-mono mb-1">Profile Paket</label>
            <input
              v-model="newSecret.profile"
              type="text"
              required
              placeholder="5Mbps / 10Mbps burst"
              class="glass-input rounded-xl px-3 py-2 font-mono"
            />
          </div>

          <div>
            <label class="block text-slate-400 font-mono mb-1">Remote Address (Opsional)</label>
            <input
              v-model="newSecret.remoteAddress"
              type="text"
              placeholder="10.200.207.xxx"
              class="glass-input rounded-xl px-3 py-2 font-mono"
            />
          </div>

          <div v-if="createFeedback" class="text-[11px] font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-3 py-2 rounded-xl">
            {{ createFeedback }}
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              @click="showCreateModal = false"
              class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
            >
              Simpan Secret
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue'

const secrets = ref([])
const loading = ref(false)
const errorMsg = ref('')
const searchQuery = ref('')
const activeFilter = ref('all')
const viewMode = ref('table')
const showCreateModal = ref(false)
const createFeedback = ref('')

const newSecret = reactive({
  name: '',
  password: '',
  profile: '5Mbps',
  remoteAddress: ''
})

const isItemIsolir = (item) =>
  Boolean(item?.isIsolir) || String(item?.profile || '').toLowerCase() === 'pppoe_expired'

const onlineCount = computed(() =>
  secrets.value.filter((item) => Boolean(item?.isOnline) && !isItemIsolir(item)).length
)

const offlineCount = computed(() =>
  secrets.value.filter((item) => !item?.isOnline && !isItemIsolir(item)).length
)

const isolirCount = computed(() =>
  secrets.value.filter((item) => isItemIsolir(item)).length
)

const filteredSecrets = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return secrets.value.filter((item) => {
    const isolir = isItemIsolir(item)
    if (activeFilter.value === 'online' && (!item?.isOnline || isolir)) return false
    if (activeFilter.value === 'offline' && (item?.isOnline || isolir)) return false
    if (activeFilter.value === 'isolir' && !isolir) return false

    if (!q) return true
    return [
      item?.name,
      item?.remoteAddress,
      item?.profile,
      item?.kecepatan_clean,
      item?.lastCallerId,
      item?.comment
    ].some((val) => String(val || '').toLowerCase().includes(q))
  })
})

const loadSecrets = async () => {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await $fetch('/api/mikrotik/pppoe-dashboard')
    secrets.value = Array.isArray(res?.secrets) ? res.secrets : []
  } catch (err) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Gagal sinkronisasi data RouterOS'
  } finally {
    loading.value = false
  }
}

const copyText = async (value) => {
  if (!value || !import.meta.client || !navigator?.clipboard) return
  try {
    await navigator.clipboard.writeText(String(value))
  } catch {
    // Abaikan jika clipboard diblokir browser
  }
}

const openCreateModal = () => {
  createFeedback.value = ''
  newSecret.name = ''
  newSecret.password = ''
  newSecret.profile = '5Mbps'
  newSecret.remoteAddress = ''
  showCreateModal.value = true
}

const submitCreateSecret = async () => {
  try {
    await $fetch('/api/mikrotik/pppoe-secret', {
      method: 'POST',
      body: { ...newSecret }
    })
    createFeedback.value = `Secret "${newSecret.name}" berhasil dikirim ke server.`
    await loadSecrets()
    setTimeout(() => {
      showCreateModal.value = false
    }, 800)
  } catch (err) {
    createFeedback.value = err?.data?.statusMessage || 'Endpoint /api/mikrotik/pppoe-secret belum tersedia atau gagal diproses.'
  }
}

onMounted(() => {
  loadSecrets()
})
</script>