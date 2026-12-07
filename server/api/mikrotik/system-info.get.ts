// server/api/mikrotik/system-info.get.ts
// (Nantinya Akang bisa ganti isinya dengan fungsi fetch ke router MikroTik asli menggunakan library RouterOS)
export default defineEventHandler(async (event) => {
  // TODO: Hubungkan dengan router MikroTik asli via API
  // Untuk saat ini, kita berikan data dummy agar UI bisa dites
  return {
    model: "RB750Gr3",
    routeros_version: "v7.12.1",
    cpu_load: Math.floor(Math.random() * 30) + 5, // Random 5-35%
    ram_free: 180,
    ram_total: 256,
    uptime: "2d 14h 30m",
    voltage: "12.1V",
    temperature: "45°C"
  }
})