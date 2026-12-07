<script setup>
// Ambil global state activeTab yang tadi diset di AppBottomNav
const activeTab = useState('activeTab', () => 'dashboard')
</script>

<template>
  <div>
    <!-- v-show merender semua komponen tapi hanya menampilkan yang sesuai state activeTab -->
    <TabDashboard v-if="activeTab === 'dashboard'" />
    <TabCustomers v-if="activeTab === 'customers'" />
    <TabBilling v-if="activeTab === 'billing'" />
    <TabSettings v-if="activeTab === 'settings'" />
  </div>
</template>