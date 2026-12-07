<template>
  <div class="min-h-screen bg-slate-50 max-w-md mx-auto relative pb-24">
    <!-- Banner Push Notification Mengambang di Atas Layar -->
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="-translate-y-full opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="-translate-y-full opacity-0"
    >
      <div
        v-if="latestBanner"
        @click="openBannerLink"
        class="fixed top-3 left-1/2 -translate-x-1/2 w-[92%] max-w-sm z-50 bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-xl border border-white/10 flex items-start gap-3 cursor-pointer"
      >
        <div class="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
          <Icon icon="solar:bell-bing-bold-duotone" class="text-xl" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <p class="text-xs font-bold truncate">{{ latestBanner.title }}</p>
            <span class="text-[10px] text-slate-400 shrink-0">{{ latestBanner.time || 'Baru saja' }}</span>
          </div>
          <p class="text-[11px] text-slate-300 mt-0.5 line-clamp-2 leading-snug">
            {{ latestBanner.message }}
          </p>
        </div>
      </div>
    </Transition>

    <!-- Prompt Aktifkan Notifikasi Jika Masih 'default' -->
    <div
      v-if="showPermissionPrompt"
      class="mx-3 mt-3 px-3.5 py-2.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-2 text-xs text-blue-950"
    >
      <span class="leading-snug">Aktifkan notifikasi perangkat untuk info tagihan &amp; gangguan.</span>
      <button
        type="button"
        @click="handleEnablePermission"
        class="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-semibold shrink-0 cursor-pointer"
      >
        Aktifkan
      </button>
    </div>

    <!-- Konten Halaman -->
    <slot />

    <!-- Navigasi Bawah -->
    <nav class="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 py-1.5">
      <div class="grid grid-cols-4 items-center text-center">
        <NuxtLink
          to="/user"
          class="flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors"
          :class="isActive('/user') ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <Icon
            :icon="isActive('/user') ? 'solar:home-smile-bold' : 'solar:home-smile-linear'"
            class="text-xl mb-0.5"
          />
          <span class="text-[11px]">Beranda</span>
        </NuxtLink>

        <NuxtLink
          to="/user/invoice"
          class="flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors"
          :class="isActive('/user/invoice') ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <Icon
            :icon="isActive('/user/invoice') ? 'solar:bill-list-bold' : 'solar:bill-list-linear'"
            class="text-xl mb-0.5"
          />
          <span class="text-[11px]">Tagihan</span>
        </NuxtLink>

        <NuxtLink
          to="/user/live-trafic"
          class="flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors"
          :class="isActive('/user/live-trafic') ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <Icon
            :icon="isActive('/user/live-trafic') ? 'solar:graph-up-bold' : 'solar:graph-up-linear'"
            class="text-xl mb-0.5"
          />
          <span class="text-[11px]">Trafik</span>
        </NuxtLink>

        <NuxtLink
          to="/user/notification"
          class="relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors"
          :class="isActive('/user/notification') ? 'text-blue-600 font-semibold' : 'text-slate-500 hover:text-slate-800'"
        >
          <div class="relative">
            <Icon
              :icon="isActive('/user/notification') ? 'solar:bell-bing-bold' : 'solar:bell-bing-linear'"
              class="text-xl mb-0.5"
            />
            <span
              v-if="unreadCount > 0"
              class="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center leading-none"
            >
              {{ unreadCount > 99 ? '99+' : unreadCount }}
            </span>
          </div>
          <span class="text-[11px]">Notif</span>
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue'

const route = useRoute()
const { notifications, latestBanner, requestBrowserPermission, connectStream } = useRealtimeNotifications()
const showPermissionPrompt = ref(false)

const unreadCount = computed(() =>
  (notifications.value || []).filter((item) => item?.unread).length
)

const isActive = (targetPath) => {
  if (targetPath === '/user') {
    return route.path === '/user' || route.path === '/user/'
  }
  return route.path.startsWith(targetPath)
}

const openBannerLink = () => {
  const link = latestBanner.value?.link
  latestBanner.value = null
  if (link) navigateTo(link)
}

const syncPermissionState = () => {
  if (!import.meta.client || !('Notification' in window)) return
  showPermissionPrompt.value = Notification.permission === 'default'
}

const handleEnablePermission = async () => {
  await requestBrowserPermission()
  syncPermissionState()
}

onMounted(() => {
  syncPermissionState()
  connectStream()
})
</script>