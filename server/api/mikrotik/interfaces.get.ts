// server/api/mikrotik/interfaces.get.ts
export default defineEventHandler(async (event) => {
  return [
    { name: "ether1", type: "ethernet" },
    { name: "ether2-LAN", type: "ethernet" },
    { name: "wlan1", type: "wireless" },
    { name: "A ISP utama", type: "vlan" }
  ]
})