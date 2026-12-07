import { readBody, createError, setHeader, setResponseStatus } from 'h3'
import { notificationBus, type PushPayload } from '../../utils/notificationBus'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Access-Control-Allow-Origin', 'https://static.mixpos.my.id')
  setHeader(event, 'Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  setHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization')

  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }

  const body = await readBody(event)

  if (!body?.title || !body?.message) {
    throw createError({ statusCode: 400, statusMessage: 'Title dan message wajib diisi' })
  }

  const payload: PushPayload = {
    id: Date.now(),
    title: body.title,
    message: body.message,
    category: body.category || 'billing',
    link: body.link || '/user/invoice',
    linkLabel: body.linkLabel || 'Lihat Detail',
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }

  notificationBus.emit('new-notification', payload)

  return { success: true, sent: payload }
})