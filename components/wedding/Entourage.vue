<script setup lang="ts">
import { Users } from 'lucide-vue-next'
import type { PublicEntourageEntry } from '~/types/wedding'
import { groupEntourage } from '~/utils/entourage'

const props = defineProps<{ entries: PublicEntourageEntry[] }>()
const groups = computed(() => groupEntourage(props.entries))
</script>

<template>
  <section id="entourage" class="mx-auto max-w-4xl scroll-mt-20 px-4 py-12 text-center sm:px-6 sm:py-16">
    <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 sm:px-12">
      <div class="pointer-events-none absolute inset-3 rounded-xl border border-champagne" />
      <img src="/images/floral-corner-ivory.jpg" alt="" class="watercolor-multiply absolute -left-2 -top-2 w-28 opacity-75 sm:w-36" />
      <div class="relative">
        <Users class="mx-auto h-6 w-6 text-burnt-orange" aria-hidden="true" />
        <p class="mt-2 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">Standing Beside Us</p>
        <h2 class="mt-1 text-balance font-heading text-3xl font-semibold text-navy sm:text-4xl">
          Wedding Entourage &amp; Assignments
        </h2>
        <WeddingBotanicalDivider tone="rust" class="my-3" />
        <dl v-if="groups.length" class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div
            v-for="(group, index) in groups"
            :key="group.role"
            class="min-w-0 break-words rounded-xl border border-champagne/80 bg-ivory-cream/80 p-5"
            :class="{ 'sm:col-span-2': index === groups.length - 1 && index % 2 === 0 }"
          >
            <dt class="mb-2.5 text-balance font-heading text-sm font-bold uppercase tracking-[0.24em] text-rust">
              {{ group.role }}
            </dt>
            <dd v-for="(name, i) in group.names" :key="i" class="mt-1 font-body text-sm text-navy/90">
              {{ name }}
            </dd>
          </div>
        </dl>
        <p v-else class="mt-6 font-handwriting text-2xl text-rust sm:text-3xl">
          Wedding Entourage Coming Soon
        </p>
      </div>
    </div>
  </section>
</template>
