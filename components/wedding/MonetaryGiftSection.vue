<script setup lang="ts">
import { Check, Copy, Download, Gift, Heart, QrCode, X } from 'lucide-vue-next'
import type { MonetaryGiftConfig } from '~/types/wedding'

const props = defineProps<{
  gift: MonetaryGiftConfig
  coupleNames?: string
}>()

const qrExpanded = ref(false)
const copiedAccount = ref(false)

const messageParagraphs = computed(() =>
  (props.gift.message || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
)

const hasAccountDetails = computed(() =>
  Boolean(
    props.gift.bank_or_wallet_label?.trim() ||
      props.gift.account_name?.trim() ||
      props.gift.account_number?.trim()
  )
)

async function copyAccountNumber() {
  if (!props.gift.account_number?.trim()) return
  try {
    await navigator.clipboard.writeText(props.gift.account_number.trim())
    copiedAccount.value = true
    setTimeout(() => {
      copiedAccount.value = false
    }, 2500)
  } catch {
    // Clipboard unavailable
  }
}
</script>

<template>
  <section id="gifts" class="relative scroll-mt-20 py-12 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-20 text-center sm:px-12 sm:py-24">
        <!-- Double Champagne Stationery Frame -->
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute inset-4 rounded-lg border border-champagne/45"
          aria-hidden="true"
        />

        <!-- Lush Four-Corner Watercolor Florals -->
        <WeddingStationeryCornerFlorals size="lg" />

        <div class="relative z-10 mx-auto max-w-2xl">
          <!-- Eyebrow Badge -->
          <div
            class="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-champagne-dark/70 bg-champagne/25 px-4 py-1"
          >
            <Gift class="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
            <span class="font-heading text-[11px] font-bold uppercase tracking-[0.28em] text-rust">
              Gift Guide
            </span>
          </div>

          <h2 class="font-script text-5xl leading-tight text-navy sm:text-6xl">
            {{ gift.title || 'A Note on Gifts' }}
          </h2>
          <p v-if="gift.subtitle" class="mt-2 font-handwriting text-2xl text-rust sm:text-3xl">
            {{ gift.subtitle }}
          </p>

          <WeddingBotanicalDivider tone="rust" class="my-5" />

          <!-- Kind-Hearted Message -->
          <div
            v-if="messageParagraphs.length > 0"
            class="mx-auto max-w-xl space-y-4 font-body text-sm leading-relaxed text-navy/90 sm:text-base sm:leading-8"
          >
            <p v-for="(paragraph, idx) in messageParagraphs" :key="idx">
              {{ paragraph }}
            </p>
          </div>

          <!-- QR Code & Account Keepsake Box -->
          <div
            v-if="gift.qr_image_url || hasAccountDetails"
            class="mx-auto mt-9 max-w-sm rounded-2xl border border-champagne-dark/80 bg-ivory-cream/95 p-6 shadow-[0_12px_32px_-14px_rgba(25,47,79,0.28)]"
          >
            <p
              v-if="gift.bank_or_wallet_label"
              class="font-display text-xs font-semibold uppercase tracking-[0.26em] text-rust"
            >
              {{ gift.bank_or_wallet_label }}
            </p>

            <!-- Scannable QR Code Image -->
            <div v-if="gift.qr_image_url" class="mt-4 flex flex-col items-center">
              <button
                type="button"
                class="group relative overflow-hidden rounded-xl border-2 border-champagne bg-white p-3 shadow-sm transition hover:border-burnt-orange/70 focus:outline-none focus:ring-2 focus:ring-burnt-orange"
                aria-label="Enlarge monetary gift QR code"
                @click="qrExpanded = true"
              >
                <img
                  :src="gift.qr_image_url"
                  :alt="`${gift.bank_or_wallet_label || 'Monetary gift'} QR Code`"
                  class="mx-auto h-56 w-56 object-contain sm:h-64 sm:w-64"
                  loading="lazy"
                />
                <span
                  class="mt-2 inline-flex items-center gap-1 font-heading text-[11px] font-semibold uppercase tracking-[0.2em] text-navy/65 group-hover:text-rust"
                >
                  <QrCode class="h-3.5 w-3.5" />
                  <span>Tap to Enlarge</span>
                </span>
              </button>

              <a
                :href="gift.qr_image_url"
                download
                target="_blank"
                rel="noopener noreferrer"
                class="mt-3 inline-flex items-center gap-1.5 rounded-full border border-champagne-dark/80 bg-ivory px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-[0.18em] text-navy transition hover:border-rust hover:text-rust"
              >
                <Download class="h-3.5 w-3.5 text-burnt-orange" />
                <span>Save QR Image</span>
              </a>
            </div>

            <!-- Optional Account Name & Number -->
            <div
              v-if="gift.account_name || gift.account_number"
              class="mt-4 space-y-1.5 border-t border-champagne/70 pt-4 text-center"
            >
              <p v-if="gift.account_name" class="font-display text-base font-semibold text-navy">
                {{ gift.account_name }}
              </p>
              <div
                v-if="gift.account_number"
                class="inline-flex items-center justify-center gap-2 rounded-full border border-champagne bg-ivory px-3.5 py-1"
              >
                <span class="font-mono text-xs font-semibold tracking-wider text-navy/90">
                  {{ gift.account_number }}
                </span>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 text-[11px] font-semibold text-rust transition hover:text-burnt-orange"
                  @click="copyAccountNumber"
                >
                  <Check v-if="copiedAccount" class="h-3.5 w-3.5" />
                  <Copy v-else class="h-3.5 w-3.5" />
                  <span>{{ copiedAccount ? 'Copied' : 'Copy' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Warm Heartfelt Thank-You Note -->
          <div
            v-if="gift.thank_you_note"
            class="mx-auto mt-9 max-w-xl rounded-xl border border-champagne/80 bg-champagne/20 px-6 py-5"
          >
            <Heart class="mx-auto h-4 w-4 text-burnt-orange" aria-hidden="true" />
            <p class="mt-2 font-body text-sm italic leading-relaxed text-navy/90 sm:text-[15px]">
              “{{ gift.thank_you_note }}”
            </p>
            <p class="mt-2 font-script text-3xl text-navy">
              — {{ coupleNames || 'Mark & Desiree' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Full-Size QR Lightbox Modal -->
    <Teleport to="body">
      <div
        v-if="qrExpanded && gift.qr_image_url"
        class="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/90 p-6 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        @click.self="qrExpanded = false"
      >
        <div class="relative max-w-md rounded-2xl border border-champagne bg-ivory p-5 text-center shadow-2xl">
          <button
            type="button"
            class="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-rust text-ivory shadow-lg hover:bg-burnt-orange"
            aria-label="Close QR preview"
            @click="qrExpanded = false"
          >
            <X class="h-4 w-4" />
          </button>

          <p
            v-if="gift.bank_or_wallet_label"
            class="font-display text-xs font-semibold uppercase tracking-[0.24em] text-rust"
          >
            {{ gift.bank_or_wallet_label }}
          </p>
          <div class="mt-3 rounded-xl border border-champagne bg-white p-3">
            <img
              :src="gift.qr_image_url"
              :alt="`${gift.bank_or_wallet_label || 'Monetary gift'} QR Code`"
              class="mx-auto max-h-[65vh] w-full max-w-xs object-contain"
            />
          </div>
          <p v-if="gift.account_name" class="mt-3 font-display text-base font-semibold text-navy">
            {{ gift.account_name }}
          </p>
          <p v-if="gift.account_number" class="mt-0.5 font-mono text-xs text-navy/75">
            {{ gift.account_number }}
          </p>
          <a
            :href="gift.qr_image_url"
            download
            target="_blank"
            rel="noopener noreferrer"
            class="btn-rust mt-4 py-2 text-xs"
          >
            <Download class="h-3.5 w-3.5" />
            <span>Save QR Image</span>
          </a>
        </div>
      </div>
    </Teleport>
  </section>
</template>
