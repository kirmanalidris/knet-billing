<template>
  <div class="pb-10">
    <!-- Top App Bar -->
    <div class="bg-white/90 backdrop-blur-md p-5 sticky top-0 z-30 border-b border-slate-100 flex items-center justify-between">
      <div class="flex items-center gap-2.5 min-w-0">
        <NuxtLink
          to="/user"
          aria-label="Kembali ke Beranda"
          class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 hover:bg-blue-100 active:scale-95 transition"
        >
          <Icon icon="solar:alt-arrow-left-bold-duotone" class="text-lg" />
        </NuxtLink>
        <h1 class="text-base font-bold text-slate-800 truncate">Tagihan WiFi</h1>
      </div>

      <button
        type="button"
        @click="copyText('WF-88291', 'ID Pelanggan disalin')"
        class="inline-flex items-center gap-1.5 text-xs text-blue-600 font-semibold bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-full shrink-0 transition"
      >
        <span>WF-88291</span>
        <Icon icon="solar:copy-bold-duotone" class="text-sm" />
      </button>
    </div>

    <div class="p-5 space-y-5">
      <!-- Kartu Total Tagihan (Jika masih ada tagihan) -->
      <div
        v-if="unpaidInvoices.length > 0"
        class="bg-gradient-to-br from-blue-700 via-blue-600 to-sky-500 rounded-2xl p-5 text-white shadow-md shadow-blue-600/20 relative overflow-hidden"
      >
        <div class="absolute -right-8 -top-8 w-36 h-36 bg-cyan-300/20 rounded-full blur-2xl"></div>
        <div class="absolute -left-10 -bottom-10 w-32 h-32 bg-blue-900/20 rounded-full blur-xl"></div>

        <div class="flex items-center justify-between gap-2 relative z-10">
          <span class="text-xs text-blue-100 font-medium">Total Dipilih</span>

          <span
            v-if="invoiceStatus === 'arrears'"
            class="inline-flex items-center gap-1 text-[11px] font-semibold bg-rose-500 text-white px-2.5 py-1 rounded-full shrink-0 shadow-2xs"
          >
            <Icon icon="solar:danger-circle-bold-duotone" class="text-sm text-rose-100" />
            <span>Ada Tunggakan</span>
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 text-[11px] font-semibold bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-full shrink-0"
          >
            <Icon icon="solar:clock-circle-bold-duotone" class="text-sm text-amber-300" />
            <span>Belum Lunas</span>
          </span>
        </div>

        <div class="mt-3 relative z-10">
          <p class="text-3xl font-extrabold tracking-tight leading-tight">
            {{ formatRupiah(selectedTotalAmount) }}
          </p>
          <p class="text-xs text-blue-100 mt-1.5 leading-relaxed">
            Home Fiber 30 Mbps • {{ selectedInvoiceIds.length }} dari {{ unpaidInvoices.length }} tagihan dipilih
          </p>
        </div>

        <!-- Rincian tagihan belum lunas (bisa dicentang) -->
        <div class="mt-4 bg-white/10 backdrop-blur-xs rounded-xl divide-y divide-white/10 relative z-10">
          <label
            v-for="inv in unpaidInvoices"
            :key="inv.id"
            class="px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/5 transition"
          >
            <div class="flex items-center gap-3 min-w-0">
              <input
                type="checkbox"
                :value="inv.id"
                v-model="selectedInvoiceIds"
                class="w-4 h-4 rounded border-white/40 text-blue-600 focus:ring-0 focus:ring-offset-0 accent-white cursor-pointer shrink-0"
              />
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <p class="text-xs font-semibold truncate">{{ inv.month }}</p>
                  <span
                    v-if="inv.overdue"
                    class="text-[9px] font-bold uppercase tracking-wider bg-rose-500/80 text-white px-1.5 py-0.5 rounded"
                  >
                    Telat
                  </span>
                </div>
                <p
                  :class="inv.overdue ? 'text-amber-200' : 'text-blue-100'"
                  class="text-[11px] mt-0.5 leading-snug"
                >
                  {{ inv.overdue ? 'Lewat jatuh tempo' : 'Jatuh tempo' }} {{ inv.dueDate }}
                </p>
              </div>
            </div>
            <p class="text-xs font-bold shrink-0">{{ formatRupiah(inv.amount) }}</p>
          </label>
        </div>

        <button
          type="button"
          :disabled="selectedInvoiceIds.length === 0"
          @click="openPaymentModal"
          class="mt-5 w-full bg-white text-blue-600 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed font-bold py-3 rounded-2xl text-sm shadow-xs active:scale-[0.99] transition flex items-center justify-center gap-2 relative z-10"
        >
          <Icon icon="solar:wallet-money-bold-duotone" class="text-lg text-blue-600" />
          <span>
            {{
              selectedInvoiceIds.length === 0
                ? 'Pilih Tagihan Dahulu'
                : invoiceStatus === 'arrears'
                  ? `Bayar Tagihan (${selectedInvoiceIds.length})`
                  : 'Bayar Tagihan'
            }}
          </span>
        </button>
      </div>

      <!-- Kartu Status Lunas (Muncul jika semua tagihan sudah terbayar) -->
      <div
        v-else
        class="bg-gradient-to-br from-emerald-600 via-emerald-500 to-teal-500 rounded-2xl p-5 text-white shadow-md shadow-emerald-600/20 relative overflow-hidden"
      >
        <div class="absolute -right-6 -top-6 w-32 h-32 bg-white/15 rounded-full blur-2xl"></div>
        <div class="flex items-center gap-3.5 relative z-10">
          <div class="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <Icon icon="solar:verified-check-bold-duotone" class="text-3xl text-white" />
          </div>
          <div>
            <span class="text-[11px] font-semibold bg-white/20 px-2.5 py-0.5 rounded-full">
              Semua Lunas
            </span>
            <h2 class="text-lg font-extrabold mt-1">Tidak Ada Tagihan Aktif</h2>
            <p class="text-xs text-emerald-50 mt-0.5">
              Terima kasih! Layanan Home Fiber 30 Mbps Anda aktif normal.
            </p>
          </div>
        </div>
      </div>

      <!-- Ringkasan Info Cepat -->
      <div class="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="
              unpaidInvoices.length === 0
                ? 'bg-emerald-50 text-emerald-600'
                : invoiceStatus === 'arrears'
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-blue-50 text-blue-600'
            "
            class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          >
            <Icon
              :icon="
                unpaidInvoices.length === 0
                  ? 'solar:shield-check-bold-duotone'
                  : invoiceStatus === 'arrears'
                    ? 'solar:shield-warning-bold-duotone'
                    : 'solar:shield-check-bold-duotone'
              "
              class="text-xl"
            />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-slate-800 truncate">Status Layanan</p>
            <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {{
                unpaidInvoices.length === 0
                  ? 'Koneksi aktif penuh hingga periode berikutnya'
                  : invoiceStatus === 'arrears'
                    ? 'Segera lunasi tunggakan agar koneksi tidak terisolir'
                    : 'Aktif hingga masa tenggang berakhir'
              }}
            </p>
          </div>
        </div>
        <span
          :class="
            unpaidInvoices.length === 0
              ? 'text-emerald-600 bg-emerald-50'
              : invoiceStatus === 'arrears'
                ? 'text-amber-600 bg-amber-50'
                : 'text-blue-600 bg-blue-50'
          "
          class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0"
        >
          {{
            unpaidInvoices.length === 0
              ? 'Aktif'
              : invoiceStatus === 'arrears'
                ? 'Terlambat'
                : 'Normal'
          }}
        </span>
      </div>

      <!-- Riwayat Pembayaran -->
      <div>
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-bold text-slate-800">Riwayat Pembayaran</h2>
          <span class="text-[11px] text-slate-400">Ketuk untuk struk</span>
        </div>

        <div class="bg-white rounded-2xl border border-slate-100 shadow-2xs divide-y divide-slate-100 overflow-hidden">
          <button
            v-for="item in historyInvoices"
            :key="item.id"
            type="button"
            @click="selectedReceipt = item"
            class="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 active:bg-slate-100/70 transition"
          >
            <div class="flex items-center gap-3 min-w-0">
              <div
                :class="item.status === 'late' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'"
                class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              >
                <Icon
                  :icon="item.status === 'late' ? 'solar:clock-circle-bold-duotone' : 'solar:check-circle-bold-duotone'"
                  class="text-xl"
                />
              </div>
              <div class="min-w-0">
                <p class="text-sm font-bold text-slate-800 truncate">{{ item.month }}</p>
                <p class="text-[11px] text-slate-400 mt-0.5 truncate">{{ item.paidDate }} • {{ item.method }}</p>
              </div>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <div class="text-right">
                <p class="text-sm font-bold text-slate-800">{{ formatRupiah(item.amount) }}</p>
                <span
                  :class="item.status === 'late' ? 'text-amber-600' : 'text-emerald-600'"
                  class="inline-block text-[10px] font-semibold mt-0.5"
                >
                  {{ item.status === 'late' ? 'Lunas (Telat)' : 'Lunas' }}
                </span>
              </div>
              <Icon icon="solar:alt-arrow-right-linear" class="text-slate-300 text-base" />
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Modal Pembayaran (2 Langkah: Pilih Metode -> Instruksi Bayar) -->
    <div
      v-if="showPayModal"
      @click.self="showPayModal = false"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end justify-center"
    >
      <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-xl animate-slide-up">
        <!-- Handle bar -->
        <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>

        <!-- Langkah 1: Pilih Metode Bayar -->
        <template v-if="paymentStep === 'method'">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="font-bold text-slate-800 text-base">Pilih Metode Bayar</h3>
              <p class="text-xs text-slate-400 mt-0.5">{{ selectedInvoiceIds.length }} tagihan dipilih</p>
            </div>
            <button
              type="button"
              @click="showPayModal = false"
              aria-label="Tutup"
              class="text-slate-400 hover:text-slate-600 shrink-0"
            >
              <Icon icon="solar:close-circle-bold-duotone" class="text-2xl" />
            </button>
          </div>

          <div class="space-y-2.5">
            <button
              v-for="opt in payOptions"
              :key="opt.id"
              type="button"
              @click="selectedPay = opt.id"
              :class="
                selectedPay === opt.id
                  ? 'border-blue-600 bg-blue-50/70 text-blue-700'
                  : 'border-slate-200 text-slate-700 hover:border-slate-300'
              "
              class="w-full border rounded-2xl p-3.5 flex items-center justify-between gap-3 transition"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-xl bg-blue-100/70 flex items-center justify-center shrink-0">
                  <Icon :icon="opt.icon" class="text-2xl text-blue-600" />
                </div>
                <div class="text-left min-w-0">
                  <p class="text-xs font-bold leading-snug truncate">{{ opt.label }}</p>
                  <p class="text-[11px] text-slate-400 truncate">{{ opt.sub }}</p>
                </div>
              </div>
              <Icon
                :icon="selectedPay === opt.id ? 'solar:check-circle-bold-duotone' : 'solar:record-circle-linear'"
                :class="selectedPay === opt.id ? 'text-blue-600' : 'text-slate-300'"
                class="text-xl shrink-0"
              />
            </button>
          </div>

          <button
            type="button"
            @click="paymentStep = 'instruction'"
            class="mt-5 w-full bg-gradient-to-r from-blue-600 to-sky-500 hover:opacity-95 text-white font-bold py-3.5 rounded-2xl text-sm shadow-sm active:scale-[0.99] transition"
          >
            Lanjut Bayar {{ formatRupiah(selectedTotalAmount) }}
          </button>
        </template>

        <!-- Langkah 2: Instruksi QRIS / VA -->
        <template v-else>
          <div class="flex items-center justify-between mb-4">
            <button
              type="button"
              @click="paymentStep = 'method'"
              class="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <Icon icon="solar:alt-arrow-left-linear" class="text-base" />
              <span>Ganti Metode</span>
            </button>
            <button
              type="button"
              @click="showPayModal = false"
              aria-label="Tutup"
              class="text-slate-400 hover:text-slate-600"
            >
              <Icon icon="solar:close-circle-bold-duotone" class="text-2xl" />
            </button>
          </div>

          <div class="bg-slate-50 rounded-2xl p-4 text-center border border-slate-100">
            <p class="text-xs text-slate-500">Total Pembayaran</p>
            <p class="text-2xl font-extrabold text-slate-800 mt-0.5">
              {{ formatRupiah(selectedTotalAmount) }}
            </p>

            <!-- Tampilan QRIS -->
            <div v-if="selectedPay === 'qris'" class="mt-4 flex flex-col items-center">
              <div class="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs">
                <Icon icon="solar:qr-code-bold" class="text-[130px] text-slate-800" />
              </div>
              <p class="text-[11px] text-slate-500 mt-2.5">
                Scan QRIS menggunakan GoPay, OVO, DANA, ShopeePay, atau Mobile Banking
              </p>
            </div>

            <!-- Tampilan Virtual Account -->
            <div v-else class="mt-4 text-left bg-white p-3.5 rounded-xl border border-slate-200">
              <p class="text-[11px] text-slate-400">Nomor BCA Virtual Account</p>
              <div class="flex items-center justify-between mt-1">
                <p class="text-base font-extrabold tracking-wider text-slate-800">88019 0812 88291</p>
                <button
                  type="button"
                  @click="copyText('88019081288291', 'Nomor VA berhasil disalin')"
                  class="text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition"
                >
                  Salin
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            @click="confirmPayment"
            class="mt-5 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl text-sm shadow-sm active:scale-[0.99] transition flex items-center justify-center gap-2"
          >
            <Icon icon="solar:check-circle-bold-duotone" class="text-lg" />
            <span>Simulasi: Saya Sudah Bayar</span>
          </button>
        </template>
      </div>
    </div>

    <!-- Modal Detail Struk / Kwitansi -->
    <div
      v-if="selectedReceipt"
      @click.self="selectedReceipt = null"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end justify-center"
    >
      <div class="bg-white w-full max-w-md rounded-t-3xl p-6 shadow-xl">
        <div class="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4"></div>

        <div class="text-center pb-4 border-b border-dashed border-slate-200">
          <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
            <Icon icon="solar:bill-check-bold-duotone" class="text-2xl" />
          </div>
          <h3 class="font-bold text-slate-800 text-base">Bukti Pembayaran</h3>
          <p class="text-xs text-slate-400 mt-0.5">{{ selectedReceipt.id }} • {{ selectedReceipt.month }}</p>
        </div>

        <div class="py-4 space-y-2.5 text-xs">
          <div class="flex justify-between">
            <span class="text-slate-400">ID Pelanggan</span>
            <span class="font-semibold text-slate-700">WF-88291</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Paket Layanan</span>
            <span class="font-semibold text-slate-700">Home Fiber 30 Mbps</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Tanggal Bayar</span>
            <span class="font-semibold text-slate-700">{{ selectedReceipt.paidDate }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Metode Bayar</span>
            <span class="font-semibold text-slate-700">{{ selectedReceipt.method }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-400">Status</span>
            <span
              :class="selectedReceipt.status === 'late' ? 'text-amber-600' : 'text-emerald-600'"
              class="font-bold"
            >
              {{ selectedReceipt.status === 'late' ? 'Lunas (Terlambat)' : 'Lunas Tepat Waktu' }}
            </span>
          </div>
          <div class="pt-2.5 border-t border-slate-100 flex justify-between items-center">
            <span class="font-bold text-slate-800">Total Dibayar</span>
            <span class="text-base font-extrabold text-blue-600">{{ formatRupiah(selectedReceipt.amount) }}</span>
          </div>
        </div>

        <button
          type="button"
          @click="selectedReceipt = null"
          class="mt-2 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-2xl text-sm transition"
        >
          Tutup
        </button>
      </div>
    </div>

    <!-- Toast Notifikasi Singkat -->
    <div
      v-if="toastMessage"
      class="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 whitespace-nowrap"
    >
      <Icon icon="solar:check-circle-bold" class="text-emerald-400 text-base" />
      <span>{{ toastMessage }}</span>
    </div>
  </div>
</template>

<script setup>
import { Icon } from '@iconify/vue'

definePageMeta({ layout: 'user' })

const showPayModal = ref(false)
const paymentStep = ref('method') // 'method' | 'instruction'
const selectedPay = ref('qris')
const selectedReceipt = ref(null)
const toastMessage = ref('')

const payOptions = [
  {
    id: 'qris',
    label: 'QRIS / E-Wallet',
    sub: 'OVO, GoPay, DANA, ShopeePay, Mobile Banking',
    icon: 'solar:qr-code-bold-duotone'
  },
  {
    id: 'va',
    label: 'Virtual Account Bank',
    sub: 'BCA, Mandiri, BRI, BNI (Verifikasi Otomatis)',
    icon: 'solar:card-2-bold-duotone'
  }
]

// Tagihan yang belum dibayar (dibuat reactive agar bisa disimulasikan lunas)
const unpaidInvoices = ref([
  { id: 'INV-11', month: 'November 2026', dueDate: '10 Nov 2026', amount: 250000, overdue: true },
  { id: 'INV-12', month: 'Desember 2026', dueDate: '10 Des 2026', amount: 250000, overdue: false }
])

// Default semua tagihan belum lunas terpilih
const selectedInvoiceIds = ref(unpaidInvoices.value.map((inv) => inv.id))

const historyInvoices = ref([
  { id: 'INV-10', month: 'Oktober 2026', paidDate: '14 Okt 2026', method: 'BCA VA', amount: 250000, status: 'late' },
  { id: 'INV-09', month: 'September 2026', paidDate: '08 Sep 2026', method: 'OVO', amount: 250000, status: 'paid' },
  { id: 'INV-08', month: 'Agustus 2026', paidDate: '06 Agu 2026', method: 'QRIS', amount: 250000, status: 'paid' }
])

const selectedTotalAmount = computed(() =>
  unpaidInvoices.value
    .filter((inv) => selectedInvoiceIds.value.includes(inv.id))
    .reduce((sum, inv) => sum + inv.amount, 0)
)

const invoiceStatus = computed(() =>
  unpaidInvoices.value.some((inv) => inv.overdue) ? 'arrears' : 'unpaid'
)

const openPaymentModal = () => {
  paymentStep.value = 'method'
  showPayModal.value = true
}

const confirmPayment = () => {
  const paidItems = unpaidInvoices.value.filter((inv) =>
    selectedInvoiceIds.value.includes(inv.id)
  )

  const methodLabel = selectedPay.value === 'qris' ? 'QRIS' : 'BCA VA'
  const today = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })

  // Pindahkan tagihan yang dibayar ke riwayat
  paidItems.forEach((inv) => {
    historyInvoices.value.unshift({
      id: inv.id,
      month: inv.month,
      paidDate: today,
      method: methodLabel,
      amount: inv.amount,
      status: inv.overdue ? 'late' : 'paid'
    })
  })

  unpaidInvoices.value = unpaidInvoices.value.filter(
    (inv) => !selectedInvoiceIds.value.includes(inv.id)
  )
  selectedInvoiceIds.value = unpaidInvoices.value.map((inv) => inv.id)

  showPayModal.value = false
  showToast('Pembayaran berhasil dikonfirmasi!')
}

const copyText = (text, msg) => {
  if (navigator?.clipboard) {
    navigator.clipboard.writeText(text)
  }
  showToast(msg)
}

const showToast = (msg) => {
  toastMessage.value = msg
  setTimeout(() => {
    toastMessage.value = ''
  }, 2500)
}

const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(n)
</script>