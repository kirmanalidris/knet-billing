// app/composables/useRealtimeNotifications.ts
let activeEventSource: EventSource | null = null

export const useRealtimeNotifications = () => {
  const notifications = useState<any[]>('knet_notifications', () => [])
  const latestBanner = useState<any | null>('knet_latest_banner', () => null)
  let bannerTimer: ReturnType<typeof setTimeout> | null = null

  // Minta izin notifikasi Chrome / Android
  const requestBrowserPermission = async () => {
    if (!import.meta.client || !('Notification' in window)) return
    if (Notification.permission === 'default') {
      await Notification.requestPermission()
    }
  }

  // Trigger pop-up native OS/Chrome
  const showNativePush = (item: any) => {
    if (!import.meta.client || !('Notification' in window)) return
    if (Notification.permission === 'granted' && item?.title) {
      const notif = new Notification(item.title, {
        body: item.message || '',
        icon: '/favicon.ico',
        tag: `knet-${item.id || Date.now()}`
      })

      notif.onclick = () => {
        window.focus()
        if (item.link) navigateTo(item.link)
      }
    }
  }

  const connectStream = () => {
    if (!import.meta.client) return
    if (activeEventSource && activeEventSource.readyState !== EventSource.CLOSED) {
      return
    }

    const es = new EventSource('/api/notifications/stream')
    activeEventSource = es

    es.onopen = () => {
      console.log('[K-NET SSE] Stream terhubung')
    }

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (!data || data.type === 'connected' || !data.title) return

        const formatted = {
          ...data,
          id: data.id || Date.now(),
          unread: true,
          categoryLabel: data.category === 'network' ? 'Info Jaringan' : 'Info Tagihan',
          icon: data.category === 'network' ? 'solar:wi-fi-router-bold-duotone' : 'solar:bill-list-bold-duotone',
          iconStyle: data.category === 'network' ? 'bg-sky-50 text-sky-600' : 'bg-blue-50 text-blue-600'
        }

        // Hindari duplikasi jika id sama persis sudah masuk
        const exists = notifications.value.some((n) => n.id === formatted.id)
        if (!exists) {
          notifications.value = [formatted, ...notifications.value]
        }

        // Tampilkan banner mengambang di dalam UI
        latestBanner.value = formatted
        if (bannerTimer) clearTimeout(bannerTimer)
        bannerTimer = setTimeout(() => {
          if (latestBanner.value?.id === formatted.id) {
            latestBanner.value = null
          }
        }, 5000)

        // Tampilkan pop-up notifikasi sistem Chrome
        showNativePush(formatted)
      } catch (e) {
        console.error('[K-NET SSE] Gagal memproses stream notifikasi', e)
      }
    }

    es.onerror = (err) => {
      console.warn('[K-NET SSE] Koneksi terputus / mencoba menyambung ulang...', err)
    }
  }

  return {
    notifications,
    latestBanner,
    requestBrowserPermission,
    connectStream
  }
}