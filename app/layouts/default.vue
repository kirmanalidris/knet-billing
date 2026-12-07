<template>
  <!-- md:pb-0 ditambahkan agar di desktop tidak ada ruang kosong di bawah -->
  <div class="min-h-screen bg-slate-900 text-slate-50 pb-24 md:pb-0 main-bg relative font-inter">
    
    <!-- Komponen Header -->
    <AppHeader />
    
    <!-- 
      PERUBAHAN KUNCI:
      1. Hapus max-w-[1400px] dan mx-auto agar merentang 100%
      2. Tambahkan md:pl-64 (padding-kiri 256px) untuk memberi ruang bagi sidebar AppNavigation di desktop 
    -->
    <main class="w-full md:pl-[276px] pt-20 md:pt-8 px-4 md:px-8 pb-24 md:pb-8 space-y-6 relative z-10 min-h-screen">
  <slot />
</main>

    <!-- Komponen Navigasi Bawah (Mobile) / Sidebar Kiri (Desktop) -->
    <AppNavigation />
  </div>
</template>

<style>
/* CSS global */
.main-bg {
  background-image: 
    radial-gradient(at 0% 0%, hsla(253,16%,7%,1) 0, transparent 50%), 
    radial-gradient(at 50% 0%, hsla(225,39%,30%,0.2) 0, transparent 50%), 
    radial-gradient(at 100% 0%, hsla(339,49%,30%,0.2) 0, transparent 50%);
  background-attachment: fixed;
}
.glass-card {
  @apply bg-slate-800/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl;
}
.glass-input {
  @apply bg-slate-900/50 border border-white/10 text-white w-full transition-all focus:outline-none focus:border-violet-500 focus:bg-slate-900/80 focus:ring-2 focus:ring-violet-500/20;
}
</style>