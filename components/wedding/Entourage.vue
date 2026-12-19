<script setup lang="ts">
import { Users } from 'lucide-vue-next'
import type { PublicEntourageEntry } from '~/types/wedding'

const props = defineProps<{ entries: PublicEntourageEntry[] }>()

const groupedEntourage = computed(() => {
  const map = new Map<string, string[]>()
  for (const item of props.entries) {
    const list = map.get(item.role_name) || []
    list.push(item.guest_name)
    map.set(item.role_name, list)
  }
  return Array.from(map.entries()).map(([roleName, names]) => ({ roleName, names }))
})
</script>

<template>
  <section id="entourage" class="relative py-12 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 text-center sm:px-12">
        <div class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90" aria-hidden="true" />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -left-2 -top-2 w-28 opacity-75 sm:w-36"
        />

        <div class="relative z-10">
          <Users class="mx-auto h-6 w-6 text-burnt-orange" />
          <p class="mt-2 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
            Standing Beside Us
          </p>
          <h2 class="mt-1 font-heading text-3xl font-semibold text-navy sm:text-4xl">
            Wedding Entourage
          </h2>
          <WeddingBotanicalDivider tone="rust" class="my-3" />

          <div
            v-if="groupedEntourage.length > 0"
            class="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2"
          >
            <div
              v-for="group in groupedEntourage"
              :key="group.roleName"
              class="rounded-xl border border-champagne/80 bg-ivory-cream/80 p-5"
            >
              <h3 class="font-heading text-sm font-bold uppercase tracking-[0.24em] text-rust">
                {{ group.roleName }}
              </h3>
              <ul class="mt-2.5 space-y-1 font-body text-sm text-navy/90">
                <li v-for="person in group.names" :key="person">{{ person }}</li>
              </ul>
            </div>
          </div>

          <div v-else class="mx-auto mt-4 max-w-lg rounded-xl border border-champagne bg-ivory-warm/70 px-6 py-6">
            <p class="font-handwriting text-2xl text-rust">Wedding Entourage Coming Soon</p>
            <p class="mt-1 font-body text-sm text-navy/75">
              Our wedding entourage and roles will be shared here once published.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
