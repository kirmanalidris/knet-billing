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
        <div class="min-w-0">
          <h1 class="text-base font-bold text-slate-800 truncate">Live Trafic</h1>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <span
          :class="isStreaming ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'"
          class="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full"
        >
          <span
            :class="isStreaming ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'"
            class="w-2 h-2 rounded-full"
          ></span>
          <span>{{ isStreaming ? 'Live' : 'Dijeda' }}</span>
        </span>

        <button
          type="button"
          @click="toggleStream"
          :aria-label="isStreaming ? 'Jeda pantauan trafik' : 'Lanjutkan pantauan trafik'"
          class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center active:scale-95 transition"
        >
          <Icon
            :icon="isStreaming ? 'solar:pause-bold-duotone' : 'solar:play-bold-duotone'"
            class="text-base"
          />
        </button>
      </div>
    </div>

    <div class="p-5 space-y-5">
      <!-- Kartu Kecepatan Real-Time -->
      <div class="bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 rounded-2xl p-5 text-white shadow-md shadow-blue-600/20 relative overflow-hidden">
        <div class="absolute -right-8 -top-8 w-36 h-36 bg-cyan-300/20 rounded-full blur-2xl"></div>
        <div class="absolute -left-10 -bottom-10 w-32 h-32 bg-indigo-500/25 rounded-full blur-xl"></div>

        <div class="flex items-center justify-between gap-2 relative z-10">
          <div>
            <p class="text-xs text-blue-100 font-medium">Kecepatan Trafik Saat Ini</p>
            <p class="text-[11px] text-blue-200 mt-0.5">Home Fiber 30 Mbps • WF-88291</p>
          </div>
          <span class="text-[11px] font-semibold bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-full shrink-0">
            Interval {{ intervalSec }}s
          </span>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3 relative z-10">
          <!-- Download Live -->
          <div class="bg-white/12 backdrop-blur-xs rounded-xl p-3.5 border border-white/10">
            <div class="flex items-center gap-1.5 text-xs text-blue-100">
              <Icon icon="solar:download-minimalistic-bold-duotone" class="text-base text-cyan-200 shrink-0" />
              <span>Download</span>
            </div>
            <div class="mt-1.5 flex items-baseline gap-1">
              <span class="text-2xl font-extrabold tracking-tight">{{ currentDownload.toFixed(1) }}</span>
              <span class="text-xs font-semibold text-blue-100">Mbps</span>
            </div>
          </div>

          <!-- Upload Live -->
          <div class="bg-white/12 backdrop-blur-xs rounded-xl p-3.5 border border-white/10">
            <div class="flex items-center gap-1.5 text-xs text-blue-100">
              <Icon icon="solar:upload-minimalistic-bold-duotone" class="text-base text-amber-200 shrink-0" />
              <span>Upload</span>
            </div>
            <div class="mt-1.5 flex items-baseline gap-1">
              <span class="text-2xl font-extrabold tracking-tight">{{ currentUpload.toFixed(1) }}</span>
              <span class="text-xs font-semibold text-blue-100">Mbps</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Grafik Trafik Real-Time (SVG Responsif) -->
      <div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-bold text-slate-800">Grafik Trafik Real-Time</h2>
            <p class="text-[11px] text-slate-400">Riwayat {{ historyPoints.length }} sampel terakhir</p>
          </div>

          <!-- Kontrol Interval -->
          <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              v-for="sec in [1, 2, 5]"
              :key="sec"
              type="button"
              @click="changeInterval(sec)"
              :class="
                intervalSec === sec
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-700'
              "
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition"
            >
              {{ sec }}d
            </button>
          </div>
        </div>

        <!-- Legenda -->
        <div class="flex items-center gap-4 text-[11px] font-semibold">
          <div class="flex items-center gap-1.5 text-blue-600">
            <span class="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
            <span>Download</span>
          </div>
          <div class="flex items-center gap-1.5 text-sky-500">
            <span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
            <span>Upload</span>
          </div>
          <span class="ml-auto text-[10px] font-medium text-slate-400">
            Skala maks: {{ maxChartScale }} Mbps
          </span>
        </div>

        <!-- Area Grafik -->
        <div class="bg-slate-50/80 border border-slate-100 rounded-2xl p-3">
          <svg
            :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
            class="w-full h-44 overflow-visible"
            role="img"
            aria-label="Grafik trafik download dan upload real-time"
          >
            <defs>
              <linearGradient id="downloadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2563eb" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#2563eb" stop-opacity="0.0" />
              </linearGradient>
              <linearGradient id="uploadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.20" />
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0" />
              </linearGradient>
            </defs>

            <!-- Garis Grid Horizontal -->
            <line
              v-for="tick in [0, 0.25, 0.5, 0.75, 1]"
              :key="tick"
              x1="0"
              :y1="svgHeight * tick"
              :x2="svgWidth"
              :y2="svgHeight * tick"
              stroke="#e2e8f0"
              stroke-width="1"
              stroke-dasharray="4 4"
            />

            <!-- Area & Garis Upload -->
            <path
              v-if="uploadAreaPath"
              :d="uploadAreaPath"
              fill="url(#uploadAreaGrad)"
            />
            <polyline
              v-if="uploadLinePoints"
              :points="uploadLinePoints"
              fill="none"
              stroke="#0ea5e9"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Area & Garis Download -->
            <path
              v-if="downloadAreaPath"
              :d="downloadAreaPath"
              fill="url(#downloadAreaGrad)"
            />
            <polyline
              v-if="downloadLinePoints"
              :points="downloadLinePoints"
              fill="none"
              stroke="#2563eb"
              stroke-width="2.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <!-- Titik Terakhir Download -->
            <circle
              v-if="lastDownloadPoint"
              :cx="lastDownloadPoint.x"
              :cy="lastDownloadPoint.y"
              r="4.5"
              fill="#2563eb"
              stroke="#ffffff"
              stroke-width="2"
            />
          </svg>
        </div>

        <!-- Ringkasan Puncak & Rata-Rata -->
        <div class="grid grid-cols-3 gap-2.5 text-center">
          <div class="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
            <p class="text-[10px] text-slate-400">Puncak DL</p>
            <p class="text-xs font-extrabold text-slate-800 mt-0.5">{{ peakDownload.toFixed(1) }} Mbps</p>
          </div>
          <div class="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
            <p class="text-[10px] text-slate-400">Rata-Rata DL</p>
            <p class="text-xs font-extrabold text-slate-800 mt-0.5">{{ avgDownload.toFixed(1) }} Mbps</p>
          </div>
          <div class="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
            <p class="text-[10px] text-slate-400">Puncak UL</p>
            <p class="text-xs font-extrabold text-slate-800 mt-0.5">{{ peakUpload.toFixed(1) }} Mbps</p>
          </div>
        </div>
      </div>

      <!-- Ringkasan Kuota Bulan Ini -->
      <div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
            <Icon icon="solar:chart-2-bold-duotone" class="text-xl" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-slate-800 truncate">Total Data Bulan Ini</p>
            <p class="text-[11px] text-slate-500 mt-0.5 truncate">
              Download 432 GB • Upload 68 GB
            </p>
          </div>
        </div>
        <span class="text-sm font-extrabold text-blue-600 shrink-0">500 GB</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'user' })

const svgWidth = 360
const svgHeight = 150
const maxSamples = 24

const isStreaming = ref(true)
const intervalSec = ref(1)

const currentDownload = ref(18.4)
const currentUpload = ref(6.2)

const createInitialSeries = () => {
  const list = []
  for (let i = 0; i < maxSamples; i++) {
    const dl = Number((12 + Math.sin(i * 0.45) * 6 + Math.random() * 8).toFixed(1))
    const ul = Number((4 + Math.cos(i * 0.4) * 2.5 + Math.random() * 3).toFixed(1))
    list.push({
      download: Math.max(0.5, dl),
      upload: Math.max(0.3, ul)
    })
  }
  return list
}

const historyPoints = ref(createInitialSeries())
let timerId = null

const maxChartScale = computed(() => {
  const highest = historyPoints.value.reduce(
    (max, item) => Math.max(max, item.download, item.upload),
    30
  )
  return Math.max(30, Math.ceil(highest / 10) * 10)
})

const mapToPoints = (key) => {
  const len = historyPoints.value.length
  if (len === 0) return []
  const stepX = len > 1 ? svgWidth / (len - 1) : 0

  return historyPoints.value.map((pt, idx) => {
    const x = Number((idx * stepX).toFixed(2))
    const ratio = Math.min(1, Math.max(0, pt[key] / maxChartScale.value))
    const y = Number((svgHeight - ratio * (svgHeight - 12) - 6).toFixed(2))
    return { x, y }
  })
}

const downloadCoords = computed(() => mapToPoints('download'))
const uploadCoords = computed(() => mapToPoints('upload'))

const downloadLinePoints = computed(() =>
  downloadCoords.value.map((p) => `${p.x},${p.y}`).join(' ')
)

const uploadLinePoints = computed(() =>
  uploadCoords.value.map((p) => `${p.x},${p.y}`).join(' ')
)

const buildAreaPath = (coords) => {
  if (coords.length === 0) return ''
  const line = coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  const lastX = coords[coords.length - 1].x
  const firstX = coords[0].x
  return `${line} L ${lastX} ${svgHeight} L ${firstX} ${svgHeight} Z`
}

const downloadAreaPath = computed(() => buildAreaPath(downloadCoords.value))
const uploadAreaPath = computed(() => buildAreaPath(uploadCoords.value))

const lastDownloadPoint = computed(() => {
  const coords = downloadCoords.value
  return coords.length > 0 ? coords[coords.length - 1] : null
})

const peakDownload = computed(() =>
  historyPoints.value.reduce((max, item) => Math.max(max, item.download), 0)
)

const peakUpload = computed(() =>
  historyPoints.value.reduce((max, item) => Math.max(max, item.upload), 0)
)

const avgDownload = computed(() => {
  if (historyPoints.value.length === 0) return 0
  const sum = historyPoints.value.reduce((acc, item) => acc + item.download, 0)
  return sum / historyPoints.value.length
})

const sampleTraffic = () => {
  // Simulasi fluktuasi trafik (ganti bagian ini dengan fetch/WebSocket/API router bila sudah siap)
  const nextDl = Math.min(
    10,
    Math.max(
      1.2,
      Number((currentDownload.value + (Math.random() - 0.46) * 8.5).toFixed(1))
    )
  )
  const nextUl = Math.min(
    10,
    Math.max(
      0.5,
      Number((currentUpload.value + (Math.random() - 0.48) * 4.2).toFixed(1))
    )
  )

  currentDownload.value = nextDl
  currentUpload.value = nextUl

  const updated = [...historyPoints.value, { download: nextDl, upload: nextUl }]
  if (updated.length > maxSamples) {
    updated.shift()
  }
  historyPoints.value = updated
}

const startStream = () => {
  stopStream()
  if (!isStreaming.value) return
  timerId = setInterval(sampleTraffic, intervalSec.value * 1000)
}

const stopStream = () => {
  if (timerId) {
    clearInterval(timerId)
    timerId = null
  }
}

const toggleStream = () => {
  isStreaming.value = !isStreaming.value
  if (isStreaming.value) {
    startStream()
  } else {
    stopStream()
  }
}

const changeInterval = (sec) => {
  intervalSec.value = sec
  if (isStreaming.value) {
    startStream()
  }
}

onMounted(() => {
  startStream()
})

onBeforeUnmount(() => {
  stopStream()
})
</script>