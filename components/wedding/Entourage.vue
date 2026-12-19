<script setup lang="ts">
import type { PublicEntourageEntry } from '~/types/wedding'
import { groupEntourage } from '~/utils/entourage'

const props = defineProps<{ entries: PublicEntourageEntry[] }>()
const groups = computed(() => groupEntourage(props.entries))
</script>

<template>
  <section id="entourage" class="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
    <div class="paper-ivory relative overflow-hidden rounded-2xl px-7 py-12 sm:px-14">
      <div class="pointer-events-none absolute inset-3 rounded-xl border border-champagne" />
      <img src="/images/floral-corner-ivory.jpg" alt="" class="watercolor-multiply absolute left-0 top-0 w-24 opacity-70 sm:w-36" />
      <div class="relative">
        <p class="font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">Standing Beside Us</p>
        <h2 class="mt-3 font-heading text-3xl font-semibold text-navy sm:text-4xl">
          Wedding Entourage &amp; Assignments
        </h2>
        <WeddingBotanicalDivider tone="rust" class="my-4" />
        <dl v-if="groups.length" class="grid gap-x-8 sm:grid-cols-2">
          <div
            v-for="(group, index) in groups"
            :key="group.role"
            class="border-b border-champagne py-4 last:border-0"
            :class="{ 'sm:col-span-2': index === groups.length - 1 && index % 2 === 0 }"
          >
            <dt class="font-heading text-sm font-bold uppercase tracking-widest text-rust">
              {{ group.role }}
            </dt>
            <dd v-for="(name, i) in group.names" :key="i" class="mt-1 break-words font-display text-xl text-navy">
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
