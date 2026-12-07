import { EventEmitter } from 'node:events'

export interface PushPayload {
  id: number
  title: string
  message: string
  category: 'billing' | 'network'
  link?: string
  linkLabel?: string
  time: string
}

// Gunakan globalThis agar emitter bertahan saat hot-reload di mode dev
const globalBus = globalThis as unknown as { __knetNotifBus?: EventEmitter }
export const notificationBus = globalBus.__knetNotifBus || new EventEmitter()
notificationBus.setMaxListeners(100)
globalBus.__knetNotifBus = notificationBus