<template>
  <div>
    <!-- ========================================== -->
    <!-- 1. SIDEBAR NAVIGASI DESKTOP (md:flex) -->
    <!-- ========================================== -->
    <aside class="hidden md:flex flex-col w-[256px] fixed left-0 top-0 bottom-0 z-40 bg-slate-950/90 backdrop-blur-xl border-r border-slate-800/80 p-4 justify-between font-inter">
      <div class="space-y-6">
        <!-- Logo Branding -->
        <div class="flex items-center gap-3 px-2 py-3 border-b border-slate-800/60">
          <div class="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 ring-1 ring-white/20">
            <Icon icon="solar:server-square-bold-duotone" class="text-2xl" />
          </div>
          <div>
            <h1 class="font-extrabold text-sm text-white tracking-wide flex items-center gap-1.5">
              K-NET <span class="text-[9px] font-mono bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/30">PRO</span>
            </h1>
            <p class="text-[10px] text-slate-400 font-mono">Billing & Network Core</p>
          </div>
        </div>

        <!-- Daftar Menu Terkategori (Desktop) -->
        <nav class="space-y-6 overflow-y-auto max-h-[calc(100vh-180px)] pr-1 hide-scrollbar">
          
          <!-- Kelompok 1: Monitoring & Core -->
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 font-mono">Monitoring & Network</p>
            <NuxtLink to="/" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:widget-5-bold-duotone" class="text-lg" />
              <span>Dashboard Utama</span>
            </NuxtLink>
            <NuxtLink to="/customer" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:users-group-two-rounded-bold-duotone" class="text-lg" />
              <span>Data Pelanggan</span>
            </NuxtLink>
            <NuxtLink to="/pppoe/live" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:graph-up-bold-duotone" class="text-lg" />
              <span>PPPoE Live Traffic</span>
            </NuxtLink>
            <NuxtLink to="/pppoe" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:server-square-bold-duotone" class="text-lg" />
              <span>Data PPPoE Secret</span>
            </NuxtLink>
          </div>

          <!-- Kelompok 2: Infrastruktur -->
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 font-mono">Infrastruktur FTTH</p>
            <NuxtLink to="/app/onu" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:box-minimalistic-bold-duotone" class="text-lg" />
              <span>Data ONU / OLT</span>
            </NuxtLink>
            <NuxtLink to="/app/odp" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:map-point-wave-bold-duotone" class="text-lg" />
              <span>Peta ODP & Fiber</span>
            </NuxtLink>
          </div>

          <!-- Kelompok 3: Keuangan -->
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 font-mono">Keuangan & Tagihan</p>
            <NuxtLink to="/billing" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:bill-list-bold-duotone" class="text-lg" />
              <span>Billing & Invoice</span>
            </NuxtLink>
            <NuxtLink to="/app/expenses" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:wallet-money-bold-duotone" class="text-lg" />
              <span>Pengeluaran Opex</span>
            </NuxtLink>
          </div>

          <!-- Kelompok 4: Pengaturan -->
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-3 font-mono">Sistem & Lainnya</p>
            <NuxtLink to="/setting" class="nav-item" active-class="nav-item-active">
              <Icon icon="solar:settings-minimalistic-bold-duotone" class="text-lg" />
              <span>Pengaturan Aplikasi</span>
            </NuxtLink>
          </div>

        </nav>
      </div>

      <!-- Footer Sidebar Desktop -->
      <div class="pt-3 border-t border-slate-800/60 text-[11px] text-slate-400 font-mono flex items-center justify-between">
        <span class="flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Router Online
        </span>
        <span class="text-[10px] bg-slate-900 px-2 py-0.5 rounded border border-slate-800">v2.4</span>
      </div>
    </aside>


    <!-- ========================================== -->
    <!-- 2. BOTTOM NAVIGATION BAR MOBILE (md:hidden) -->
    <!-- ========================================== -->
    <nav class="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-2xl border-t border-slate-800/80 px-3 py-2 flex items-center justify-around shadow-2xl font-inter">
      
      <!-- Button 1: Dashboard -->
      <NuxtLink to="/" class="mobile-nav-btn" active-class="mobile-nav-btn-active">
        <Icon icon="solar:widget-5-bold-duotone" class="text-xl" />
        <span>Home</span>
      </NuxtLink>

      <!-- Button 2: PPPoE Secret -->
      <NuxtLink to="/pppoe" class="mobile-nav-btn" active-class="mobile-nav-btn-active">
        <Icon icon="solar:server-square-bold-duotone" class="text-xl" />
        <span>PPPoE</span>
      </NuxtLink>

      <!-- Button 3: Billing -->
      <NuxtLink to="/billing" class="mobile-nav-btn" active-class="mobile-nav-btn-active">
        <Icon icon="solar:bill-list-bold-duotone" class="text-xl" />
        <span>Billing</span>
      </NuxtLink>

      <!-- Button 4: MENU LENGKAP (Triggers Slide-Up Drawer) -->
      <button 
        @click="isDrawerOpen = true" 
        class="mobile-nav-btn text-slate-400 hover:text-white cursor-pointer"
        :class="{ 'mobile-nav-btn-active': isDrawerOpen }"
      >
        <div class="relative">
          <Icon icon="solar:hamburger-menu-bold-duotone" class="text-xl text-indigo-400" />
          <span class="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
        </div>
        <span class="font-bold text-indigo-300">Menu</span>
      </button>

    </nav>


    <!-- ========================================== -->
    <!-- 3. SLIDE-UP DRAWER MENU LENGKAP (MOBILE) -->
    <!-- ========================================== -->
    <Transition name="drawer">
      <div v-if="isDrawerOpen" class="fixed inset-0 z-50 md:hidden flex flex-col justify-end">
        
        <!-- Backdrop Overlay Gelap -->
        <div 
          @click="isDrawerOpen = false" 
          class="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity"
        ></div>

        <!-- Drawer Content Sheet -->
        <div class="relative bg-slate-950 border-t border-slate-800/80 rounded-t-3xl p-5 space-y-5 max-h-[85vh] overflow-y-auto shadow-2xl z-10 font-inter">
          
          <!-- Drawer Header -->
          <div class="flex justify-between items-center pb-3 border-b border-slate-800/80">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                <Icon icon="solar:widget-3-bold-duotone" class="text-lg" />
              </div>
              <div>
                <h3 class="font-black text-white text-sm tracking-wide">Semua Menu Navigasi</h3>
                <p class="text-[10px] text-slate-400 font-mono">Pilih fitur aplikasi K-NET</p>
              </div>
            </div>
            
            <button 
              @click="isDrawerOpen = false" 
              class="p-2 rounded-full bg-slate-900 border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
            >
              <Icon icon="solar:close-circle-bold-duotone" class="text-xl" />
            </button>
          </div>

          <!-- Drawer Body Grid Menu -->
          <div class="space-y-5 pt-1">
            
            <!-- Group: Monitoring -->
            <div class="space-y-2">
              <span class="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block px-1">Monitoring & Network</span>
              <div class="grid grid-cols-2 gap-2.5">
                <NuxtLink @click="isDrawerOpen = false" to="/" class="drawer-grid-card">
                  <Icon icon="solar:widget-5-bold-duotone" class="text-xl text-indigo-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">Dashboard</span>
                    <span class="text-[9px] text-slate-400">Ringkasan Sistem</span>
                  </div>
                </NuxtLink>
                
                <NuxtLink @click="isDrawerOpen = false" to="/customer" class="drawer-grid-card">
                  <Icon icon="solar:users-group-two-rounded-bold-duotone" class="text-xl text-sky-500" />
                  <div>
                    <span class="font-bold text-xs text-white block">Data Pelanggan</span>
                    <span class="text-[9px] text-slate-400">Manajemen Klien</span>
                  </div>
                </NuxtLink>

                <NuxtLink @click="isDrawerOpen = false" to="/pppoe/live" class="drawer-grid-card">
                  <Icon icon="solar:graph-up-bold-duotone" class="text-xl text-cyan-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">Live Traffic</span>
                    <span class="text-[9px] text-slate-400">Grafik Bandwidth</span>
                  </div>
                </NuxtLink>

                <NuxtLink @click="isDrawerOpen = false" to="/pppoe" class="drawer-grid-card">
                  <Icon icon="solar:server-square-bold-duotone" class="text-xl text-emerald-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">PPPoE Secret</span>
                    <span class="text-[9px] text-slate-400">Kredensial Login</span>
                  </div>
                </NuxtLink>
              </div>
            </div>

            <!-- Group: Infrastruktur -->
            <div class="space-y-2">
              <span class="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block px-1">Infrastruktur FTTH</span>
              <div class="grid grid-cols-2 gap-2.5">
                <NuxtLink @click="isDrawerOpen = false" to="/app/onu" class="drawer-grid-card">
                  <Icon icon="solar:box-minimalistic-bold-duotone" class="text-xl text-amber-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">Data ONU / OLT</span>
                    <span class="text-[9px] text-slate-400">Status Modem</span>
                  </div>
                </NuxtLink>

                <NuxtLink @click="isDrawerOpen = false" to="/app/odp" class="drawer-grid-card">
                  <Icon icon="solar:map-point-wave-bold-duotone" class="text-xl text-rose-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">Peta ODP</span>
                    <span class="text-[9px] text-slate-400">Pemetaan Kabel</span>
                  </div>
                </NuxtLink>
              </div>
            </div>

            <!-- Group: Billing -->
            <div class="space-y-2">
              <span class="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block px-1">Keuangan & POS</span>
              <div class="grid grid-cols-2 gap-2.5">
                <NuxtLink @click="isDrawerOpen = false" to="/billing" class="drawer-grid-card">
                  <Icon icon="solar:bill-list-bold-duotone" class="text-xl text-purple-400" />
                  <div>
                    <span class="font-bold text-xs text-white block">Billing System</span>
                    <span class="text-[9px] text-slate-400">Tagihan Bulanan</span>
                  </div>
                </NuxtLink>

                <NuxtLink @click="isDrawerOpen = false" to="/app/expenses" class="drawer-grid-card">
                  <Icon icon="solar:wallet-money-bold-duotone" class="text-xl text-emerald-300" />
                  <div>
                    <span class="font-bold text-xs text-white block">Pengeluaran</span>
                    <span class="text-[9px] text-slate-400">Capex & Opex</span>
                  </div>
                </NuxtLink>
              </div>
            </div>

            <!-- Group: Setting -->
            <div class="space-y-2">
              <span class="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider block px-1">Sistem</span>
              <div class="grid grid-cols-2 gap-2.5">
                <NuxtLink @click="isDrawerOpen = false" to="/setting" class="drawer-grid-card">
                  <Icon icon="solar:settings-minimalistic-bold-duotone" class="text-xl text-slate-300" />
                  <div>
                    <span class="font-bold text-xs text-white block">Pengaturan</span>
                    <span class="text-[9px] text-slate-400">Konfigurasi App</span>
                  </div>
                </NuxtLink>
              </div>
            </div>

          </div>

          <!-- Drawer Footer Button -->
          <div class="pt-2">
            <button 
              @click="isDrawerOpen = false" 
              class="w-full py-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white transition cursor-pointer"
            >
              Tutup Menu
            </button>
          </div>

        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
// Pastikan iconify selalu ter-import di sini jika memakai Nuxt murni tanpa module
import { Icon } from '@iconify/vue'

const isDrawerOpen = ref(false)
const route = useRoute()

// Otomatis menutup drawer jika halaman berpindah
watch(() => route.path, () => {
  isDrawerOpen.value = false
})
</script>

<style scoped>
/* Styling Item Navbar Desktop */
.nav-item {
  @apply flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-900/80 transition-all duration-200 border border-transparent;
}
.nav-item-active {
  @apply bg-indigo-600/15 text-indigo-400 border-indigo-500/30 shadow-md shadow-indigo-500/10 font-bold;
}

/* Styling Button Bottom Nav Mobile */
.mobile-nav-btn {
  @apply flex flex-col items-center gap-1 text-[10px] font-semibold text-slate-400 py-1 px-3 rounded-xl transition-all;
}
.mobile-nav-btn-active {
  @apply text-indigo-400 font-extrabold;
}

/* Styling Card Grid dalam Drawer */
.drawer-grid-card {
  @apply flex items-center gap-3 p-3 rounded-2xl bg-slate-900/80 border border-slate-800/80 hover:border-indigo-500/40 hover:bg-slate-800/60 transition-all active:scale-95;
}

/* Hide Scrollbar */
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Animasi Slide-Up Drawer Mobile */
.drawer-enter-active,
.drawer-leave-active {
  transition: all 0.3s ease-in-out;
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  transform: translateY(100%);
}
</style>