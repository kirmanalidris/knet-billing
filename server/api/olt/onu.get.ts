// server/api/olt/onu.get.ts
import snmp from 'net-snmp';

export default defineEventHandler(async (event) => {
  const OLT_IP = "103.97.140.218";
  const COMMUNITY = "SNMPREAD";

  const session = snmp.createSession(OLT_IP, COMMUNITY, {
    version: snmp.Version2c,
    port: 161,
    timeout: 5000,
    retries: 1
  });

  const walkSubtree = (rootOid: string): Promise<any[]> => {
    return new Promise((resolve) => {
      const results: any[] = [];
      session.subtree(rootOid, 20, 
        (varbinds) => {
          for (const vb of varbinds) {
            if (!vb || vb.type === 128 || vb.type === 129 || vb.type === 130) continue;
            results.push(vb);
          }
        },
        (error) => resolve(results)
      );
    });
  };

  try {
    const NAME_OID     = "1.3.6.1.4.1.25355.3.2.6.3.2.1.37.1";
    const STATUS_OID   = "1.3.6.1.4.1.25355.3.2.6.3.2.1.39.1";
    const DISTANCE_OID = "1.3.6.1.4.1.25355.3.2.6.3.2.1.25.1";
    
    const RX_POWER_OID    = "1.3.6.1.4.1.25355.3.2.6.14.2.1.8";
    const TEMPERATURE_OID = "1.3.6.1.4.1.25355.3.2.6.14.2.1.7";

    // Ganti angka kolom .27.1 ini sesuai hasil snmpwalk ONU PwrDown jika berbeda
    const LAST_RX_OID     = "1.3.6.1.4.1.25355.3.2.6.3.2.1.27.1";

    const [names, powers, lastPowers, temperatures, distances, statuses] = await Promise.all([
      walkSubtree(NAME_OID),
      walkSubtree(RX_POWER_OID),
      walkSubtree(LAST_RX_OID),
      walkSubtree(TEMPERATURE_OID),
      walkSubtree(DISTANCE_OID),
      walkSubtree(STATUS_OID)
    ]);

    const onuMap: Record<string, any> = {};

    const getKey = (oid: string) => {
      const parts = oid.split(".");
      const onuId = parseInt(parts[parts.length - 1], 10);
      const ponId = parseInt(parts[parts.length - 2], 10);
      if (Number.isInteger(onuId) && Number.isInteger(ponId)) {
        return { key: `${ponId}_${onuId}`, pon: ponId, id: onuId };
      }
      return null;
    };

    const parseVal = (val: any) => Buffer.isBuffer(val) ? val.toString("utf8").replace(/\0/g, "").trim() : String(val ?? "").trim();

    names.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info) return;
      if (!onuMap[info.key]) onuMap[info.key] = { index: info.key, pon: info.pon, id: info.id };
      onuMap[info.key].name = parseVal(vb.value);
    });

    // 1. Ambil RX Real-time dari tabel Optical Info
    powers.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info || !onuMap[info.key]) return;
      const rxPowerRaw = parseVal(vb.value);
      const rxPower = parseFloat(rxPowerRaw);
      onuMap[info.key].rx_power_raw = rxPowerRaw;
      onuMap[info.key].rx_power_dbm = Number.isFinite(rxPower) && rxPower > -40 ? rxPower.toFixed(2) : null;
    });

    // 2. Fallback: Jika RX real-time kosong/null, cek dari LAST_RX_OID
    lastPowers.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info || !onuMap[info.key]) return;
      if (onuMap[info.key].rx_power_dbm !== null && onuMap[info.key].rx_power_dbm !== undefined) return;

      const rawVal = parseVal(vb.value);
      let rxPower = parseFloat(rawVal);
      // Jika OLT menyimpan dalam kelipatan 100 (misal -2145 untuk -21.45 dBm)
      if (Number.isFinite(rxPower) && rxPower < -100) {
        rxPower = rxPower / 100;
      }

      if (Number.isFinite(rxPower) && rxPower > -40 && rxPower < 0) {
        onuMap[info.key].rx_power_raw = rawVal;
        onuMap[info.key].rx_power_dbm = rxPower.toFixed(2);
      }
    });

    temperatures.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info || !onuMap[info.key]) return;
      const temp = Number(vb.value);
      onuMap[info.key].temperature = Number.isFinite(temp) ? temp : null;
    });

    distances.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info || !onuMap[info.key]) return;
      const rawDist = Number(vb.value);
      
      onuMap[info.key].distance_raw = Number.isFinite(rawDist) ? rawDist : null;
      onuMap[info.key].distance = Number.isFinite(rawDist) && rawDist > 0
        ? Math.max(0, Math.round((rawDist * 1.639) - 157))
        : 0;
    });

    statuses.forEach(vb => {
      const info = getKey(vb.oid);
      if (!info || !onuMap[info.key]) return;
      
      const statusRaw = parseVal(vb.value);
      const statusCode = Number(statusRaw);
      
      onuMap[info.key].status_raw = statusRaw;
      onuMap[info.key].status_code = Number.isFinite(statusCode) ? statusCode : null;
      onuMap[info.key].is_online = statusCode === 1;
    });

    const formattedOnus = Object.values(onuMap)
      .filter(onu => onu.name && onu.name.trim().length > 0)
      .map(onu => {
        const hasValidRx = onu.rx_power_dbm !== null && onu.rx_power_dbm !== undefined;
        let status = "Down";
        let statusReason = "LOS (Kabel Putus / Tidak Ada RX)";

        if (onu.status_code === 1) {
          status = "Up";
          statusReason = "Online";
        } else if (hasValidRx) {
          status = "PwrDown";
          statusReason = "Mati Listrik (RX Terakhir Tersimpan)";
        }

        return {
          ...onu,
          rx_power_dbm: onu.rx_power_dbm ?? null,
          status,
          status_reason: statusReason
        };
      })
      .sort((a, b) => {
        if (a.pon !== b.pon) return a.pon - b.pon;
        return a.id - b.id;
      });

    return {
      success: true,
      total_onu: formattedOnus.length,
      online_onu: formattedOnus.filter(o => o.status === "Up").length,
      pwr_down_onu: formattedOnus.filter(o => o.status === "PwrDown").length,
      down_onu: formattedOnus.filter(o => o.status === "Down").length,
      onus: formattedOnus
    };

  } catch (err: any) {
    throw createError({ statusCode: 500, statusMessage: err.message });
  } finally {
    try { session.close(); } catch (e) {}
  }
});