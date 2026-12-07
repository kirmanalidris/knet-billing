import { createEventStream, setHeader } from 'h3'
import { notificationBus, type PushPayload } from '../../utils/notificationBus'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Access-Control-Allow-Origin', 'https://static.mixpos.my.id')
  setHeader(event, 'Access-Control-Allow-Methods', 'GET, OPTIONS')
  setHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization')

  const eventStream = createEventStream(event)

  const onNotify = (payload: PushPayload) => {
    void eventStream.push(JSON.stringify(payload)).catch(() => {
      // Abaikan jika stream sudah tertutup
    })
  }

  notificationBus.on('new-notification', onNotify)

  eventStream.onClosed(async () => {
    notificationBus.off('new-notification', onNotify)
    await eventStream.close()
  })

  return eventStream.send()
})