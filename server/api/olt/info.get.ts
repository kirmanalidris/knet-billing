// server/api/olt/info.get.ts
import snmp from 'net-snmp';

export default defineEventHandler(async (event) => {
  const OLT_IP = "103.97.140.218";
  const COMMUNITY = "SNMPREAD";

  const session = snmp.createSession(OLT_IP, COMMUNITY, {
    version: snmp.Version2c,
    port: 161,
    timeout: 3000,
    retries: 1
  });

  // Gabungan OID Info Dasar & System Stats
  const oids = [
    "1.3.6.1.2.1.1.5.0",           // sysName
    "1.3.6.1.2.1.1.1.0",           // sysDescr
    "1.3.6.1.2.1.1.3.0",           // sysUpTime
    "1.3.6.1.2.1.25.3.3.1.2.768",  // CPU Usage (%)
    "1.3.6.1.2.1.25.2.3.1.5.1",    // Total RAM Allocation Units
    "1.3.6.1.2.1.25.2.3.1.6.1"     // Used RAM Allocation Units
  ];

  try {
    // Membungkus callback SNMP ke Promise
    const varbinds: any[] = await new Promise((resolve, reject) => {
      session.get(oids, (error, varbinds) => {
        if (error) reject(error);
        else resolve(varbinds);
      });
    });

    let sysName = "";
    let sysDescr = "";
    let uptimeTicks = 0;
    let cpuUsage = 0;
    let totalRamUnits = 0;
    let usedRamUnits = 0;

    for (let i = 0; i < varbinds.length; i++) {
      if (snmp.isVarbindError(varbinds[i])) continue;
      const oid = varbinds[i].oid;
      const val = varbinds[i].value;

      if (oid === "1.3.6.1.2.1.1.5.0") sysName = val.toString();
      else if (oid === "1.3.6.1.2.1.1.1.0") sysDescr = val.toString();
      else if (oid === "1.3.6.1.2.1.1.3.0") uptimeTicks = parseInt(val) || 0;
      else if (oid === "1.3.6.1.2.1.25.3.3.1.2.768") cpuUsage = parseInt(val) || 0;
      else if (oid === "1.3.6.1.2.1.25.2.3.1.5.1") totalRamUnits = parseInt(val) || 0;
      else if (oid === "1.3.6.1.2.1.25.2.3.1.6.1") usedRamUnits = parseInt(val) || 0;
    }

    // 1. Format Uptime
    const totalSeconds = Math.floor(uptimeTicks / 100);
    const days = Math.floor(totalSeconds / (3600 * 24));
    const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const uptimeFormatted = `${days}d ${hours}h ${minutes}m ${seconds}s`;

    // 2. Kalkulasi RAM
    let ramUsagePercent = 0;
    let totalRamMb = "0.00";
    let usedRamMb = "0.00";

    if (totalRamUnits > 0) {
      ramUsagePercent = parseFloat(((usedRamUnits / totalRamUnits) * 100).toFixed(2));
      totalRamMb = (totalRamUnits / 1024).toFixed(2);
      usedRamMb = (usedRamUnits / 1024).toFixed(2);
    }

    return {
      success: true,
      info: {
        sysName,
        sysDescr
      },
      stats: {
        cpu_usage_percent: cpuUsage,
        ram_usage_percent: ramUsagePercent,
        ram_details: {
          total_mb: parseFloat(totalRamMb),
          used_mb: parseFloat(usedRamMb)
        },
        uptime_ticks: uptimeTicks,
        uptime_formatted: uptimeFormatted
      }
    };

  } catch (error: any) {
    console.error("Gagal SNMP OLT Info:", error);
    throw createError({ statusCode: 500, statusMessage: error.message });
  } finally {
    try { session.close(); } catch (e) {}
  }
});