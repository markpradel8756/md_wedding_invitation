<script setup lang="ts">
import { ExternalLink, Heart, MapPin, Sparkles } from 'lucide-vue-next'
import type { WeddingEvent, WeddingSettings } from '~/types/wedding'

const props = defineProps<{ settings: WeddingSettings; events: WeddingEvent[] }>()
const venues = computed(() => {
  const { settings, events } = props
  const vis = settings.section_visibility
  return (['ceremony', 'reception'] as const)
    .filter(type => vis[`${type}_details`])
    .map(type => {
      const matching = events.filter(item => item.event_type === type)
      const event = matching.find(item => !item.is_tba)
      const announced = !settings[`${type}_venue_tba`]
      return {
        type,
        title: event?.title || matching[0]?.title || (type === 'ceremony' ? 'Wedding Ceremony' : 'Wedding Reception'),
        name: event?.venue_name || (announced && settings[`${type}_venue`]),
        address: event?.venue_address || (announced && settings[`${type}_address`]),
        map: vis.venue_maps && event?.map_url,
        embed: vis.venue_maps && event?.map_embed_url
      }
    })
})
</script>

<template>
  <section v-if="venues.length" id="details" class="mx-auto max-w-5xl px-4 py-12 text-center sm:px-6 sm:py-16">
    <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">Venues</p>
    <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">Ceremony &amp; Reception</h2>
    <WeddingBotanicalDivider tone="champagne" class="mt-2" />
    <div class="mt-10 grid grid-cols-1 gap-8" :class="venues.length === 2 ? 'md:grid-cols-2' : 'mx-auto max-w-md'">
      <article
        v-for="venue in venues"
        :key="venue.type"
        class="paper-ivory arched-stationery relative overflow-hidden px-7 pb-10 pt-14 text-center sm:px-10"
      >
        <div class="arched-stationery pointer-events-none absolute inset-3 border border-champagne/90" />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          class="watercolor-multiply absolute -bottom-2 w-28 opacity-70"
          :class="venue.type === 'ceremony' ? '-right-2 rotate-180' : '-left-2 -scale-y-100'"
        />
        <div class="relative z-10">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burnt-orange/15 text-rust">
            <Heart v-if="venue.type === 'ceremony'" class="h-5 w-5" />
            <Sparkles v-else class="h-5 w-5" />
          </div>
          <p class="mt-4 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
            {{ venue.type === 'ceremony' ? 'The Ceremony' : 'The Reception' }}
          </p>
          <h3 class="mt-1 break-words font-display text-2xl font-semibold text-navy sm:text-3xl">
            {{ venue.title }}
          </h3>
          <p v-if="venue.name" class="mt-5 flex items-center justify-center gap-2 font-body text-sm text-navy/85">
            <MapPin class="h-4 w-4 shrink-0 text-rust" />
            <span class="min-w-0 break-words">{{ venue.name }}</span>
          </p>
          <address v-if="venue.address" class="mt-2.5 font-body text-xs not-italic text-navy/70">
            {{ venue.address }}
          </address>
          <span
            v-if="!venue.name && !venue.address && !venue.map && !venue.embed"
            class="mt-5 inline-block rounded-full border border-rust/30 bg-champagne/40 px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.22em] text-rust"
          >
            Details To Be Announced
          </span>
          <iframe
            v-if="venue.embed"
            :src="venue.embed"
            :title="`Map for ${venue.name || venue.title}`"
            class="mt-5 h-48 w-full rounded-xl border border-champagne"
            loading="lazy"
          />
          <a v-if="venue.map" :href="venue.map" class="btn-rust mt-6 text-sm" target="_blank" rel="noopener noreferrer">
            <span>Open Map Directions</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </div>
      </article>
    </div>
  </section>
</template>
