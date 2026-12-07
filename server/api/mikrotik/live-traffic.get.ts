// server/api/mikrotik/live-traffic.get.ts
export default defineEventHandler(async (event) => {
  // Simulasi data traffic byte yang terus bertambah
  const time = Date.now();
  const txByte = Math.floor(time / 100) + Math.floor(Math.random() * 50000);
  const rxByte = Math.floor(time / 80) + Math.floor(Math.random() * 80000);
  
  return {
    interfaces: [
      { name: "ether1", "tx-byte": txByte, "rx-byte": rxByte },
      { name: "A ISP utama", "tx-byte": txByte * 1.5, "rx-byte": rxByte * 1.2 }
    ]
  }
})