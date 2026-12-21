<script setup lang="ts">
import { Clock, ExternalLink, Heart, MapPin, Sparkles } from 'lucide-vue-next'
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
      const details = event || matching[0]
      const announced = !settings[`${type}_venue_tba`]
      return {
        type,
        title: details?.title || (type === 'ceremony' ? 'Wedding Ceremony' : 'Wedding Reception'),
        description: details?.description,
        time: event?.event_time || (type === 'ceremony' && !settings.wedding_time_tba && settings.wedding_time),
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
    <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">When &amp; Where</p>
    <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">Ceremony &amp; Reception</h2>
    <WeddingBotanicalDivider tone="champagne" class="mt-2" />
    <div class="mt-10 grid grid-cols-1 gap-8" :class="venues.length === 2 ? 'md:grid-cols-2' : 'mx-auto max-w-md'">
      <article
        v-for="venue in venues"
        :key="venue.type"
        class="paper-ivory arched-stationery relative overflow-hidden px-7 pb-16 pt-14 text-center sm:px-10 sm:pb-20"
      >
        <div class="arched-stationery pointer-events-none absolute inset-3 border border-champagne/90" />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-3 -left-3 w-36 -scale-y-100 opacity-90 contrast-[1.06] saturate-[1.08] sm:w-44"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-3 -right-3 w-36 rotate-180 opacity-90 contrast-[1.06] saturate-[1.08] sm:w-44"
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
          <div class="mt-5 space-y-2.5 text-sm text-navy/85">
            <p class="inline-flex items-center gap-2 font-heading text-base font-semibold text-navy">
              <Clock class="h-4 w-4 shrink-0 text-burnt-orange" />
              <span>Time: {{ venue.time || 'To Be Announced' }}</span>
            </p>
            <p class="flex items-center justify-center gap-2 font-body">
              <MapPin class="h-4 w-4 shrink-0 text-rust" />
              <span class="min-w-0 break-words">Venue: {{ venue.name || 'To Be Announced' }}</span>
            </p>
            <address v-if="venue.address" class="font-body text-xs not-italic text-navy/70">
              {{ venue.address }}
            </address>
            <p v-if="venue.description" class="pt-2 font-body text-sm leading-relaxed text-navy/75">
              {{ venue.description }}
            </p>
          </div>
          <div v-if="!venue.name && !venue.address && !venue.map && !venue.embed" class="mt-5">
            <span class="inline-block rounded-full border border-rust/30 bg-champagne/40 px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.22em] text-rust">
              Details To Be Announced
            </span>
          </div>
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
