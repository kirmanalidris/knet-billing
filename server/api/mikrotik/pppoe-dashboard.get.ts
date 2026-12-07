// server/api/mikrotik/pppoe-dashboard.get.ts
import { RouterOSClient } from 'routeros-client';

export default defineEventHandler(async (event) => {
  const mTikConfig = {
    host: '103.97.140.218',
    user: 'ispjdp',
    password: 'ispjdp',
    port: 8728,
    timeout: 10000
  };

  const client = new RouterOSClient(mTikConfig);

  try {
    const api = await client.connect();

    const [secrets, actives] = await Promise.all([
      api.menu('/ppp/secret').getAll(),
      api.menu('/ppp/active').getAll()
    ]);

    // 1. Buat pemetaan (map) pelanggan online untuk pencarian instan
    const activesMap: Record<string, any> = {};
    actives.forEach((a: any) => {
      activesMap[a.name] = a;
    });

    // 2. Format data rahasia (secrets) dan gabungkan dengan data active
    const mergedSecrets = secrets.map((user: any) => {
      let harga = "Rp 0";
      let kecepatan = user.profile;

      // Logika harga
      if (user.profile === '10Mbps' || user.profile === '10Mbps burst') {
        kecepatan = '10 Mbps';
        harga = 'Rp 150.000';
      } else if (user.profile === '5Mbps burst' || user.profile === '5Mbps') {
        kecepatan = '5 Mbps';
        harga = 'Rp 120.000';
      } else if (user.profile === '3Mbps') {
        kecepatan = '3 Mbps';
        harga = 'Rp 100.000';
      } else if (user.profile === '2Mbps') {
        kecepatan = '2 Mbps';
        harga = 'Rp 60.000';
      }

      // 3. Deteksi status Online & Tarik Remote IP yang akurat
      const activeData = activesMap[user.name];
      const isOnline = !!activeData;
      
      // Jika online pakai IP aktif, jika offline pakai IP bawaan secret (jika ada)
      const remoteIp = isOnline ? activeData.address : (user['remote-address'] || null);
      const timeVal = isOnline ? activeData.uptime : (user['last-logged-out'] || null);

      return {
        ...user,
        kecepatan_clean: kecepatan,
        harga_bulanan: harga,
        
        // Data yang sudah matang untuk frontend
        isOnline: isOnline,
        isIsolir: (user.profile || '').toLowerCase().includes('isolir'),
        timeVal: timeVal || '-',
        localAddress: user['local-address'] || null,
        remoteAddress: remoteIp
      };
    });

    return {
      secrets: mergedSecrets,
      actives: actives // Tetap dikirim jika sewaktu-waktu frontend butuh raw data
    };

  } catch (error: any) {
    console.error("Gagal mengambil data dari MikroTik:", error.message);
    throw createError({
      statusCode: 500,
      statusMessage: `MikroTik API Error: ${error.message}`
    });
  } finally {
    try {
      await client.close();
    } catch (e) {
      // Abaikan error saat menutup
    }
  }
});