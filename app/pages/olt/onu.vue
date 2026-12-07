<template>
  <div class="space-y-6">
    
    <!-- HEADER & OLT SYSTEM INFO -->
    <div class="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 border-b border-slate-800/80 pb-5">
      <div class="flex items-center gap-3.5">
        <div class="w-11 h-11 rounded-2xl bg-amber-600/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10 shrink-0">
          <Icon icon="solar:box-minimalistic-bold-duotone" class="text-2xl" />
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            EPON OLT Dashboard
            <span v-if="!isOltLoading && oltData" class="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/30 animate-pulse">
              CONNECTED
            </span>
          </h1>
          <p class="text-xs text-slate-400 font-mono mt-0.5">{{ oltData?.info?.sysName || 'Menghubungkan ke OLT...' }}</p>
        </div>
      </div>

      <!-- OLT Hardware Metrics (CPU, RAM, Uptime) -->
      <div v-if="!isOltLoading && oltData" class="flex flex-wrap items-center gap-2 w-full xl:w-auto">
        <div class="flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
          <Icon icon="solar:cpu-bolt-bold-duotone" class="text-sky-400 text-lg" />
          <div>
            <div class="text-[9px] font-bold text-slate-500 uppercase">CPU Load</div>
            <div class="text-xs font-mono font-black text-white">{{ oltData.stats.cpu_usage_percent }}%</div>
          </div>
        </div>
        <div class="flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
          <Icon icon="solar:database-bold-duotone" class="text-purple-400 text-lg" />
          <div>
            <div class="text-[9px] font-bold text-slate-500 uppercase">RAM Usage</div>
            <div class="text-xs font-mono font-black text-white">{{ oltData.stats.ram_usage_percent }}%</div>
          </div>
        </div>
        <div class="flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3 py-1.5 rounded-xl">
          <Icon icon="solar:stopwatch-bold-duotone" class="text-emerald-400 text-lg" />
          <div>
            <div class="text-[9px] font-bold text-slate-500 uppercase">Uptime</div>
            <div class="text-xs font-mono font-black text-white">{{ oltData.stats.uptime_formatted }}</div>
          </div>
        </div>
        
        <button @click="refreshData" class="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 text-slate-300 hover:text-amber-400 transition-all cursor-pointer group">
          <Icon icon="solar:refresh-circle-bold-duotone" class="text-xl group-hover:rotate-180 transition-transform duration-500" />
        </button>
      </div>
    </div>

    <!-- METRICS WIDGET (TOTAL ONU) -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
      <div @click="statusFilter = 'all'" class="glass-card p-4 rounded-2xl border border-slate-800/80 bg-slate-900/40 hover:border-slate-700 cursor-pointer transition-all">
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total ONU</span>
          <Icon icon="solar:devices-bold-duotone" class="text-xl text-slate-400" />
        </div>
        <p class="text-2xl font-black text-white mt-2 font-mono">{{ stats.total }}</p>
      </div>

      <div @click="statusFilter = 'online'" class="glass-card p-4 rounded-2xl border border-emerald-500/20 bg-emerald-950/10 hover:border-emerald-500/40 cursor-pointer transition-all">
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Online</span>
          <Icon icon="solar:check-circle-bold-duotone" class="text-xl text-emerald-400" />
        </div>
        <p class="text-2xl font-black text-emerald-400 mt-2 font-mono">{{ stats.online }}</p>
      </div>

      <div @click="statusFilter = 'offline'" class="glass-card p-4 rounded-2xl border border-slate-800/80 bg-slate-900/40 hover:border-slate-700 cursor-pointer transition-all">
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Offline (LOS)</span>
          <Icon icon="solar:close-circle-bold-duotone" class="text-xl text-slate-500" />
        </div>
        <p class="text-2xl font-black text-slate-300 mt-2 font-mono">{{ stats.offline }}</p>
      </div>

      <div @click="statusFilter = 'warning'" class="glass-card p-4 rounded-2xl border border-rose-500/20 bg-rose-950/10 hover:border-rose-500/40 cursor-pointer transition-all">
        <div class="flex justify-between items-center">
          <span class="text-[11px] font-bold text-rose-400 uppercase tracking-wider">RX Buruk</span>
          <Icon icon="solar:danger-triangle-bold-duotone" class="text-xl text-rose-400" />
        </div>
        <p class="text-2xl font-black text-rose-400 mt-2 font-mono">{{ stats.warning }}</p>
      </div>
    </div>

    <!-- TOOLBAR SEARCH & TABS -->
    <div class="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-slate-900/60 p-2 rounded-2xl border border-slate-800/80 backdrop-blur-xl">
      <div class="relative flex-1">
        <span class="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
          <Icon icon="solar:magnifer-bold-duotone" class="text-base" />
        </span>
        <input 
          v-model="searchQuery" 
          type="text" 
          placeholder="Cari nama ONU..." 
          class="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs font-mono text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500/60 transition-all"
        >
      </div>

      <div class="flex gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800 overflow-x-auto hide-scrollbar">
        <button 
          v-for="tab in ['all', 'online', 'offline', 'warning']" 
          :key="tab"
          @click="statusFilter = tab"
          :class="statusFilter === tab ? 'bg-amber-600 text-white font-extrabold shadow' : 'text-slate-400 hover:text-slate-200 font-semibold'"
          class="px-3 py-1.5 rounded-lg text-xs capitalize transition-all cursor-pointer whitespace-nowrap"
        >
          {{ tab === 'warning' ? 'RX Bad' : tab }}
        </button>
        <!-- Toggle View -->
        <div class="w-px h-6 bg-slate-800 my-auto mx-1"></div>
        <button @click="viewMode = 'table'" :class="viewMode === 'table' ? 'bg-slate-800 text-amber-400' : 'text-slate-500'" class="p-1.5 rounded-lg transition-all"><Icon icon="solar:list-bold-duotone" class="text-sm" /></button>
        <button @click="viewMode = 'grid'" :class="viewMode === 'grid' ? 'bg-slate-800 text-amber-400' : 'text-slate-500'" class="p-1.5 rounded-lg transition-all"><Icon icon="solar:widget-5-bold-duotone" class="text-sm" /></button>
      </div>
    </div>

    <!-- LOADING STATE -->
    <div v-if="isOnuLoading" class="py-20 text-center text-slate-400 font-mono text-xs">
      <Icon icon="solar:refresh-circle-bold-duotone" class="text-4xl text-amber-500 animate-spin mx-auto mb-3" />
      Menarik data SNMP dari OLT...
    </div>

    <!-- VIEW 1: DATA TABLE -->
    <div v-else-if="viewMode === 'table'" class="glass-card rounded-2xl border border-slate-800/80 overflow-hidden shadow-2xl">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[700px]">
          <thead>
            <tr class="border-b border-slate-800 bg-slate-950/60 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
              <th class="py-3.5 px-4">Status</th>
              <th class="py-3.5 px-4">ONU Name</th>
              <th class="py-3.5 px-4">RX Power (dBm)</th>
              <th class="py-3.5 px-4">Jarak (m)</th>
              <th class="py-3.5 px-4">Suhu (°C)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/50 text-xs">
            <tr v-if="filteredOnus.length === 0">
              <td colspan="5" class="py-10 text-center text-slate-500 font-mono">Tidak ada data ONU ditemukan.</td>
            </tr>
            <tr v-for="onu in filteredOnus" :key="onu.index" class="hover:bg-slate-800/40 transition-colors group">
              <td class="py-3 px-4">
                <span v-if="onu.is_online" class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> ONLINE
                </span>
                <span v-else class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-slate-800 text-slate-400 border border-slate-700/60 font-mono">
                  <span class="w-1.5 h-1.5 rounded-full bg-slate-500"></span> OFFLINE
                </span>
              </td>
              <td class="py-3 px-4 font-extrabold text-white text-sm">{{ onu.name }}</td>
              <td class="py-3 px-4 font-mono font-bold" :class="getRxColorClass(onu.rx_power_dbm, onu.is_online)">
                {{ onu.is_online ? (onu.rx_power_dbm || '-') : 'LOS' }}
              </td>
              <td class="py-3 px-4 font-mono text-slate-300">{{ onu.is_online ? onu.distance : '-' }}</td>
              <td class="py-3 px-4 font-mono text-slate-300">
                <span v-if="onu.is_online" class="flex items-center gap-1">
                  <Icon icon="solar:temperature-bold-duotone" :class="onu.temperature > 50 ? 'text-rose-400' : 'text-sky-400'" />
                  {{ onu.temperature }}
                </span>
                <span v-else>-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- VIEW 2: GRID CARDS (Optimal untuk HP) -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <div 
        v-for="onu in filteredOnus" 
        :key="onu.index"
        class="glass-card p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between"
        :class="!onu.is_online ? 'bg-slate-900/40 border-slate-800' : getRxBorderClass(onu.rx_power_dbm)"
      >
        <div class="flex justify-between items-start mb-3">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center text-lg border" :class="onu.is_online ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-slate-800 text-slate-500 border-slate-700'">
              <Icon icon="solar:router-bold-duotone" />
            </div>
            <div>
              <h3 class="font-extrabold text-white text-sm truncate max-w-[120px]">{{ onu.name }}</h3>
              <p class="text-[9px] font-mono text-slate-400">ID: {{ onu.index }}</p>
            </div>
          </div>
          <span v-if="onu.is_online" class="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse"></span>
          <span v-else class="w-2 h-2 rounded-full bg-slate-600"></span>
        </div>

        <div class="grid grid-cols-2 gap-2 text-xs bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 font-mono">
          <div>
            <span class="text-[9px] text-slate-500 block uppercase font-sans font-bold">RX Power</span>
            <span class="font-black" :class="getRxColorClass(onu.rx_power_dbm, onu.is_online)">
              {{ onu.is_online ? onu.rx_power_dbm + ' dBm' : 'LOS' }}
            </span>
          </div>
          <div>
            <span class="text-[9px] text-slate-500 block uppercase font-sans font-bold">Jarak</span>
            <span class="text-slate-300 font-bold">{{ onu.is_online ? onu.distance + ' m' : '-' }}</span>
          </div>
          <div class="col-span-2 pt-1.5 border-t border-slate-800 flex justify-between items-center">
            <span class="text-[9px] text-slate-500 uppercase font-sans font-bold">Suhu Modem</span>
            <span class="text-slate-300 font-bold flex items-center gap-1">
              <Icon v-if="onu.is_online" icon="solar:temperature-bold-duotone" :class="onu.temperature > 50 ? 'text-rose-400' : 'text-sky-400'" />
              {{ onu.is_online ? onu.temperature + ' °C' : '-' }}
            </span>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'default' })

// State
const oltData = ref(null)
const onus = ref([])
const isOltLoading = ref(true)
const isOnuLoading = ref(true)

const searchQuery = ref('')
const statusFilter = ref('all')
const viewMode = ref('grid')

// Computed Stats
const stats = computed(() => {
  const total = onus.value.length
  const online = onus.value.filter(o => o.is_online).length
  const offline = total - online
  const warning = onus.value.filter(o => o.is_online && parseFloat(o.rx_power_dbm) <= -26).length
  
  return { total, online, offline, warning }
})

// Computed Filtered List
const filteredOnus = computed(() => {
  return onus.value.filter(o => {
    // Filter by Status Tabs
    if (statusFilter.value === 'online' && !o.is_online) return false
    if (statusFilter.value === 'offline' && o.is_online) return false
    if (statusFilter.value === 'warning' && (!o.is_online || parseFloat(o.rx_power_dbm) > -26)) return false

    // Filter by Search
    if (searchQuery.value) {
      return o.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    }
    return true
  })
})

// Helper Stylings
const getRxColorClass = (rx, isOnline) => {
  if (!isOnline) return 'text-slate-500'
  const val = parseFloat(rx)
  if (isNaN(val)) return 'text-slate-400'
  if (val <= -28) return 'text-rose-400' // Bad
  if (val <= -25) return 'text-amber-400' // Warning
  return 'text-emerald-400' // Good
}

const getRxBorderClass = (rx) => {
  const val = parseFloat(rx)
  if (isNaN(val)) return 'bg-slate-900/40 border-slate-800'
  if (val <= -28) return 'bg-rose-950/10 border-rose-500/30' 
  if (val <= -25) return 'bg-amber-950/10 border-amber-500/30' 
  return 'bg-emerald-950/10 border-emerald-500/20' 
}

// Fetch Data
const refreshData = async () => {
  fetchOltInfo()
  fetchOnuList()
}

const fetchOltInfo = async () => {
  isOltLoading.value = true
  try {
    const res = await $fetch('/api/olt/info')
    if (res.success) oltData.value = res
  } catch (error) {
    console.error("Gagal load OLT Info:", error)
  } finally {
    isOltLoading.value = false
  }
}

const fetchOnuList = async () => {
  isOnuLoading.value = true
  try {
    const res = await $fetch('/api/olt/onu')
    if (res.success) onus.value = res.onus
  } catch (error) {
    console.error("Gagal load ONU List:", error)
  } finally {
    isOnuLoading.value = false
  }
}

onMounted(() => {
  // Deteksi otomatis layar untuk layout Grid/Table
  if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
    viewMode.value = 'table'
  }
  refreshData()
})
</script>

<style scoped>
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>