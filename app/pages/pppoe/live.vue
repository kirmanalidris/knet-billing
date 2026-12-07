<template>
  <div class="space-y-6 lg:space-y-8">
    <!-- Header Halaman -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-5">
      <div>
        <h2 class="text-xl font-extrabold text-white tracking-tight">Core Monitoring System</h2>
        <p class="text-sm text-slate-400 mt-1">Real-time MikroTik & Router Status</p>
      </div>
      <div class="flex gap-3">
        <button @click="refreshSemuaData" class="cursor-pointer p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 hover:text-cyan-400 hover:border-cyan-500/40 transition-all shadow-sm group">
          <Icon icon="lucide:refresh-cw" class="text-lg group-hover:rotate-180 transition-transform duration-500" />
        </button>
      </div>
    </div>

    <!-- System Information Cards (Grid) -->
    <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 lg:gap-5">
      <!-- Model -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-cyan-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 flex-shrink-0">
          <Icon icon="lucide:box" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">Model</p>
          <p class="text-sm font-extrabold text-white mt-0.5 truncate">{{ sysInfo.model }}</p>
        </div>
      </div>
      <!-- OS / CPU -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-indigo-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 flex-shrink-0">
          <Icon icon="lucide:cpu" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">OS / CPU</p>
          <p class="text-sm font-extrabold text-white mt-0.5 truncate">{{ sysInfo.version }} ({{ sysInfo.cpu }}%)</p>
        </div>
      </div>
      <!-- RAM -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-emerald-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 flex-shrink-0">
          <Icon icon="lucide:hard-drive" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">RAM Sisa</p>
          <p class="text-sm font-extrabold text-emerald-400 mt-0.5 truncate">{{ sysInfo.ram_free }}M / {{ sysInfo.ram_total }}M</p>
        </div>
      </div>
      <!-- Uptime -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-amber-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-amber-500/10 text-amber-400 flex-shrink-0">
          <Icon icon="lucide:clock" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">Uptime</p>
          <p class="text-sm font-extrabold text-amber-400 mt-0.5 truncate">{{ sysInfo.uptime }}</p>
        </div>
      </div>
      <!-- Voltase -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-sky-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-sky-500/10 text-sky-400 flex-shrink-0">
          <Icon icon="lucide:zap" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">Voltase</p>
          <p class="text-sm font-extrabold text-sky-400 mt-0.5 truncate">{{ sysInfo.voltage }}</p>
        </div>
      </div>
      <!-- Suhu -->
      <div class="glass-card p-5 relative overflow-hidden group hover:border-rose-500/30 transition-all flex items-center gap-3.5">
        <div class="p-3 rounded-xl bg-rose-500/10 text-rose-400 flex-shrink-0">
          <Icon icon="lucide:thermometer" class="text-lg" />
        </div>
        <div class="overflow-hidden">
          <p class="text-[10px] font-semibold text-slate-400 uppercase">Suhu Core</p>
          <p class="text-sm font-extrabold text-rose-400 mt-0.5 truncate">{{ sysInfo.temperature }}</p>
        </div>
      </div>
    </div>

    <!-- Live Bandwidth Monitor (Chart) -->
    <div class="glass-card p-6 space-y-5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <Icon icon="lucide:activity" class="text-cyan-400 text-xl" />
          <span class="font-extrabold text-base tracking-wide text-slate-100">Live Bandwidth Monitor</span>
        </div>
        <select v-model="selectedInterface" @change="resetChart" class="glass-input sm:w-60 py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer">
          <option v-if="interfaces.length === 0" value="">Memuat interfaces...</option>
          <option v-for="iface in interfaces" :key="iface.name" :value="iface.name">
            {{ iface.name }} ({{ iface.type }})
          </option>
        </select>
      </div>

      <div class="h-60 w-full relative">
        <canvas ref="chartCanvas"></canvas>
      </div>

      <div class="flex items-center gap-6 text-xs font-semibold pt-4 border-t border-slate-800/60">
        <div class="flex items-center gap-2">
          <span class="w-3 h-1.5 rounded-full bg-indigo-500"></span>
          <span class="text-slate-400">Upload (TX): <span class="text-indigo-400 font-mono font-bold">{{ txRate }} Mbps</span></span>
        </div>
        <div class="flex items-center gap-2">
          <span class="w-3 h-1.5 rounded-full bg-emerald-400"></span>
          <span class="text-slate-400">Download (RX): <span class="text-emerald-400 font-mono font-bold">{{ rxRate }} Mbps</span></span>
        </div>
      </div>
    </div>

    <!-- Statistics Overview Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-5 lg:gap-6">
      <div @click="setFilter('all')" class="glass-card p-6 flex items-center justify-between cursor-pointer hover:border-cyan-500/30" :class="{'border-cyan-500/50': currentFilter === 'all'}">
        <div>
          <p class="text-xs font-semibold text-slate-400 uppercase">Total PPPoE</p>
          <p class="text-3xl font-extrabold text-white mt-2">{{ totalUsers }}</p>
        </div>
        <div class="p-3.5 rounded-2xl bg-cyan-500/10 text-cyan-400">
          <Icon icon="lucide:users" class="text-xl" />
        </div>
      </div>
      <div @click="setFilter('online')" class="glass-card p-6 flex items-center justify-between cursor-pointer hover:border-emerald-500/30" :class="{'border-emerald-500/50': currentFilter === 'online'}">
        <div>
          <p class="text-xs font-semibold text-emerald-400 uppercase">Active Online</p>
          <p class="text-3xl font-extrabold text-emerald-400 mt-2">{{ onlineUsers }}</p>
        </div>
        <div class="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-400">
          <Icon icon="lucide:wifi" class="text-xl" />
        </div>
      </div>
      <div @click="setFilter('offline')" class="glass-card p-6 flex items-center justify-between cursor-pointer hover:border-rose-500/30" :class="{'border-rose-500/50': currentFilter === 'offline'}">
        <div>
          <p class="text-xs font-semibold text-rose-400 uppercase">Disconnected</p>
          <p class="text-3xl font-extrabold text-rose-400 mt-2">{{ offlineUsers }}</p>
        </div>
        <div class="p-3.5 rounded-2xl bg-rose-500/10 text-rose-400">
          <Icon icon="lucide:wifi-off" class="text-xl" />
        </div>
      </div>
    </div>

    <!-- Search & List Users -->
    <div class="flex flex-col sm:flex-row gap-4">
      <input v-model="searchQuery" type="text" placeholder="Cari nama akun..." class="glass-input flex-1 py-2.5 px-4 rounded-xl text-xs">
      <select v-model="sortBy" class="glass-input sm:w-64 py-2.5 px-4 rounded-xl text-xs cursor-pointer">
        <option value="name_asc">Urutkan: Nama (A-Z)</option>
        <option value="online_newest">Online Terbaru</option>
      </select>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-5">
      <div v-if="filteredUsers.length === 0" class="col-span-full py-16 text-center glass-card text-slate-400 text-sm">
        Tidak ada data akun ditemukan.
      </div>
      <div v-for="user in filteredUsers" :key="user.name" class="glass-card p-5 flex flex-col justify-between" :class="{'border-emerald-500/20': user.isOnline, 'border-rose-500/30': user.isIsolir}">
        <div class="flex justify-between items-start mb-4">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold" :class="user.isOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-800 text-slate-400'">
              <Icon icon="solar:user-bold-duotone" />
            </div>
            <div>
              <h3 class="font-bold text-white text-sm truncate">{{ user.name }}</h3>
              <p class="text-[10px] text-slate-400">{{ user.service }}</p>
            </div>
          </div>
          <span v-if="user.isIsolir" class="px-2 py-1 bg-rose-500/15 text-rose-400 text-[10px] font-bold rounded-full">ISOLIR</span>
          <span v-else-if="user.isOnline" class="px-2 py-1 bg-emerald-500/15 text-emerald-400 text-[10px] font-bold rounded-full">ONLINE</span>
          <span v-else class="px-2 py-1 bg-slate-800 text-slate-400 text-[10px] font-bold rounded-full">OFFLINE</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs border-t border-slate-800/60 pt-3">
          <div>
            <span class="text-[10px] text-slate-400 block uppercase">Profile</span>
            <span class="text-cyan-400 font-bold truncate">{{ user.profile }}</span>
          </div>
          <div>
            <span class="text-[10px] text-slate-400 block uppercase">{{ user.isOnline ? 'Uptime' : 'Last Logout' }}</span>
            <span :class="user.isOnline ? 'text-emerald-400' : 'text-slate-400'">{{ user.timeVal }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import Chart from 'chart.js/auto'

// Menggunakan layout bawaan yang tadi kita set (yang lebar penuh)
definePageMeta({ layout: 'default' })

const sysInfo = ref({ model: 'Memuat...', version: 'v0', cpu: 0, ram_free: 0, ram_total: 0, uptime: '00:00', voltage: 'N/A', temperature: 'N/A' })
const interfaces = ref([])
const selectedInterface = ref('')
const txRate = ref('0.0')
const rxRate = ref('0.0')

const users = ref([])
const totalUsers = ref(0)
const onlineUsers = ref(0)
const offlineUsers = ref(0)

const searchQuery = ref('')
const currentFilter = ref('all')
const sortBy = ref('name_asc')

let chartInstance = null
const chartCanvas = ref(null)
const chartData = { labels: Array(60).fill(''), datasets: [{ label: 'TX', data: Array(60).fill(0), borderColor: '#6366f1', fill: true }, { label: 'RX', data: Array(60).fill(0), borderColor: '#34d399', fill: true }] }

let lastTx = 0, lastRx = 0, isFirstRun = true
let trafficInterval, infoInterval, usersInterval

const refreshSemuaData = () => {
  fetchSysInfo()
  fetchUsers()
  resetChart()
}

const resetChart = () => {
  isFirstRun = true
  chartData.datasets[0].data.fill(0)
  chartData.datasets[1].data.fill(0)
  if (chartInstance) chartInstance.update('none')
}

const setFilter = (f) => { currentFilter.value = f }

const filteredUsers = computed(() => {
  let list = users.value.filter(u => {
    if (currentFilter.value === 'online' && !u.isOnline) return false
    if (currentFilter.value === 'offline' && u.isOnline) return false
    return u.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  })
  
  if (sortBy.value === 'name_asc') list.sort((a, b) => a.name.localeCompare(b.name))
  // Tambahkan logika sort lain jika diperlukan
  return list
})

const fetchSysInfo = async () => {
  try {
    sysInfo.value = await $fetch('/api/mikrotik/system-info')
  } catch (e) { console.error('SysInfo error', e) }
}

const fetchInterfaces = async () => {
  try {
    interfaces.value = await $fetch('/api/mikrotik/interfaces')
    if (interfaces.value.length > 0) {
      selectedInterface.value = interfaces.value.find(i => i.name === 'ether1')?.name || interfaces.value[0].name
    }
  } catch (e) { console.error('Interfaces error', e) }
}

const fetchTraffic = async () => {
  if (!selectedInterface.value) return
  try {
    const data = await $fetch('/api/mikrotik/live-traffic')
    const iface = data.interfaces.find(i => i.name === selectedInterface.value)
    if (!iface) return
    
    const curTx = iface['tx-byte'] || 0
    const curRx = iface['rx-byte'] || 0
    
    if (!isFirstRun) {
      txRate.value = (((curTx - lastTx) * 8) / 1000000).toFixed(1)
      rxRate.value = (((curRx - lastRx) * 8) / 1000000).toFixed(1)
    }
    
    lastTx = curTx; lastRx = curRx; isFirstRun = false

    chartData.labels.shift()
    chartData.labels.push(new Date().toLocaleTimeString('id-ID', { hour12: false }))
    chartData.datasets[0].data.shift()
    chartData.datasets[0].data.push(parseFloat(txRate.value))
    chartData.datasets[1].data.shift()
    chartData.datasets[1].data.push(parseFloat(rxRate.value))
    
    if (chartInstance) chartInstance.update('none')
  } catch (e) { console.error('Traffic error', e) }
}

const fetchUsers = async () => {
  try {
    const data = await $fetch('/api/mikrotik/pppoe-dashboard')
    const activesMap = {}
    data.actives.forEach(a => activesMap[a.name] = a.uptime)
    
    let on = 0, off = 0
    users.value = data.secrets.map(u => {
      const isOnline = !!activesMap[u.name]
      if (isOnline) on++; else off++;
      return {
        ...u,
        isOnline,
        isIsolir: (u.profile || '').toLowerCase().includes('isolir'),
        timeVal: isOnline ? activesMap[u.name] : (u.lastLoggedOut || '-')
      }
    })
    totalUsers.value = users.value.length
    onlineUsers.value = on
    offlineUsers.value = off
  } catch (e) { console.error('Users error', e) }
}

onMounted(async () => {
  // Setup ChartJS
  if (chartCanvas.value) {
    chartInstance = new Chart(chartCanvas.value, {
      type: 'line',
      data: chartData,
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { min: 0 } } }
    })
  }

  await fetchInterfaces()
  refreshSemuaData()
  
  trafficInterval = setInterval(fetchTraffic, 1000)
  infoInterval = setInterval(fetchSysInfo, 10000)
  usersInterval = setInterval(fetchUsers, 30000)
})

onUnmounted(() => {
  clearInterval(trafficInterval)
  clearInterval(infoInterval)
  clearInterval(usersInterval)
  if (chartInstance) chartInstance.destroy()
})
</script>