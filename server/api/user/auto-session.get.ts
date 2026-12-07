// server/api/user/auto-session.get.ts
import { getHeader, getQuery, getRequestIP, setResponseStatus } from 'h3'

function normalizeIp(raw?: string | null): string {
  if (!raw) return ''
  return raw.split(',')[0]?.trim().replace(/^::ffff:/, '') || ''
}

function resolveRemotePppoeIp(event: Parameters<typeof getRequestIP>[0]): string {
  const query = getQuery(event)

  // Prioritas 1: remote IP dari header khusus atau query jika diteruskan dari proxy/portal
  const customHeaderIp = normalizeIp(
    getHeader(event, 'x-pppoe-remote-ip') || getHeader(event, 'x-remote-ip')
  )
  if (customHeaderIp) return customHeaderIp

  const queryIp = normalizeIp(typeof query.remote_ip === 'string' ? query.remote_ip : '')
  if (queryIp) return queryIp

  // Prioritas 2: IP dari x-forwarded-for / x-real-ip / socket
  const forwardedIp = normalizeIp(
    getHeader(event, 'x-forwarded-for') || getHeader(event, 'x-real-ip')
  )
  if (forwardedIp) return forwardedIp

  return normalizeIp(getRequestIP(event, { xForwardedFor: true }))
}

export default defineEventHandler(async (event) => {
  const remoteIp = resolveRemotePppoeIp(event)

  // TODO: Ganti dengan data sesi PPPoE aktif (remote-address) dari MySQL / Prisma / cache
  const activePppoeSessions: Record<string, {
    id: string
    pppoeUser: string
    remoteIp: string
    name: string
    packageName: string
    totalBill: number
    usageGb: { download: number; upload: number }
  }> = {
    '10.200.208.15': {
      id: 'WF-88291',
      pppoeUser: 'budi_knet',
      remoteIp: '10.200.208.15',
      name: 'Budi Santoso',
      packageName: 'Home Fiber 30 Mbps',
      totalBill: 500000,
      usageGb: { download: 432, upload: 68 }
    }
  }

  const matched = remoteIp ? activePppoeSessions[remoteIp] : null

  if (!matched) {
    setResponseStatus(event, 404)
    return {
      matched: false,
      ip: remoteIp,
      message: `Remote IP ${remoteIp || '-'} tidak cocok dengan sesi PPPoE aktif`
    }
  }

  return {
    matched: true,
    ip: remoteIp,
    customer: matched
  }
})