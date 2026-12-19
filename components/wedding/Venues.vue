<script setup lang="ts">
import { MapPin } from 'lucide-vue-next'
import type { WeddingEvent, WeddingSettings } from '~/types/wedding'

const props = defineProps<{ settings: WeddingSettings; events: WeddingEvent[] }>()
const venues = computed(() => {
  const { settings, events } = props
  const vis = settings.section_visibility
  return (['ceremony', 'reception'] as const)
    .filter(type => vis[`${type}_details`])
    .map(type => {
      const event = events.find(item => item.event_type === type && !item.is_tba)
      const announced = !settings[`${type}_venue_tba`]
      return {
        type,
        name: event?.venue_name || (announced && settings[`${type}_venue`]) || 'To be announced',
        address: event?.venue_address || (announced && settings[`${type}_address`]),
        map: vis.venue_maps && event?.map_url,
        embed: vis.venue_maps && event?.map_embed_url
      }
    })
})
</script>

<template>
  <section v-if="venues.length" id="details" class="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6 sm:py-16">
    <h2 class="font-script text-5xl text-ivory sm:text-6xl">Venues</h2>
    <WeddingBotanicalDivider tone="champagne" class="my-5" />
    <div class="flex flex-col justify-center gap-6 md:flex-row">
      <article
        v-for="venue in venues"
        :key="venue.type"
        class="paper-ivory arched-stationery relative w-full max-w-md self-center px-8 pb-10 pt-14 md:flex-1 md:self-stretch"
      >
        <div class="arched-stationery pointer-events-none absolute inset-3 border border-champagne" />
        <MapPin class="mx-auto mb-4 h-6 w-6 text-burnt-orange" />
        <h3 class="font-heading text-sm font-bold uppercase tracking-[0.22em] text-rust">
          {{ venue.type === 'ceremony' ? 'Wedding Ceremony' : 'Reception' }}
        </h3>
        <p class="mt-3 break-words font-display text-2xl text-navy">{{ venue.name }}</p>
        <address v-if="venue.address" class="mt-2 font-body text-sm not-italic text-navy/80">
          {{ venue.address }}
        </address>
        <iframe
          v-if="venue.embed"
          :src="venue.embed"
          :title="`Map for ${venue.name}`"
          class="mt-5 h-48 w-full rounded-xl border border-champagne"
          loading="lazy"
        />
        <a v-if="venue.map" :href="venue.map" class="btn-rust mt-5" target="_blank" rel="noopener noreferrer">
          Get Directions
        </a>
      </article>
    </div>
  </section>
</template>
