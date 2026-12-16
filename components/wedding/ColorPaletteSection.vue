<script setup lang="ts">
import { Shirt } from 'lucide-vue-next'
import type { DressCodeConfig } from '~/types/wedding'

defineProps<{
  dressCode?: DressCodeConfig
  showDressCode?: boolean
}>()

const swatches = [
  { name: 'Navy Blue', hex: '#192F4F', ring: 'border-champagne' },
  { name: 'Burnt Orange', hex: '#C65D32', ring: 'border-champagne' },
  { name: 'Rust', hex: '#994A32', ring: 'border-champagne' },
  { name: 'Champagne', hex: '#E0D5B2', ring: 'border-navy/25' },
  { name: 'Ivory', hex: '#F8F5EB', ring: 'border-champagne-dark' }
]
</script>

<template>
  <section id="color-palette" class="relative py-12 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 text-center sm:px-12 sm:py-16">
        <!-- Fine Double Stationery Border -->
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />

        <!-- Corner Watercolor Florals Matching Reference Stationery -->
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -left-2 -top-2 w-32 opacity-85 sm:w-44"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-2 -right-2 w-32 rotate-180 opacity-85 sm:w-44"
        />

        <div class="relative z-10">
          <p class="font-heading text-xs font-semibold uppercase tracking-[0.34em] text-rust">
            Our Motif &amp; Inspiration
          </p>
          <h2 class="mt-2 font-heading text-3xl font-semibold text-navy sm:text-5xl">
            Wedding Color Palette
          </h2>
          <p class="mt-2 font-handwriting text-2xl text-rust sm:text-3xl">
            We would love to see you dressed in hues of our special day
          </p>

          <WeddingBotanicalDivider tone="rust" class="my-4" />

          <!-- Circular Swatches with Thin Champagne Borders -->
          <div class="mx-auto mt-8 grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-5 sm:gap-4">
            <div
              v-for="swatch in swatches"
              :key="swatch.hex"
              class="group flex flex-col items-center"
            >
              <div
                class="flex h-20 w-20 items-center justify-center rounded-full border-2 border-champagne bg-ivory p-1.5 shadow-md transition-transform duration-300 group-hover:-translate-y-1 sm:h-24 sm:w-24"
              >
                <span
                  class="h-full w-full rounded-full border shadow-inner"
                  :class="swatch.ring"
                  :style="{ backgroundColor: swatch.hex }"
                />
              </div>
              <p class="mt-3 font-heading text-base font-semibold text-navy">
                {{ swatch.name }}
              </p>
              <p class="font-mono text-xs tracking-wider text-navy/65">
                {{ swatch.hex }}
              </p>
            </div>
          </div>

          <!-- Optional Dress Code Attire Guidance -->
          <div
            v-if="showDressCode && dressCode"
            id="dress-code"
            class="mx-auto mt-10 max-w-2xl rounded-xl border border-champagne bg-ivory-cream/85 px-5 py-6 text-left sm:px-8"
          >
            <div class="flex items-center justify-center gap-2 text-center">
              <Shirt class="h-4 w-4 text-burnt-orange" />
              <h3 class="font-heading text-lg font-semibold uppercase tracking-[0.2em] text-navy">
                {{ dressCode.title || 'Dress Code Recommendations' }}
              </h3>
            </div>
            <p
              v-if="dressCode.subtitle"
              class="mt-1 text-center font-handwriting text-xl text-rust"
            >
              {{ dressCode.subtitle }}
            </p>

            <div class="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div v-if="dressCode.gentlemen" class="rounded-lg border border-champagne/70 bg-ivory p-4">
                <p class="font-heading text-xs font-bold uppercase tracking-[0.22em] text-rust">
                  Gentlemen
                </p>
                <p class="mt-1.5 font-body leading-relaxed text-navy/85">
                  {{ dressCode.gentlemen }}
                </p>
              </div>
              <div v-if="dressCode.ladies" class="rounded-lg border border-champagne/70 bg-ivory p-4">
                <p class="font-heading text-xs font-bold uppercase tracking-[0.22em] text-rust">
                  Ladies
                </p>
                <p class="mt-1.5 font-body leading-relaxed text-navy/85">
                  {{ dressCode.ladies }}
                </p>
              </div>
            </div>

            <p
              v-if="dressCode.notes"
              class="mt-4 text-center font-body text-xs italic text-navy/70"
            >
              {{ dressCode.notes }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
