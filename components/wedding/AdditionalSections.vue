<script setup lang="ts">
import {
  CalendarClock,
  ChevronDown,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquareHeart,
  Sparkles,
  Users,
  X
} from 'lucide-vue-next'
import type {
  GalleryImage,
  PublicEntourageEntry,
  PublicGuestMessage,
  WeddingEvent,
  WeddingSettings
} from '~/types/wedding'

const props = defineProps<{
  settings: WeddingSettings
  events: WeddingEvent[]
  gallery: GalleryImage[]
  messages: PublicGuestMessage[]
  entourage: PublicEntourageEntry[]
}>()

const vis = computed(() => props.settings.section_visibility)

const ceremonyEvents = computed(() => props.events.filter((e) => e.event_type === 'ceremony'))
const receptionEvents = computed(() => props.events.filter((e) => e.event_type === 'reception'))
const programEvents = computed(() => props.events.filter((e) => e.event_type === 'program'))
const eventsWithMaps = computed(() =>
  props.events.filter((e) => !e.is_tba && (e.map_url || e.map_embed_url))
)

const galleryPhotos = computed(() => {
  const dedicated = props.gallery.filter((img) => img.category === 'gallery')
  if (dedicated.length > 0) return dedicated
  return props.gallery.filter((img) => img.category === 'hero_polaroid')
})

const groupedEntourage = computed(() => {
  const map = new Map<string, string[]>()
  for (const item of props.entourage) {
    const list = map.get(item.role_name) || []
    list.push(item.guest_name)
    map.set(item.role_name, list)
  }
  return Array.from(map.entries()).map(([roleName, names]) => ({ roleName, names }))
})

const openFaqIndex = ref<number | null>(0)
const lightboxImage = ref<GalleryImage | null>(null)

function toggleFaq(index: number) {
  openFaqIndex.value = openFaqIndex.value === index ? null : index
}

function formatMessageDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  } catch {
    return ''
  }
}
</script>

<template>
  <div class="space-y-16 py-6 sm:space-y-24">
    <!-- 1. OUR LOVE STORY -->
    <section v-if="vis.love_story && settings.love_story.length > 0" id="love-story" class="relative">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Pages From Our Scrapbook
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Our Love Story
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          <article
            v-for="(chapter, idx) in settings.love_story"
            :key="idx"
            class="polaroid-card relative flex flex-col rounded-md p-3.5 pb-7 text-navy"
            :class="idx % 2 === 0 ? '-rotate-1 hover:rotate-0' : 'rotate-1 hover:rotate-0'"
          >
            <span
              class="washi-tape absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2"
              aria-hidden="true"
            />
            <div v-if="chapter.image_url" class="aspect-square overflow-hidden bg-champagne/25">
              <img
                :src="chapter.image_url"
                :alt="chapter.title"
                class="h-full w-full object-cover transition duration-500 hover:scale-105"
              />
            </div>
            <div class="mt-4 flex flex-1 flex-col text-center">
              <span class="font-heading text-xs font-bold uppercase tracking-[0.26em] text-rust">
                {{ chapter.year }}
              </span>
              <h3 class="mt-1 font-display text-xl font-semibold text-navy">
                {{ chapter.title }}
              </h3>
              <p class="mt-2 font-body text-sm leading-relaxed text-navy/80">
                {{ chapter.description }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- 2. CEREMONY & RECEPTION DETAILS -->
    <section
      v-if="vis.ceremony_details || vis.reception_details"
      id="details"
      class="relative"
    >
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            When &amp; Where
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Ceremony &amp; Reception
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
          <!-- Ceremony Card -->
          <div
            v-if="vis.ceremony_details"
            class="paper-ivory arched-stationery relative overflow-hidden px-7 pb-10 pt-14 text-center sm:px-10"
          >
            <div
              class="arched-stationery pointer-events-none absolute inset-3 border border-champagne/90"
              aria-hidden="true"
            />
            <img
              src="/images/floral-corner-ivory.jpg"
              alt=""
              aria-hidden="true"
              class="watercolor-multiply absolute -bottom-2 -right-2 w-28 rotate-180 opacity-70"
            />

            <div class="relative z-10">
              <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burnt-orange/15 text-rust">
                <Heart class="h-5 w-5" />
              </div>
              <p class="mt-4 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
                The Ceremony
              </p>
              <h3 class="mt-1 font-display text-2xl font-semibold text-navy sm:text-3xl">
                {{ ceremonyEvents[0]?.title || 'Wedding Ceremony' }}
              </h3>

              <div class="mt-5 space-y-2.5 text-sm text-navy/85">
                <p class="inline-flex items-center gap-2 font-heading text-base font-semibold text-navy">
                  <Clock class="h-4 w-4 text-burnt-orange" />
                  <span>
                    {{
                      ceremonyEvents[0]?.is_tba || settings.wedding_time_tba
                        ? 'Time: To Be Announced'
                        : ceremonyEvents[0]?.event_time || settings.wedding_time
                    }}
                  </span>
                </p>
                <p class="flex items-center justify-center gap-2 font-body">
                  <MapPin class="h-4 w-4 shrink-0 text-rust" />
                  <span>
                    {{
                      ceremonyEvents[0]?.is_tba || settings.ceremony_venue_tba
                        ? 'Venue: To Be Announced'
                        : ceremonyEvents[0]?.venue_name || settings.ceremony_venue
                    }}
                  </span>
                </p>
                <p
                  v-if="!ceremonyEvents[0]?.is_tba && (ceremonyEvents[0]?.venue_address || settings.ceremony_address)"
                  class="font-body text-xs text-navy/70"
                >
                  {{ ceremonyEvents[0]?.venue_address || settings.ceremony_address }}
                </p>
                <p v-if="ceremonyEvents[0]?.description" class="pt-2 font-body text-sm leading-relaxed text-navy/75">
                  {{ ceremonyEvents[0].description }}
                </p>
              </div>

              <div v-if="ceremonyEvents[0]?.is_tba || settings.ceremony_venue_tba" class="mt-5">
                <span class="inline-block rounded-full border border-rust/30 bg-champagne/40 px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.22em] text-rust">
                  Details To Be Announced
                </span>
              </div>
              <div v-else-if="ceremonyEvents[0]?.map_url" class="mt-6">
                <a
                  :href="ceremonyEvents[0].map_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-rust text-sm"
                >
                  <span>Open Map Directions</span>
                  <ExternalLink class="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          <!-- Reception Card -->
          <div
            v-if="vis.reception_details"
            class="paper-ivory arched-stationery relative overflow-hidden px-7 pb-10 pt-14 text-center sm:px-10"
          >
            <div
              class="arched-stationery pointer-events-none absolute inset-3 border border-champagne/90"
              aria-hidden="true"
            />
            <img
              src="/images/floral-corner-ivory.jpg"
              alt=""
              aria-hidden="true"
              class="watercolor-multiply absolute -bottom-2 -left-2 w-28 -scale-y-100 opacity-70"
            />

            <div class="relative z-10">
              <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-burnt-orange/15 text-rust">
                <Sparkles class="h-5 w-5" />
              </div>
              <p class="mt-4 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
                The Reception
              </p>
              <h3 class="mt-1 font-display text-2xl font-semibold text-navy sm:text-3xl">
                {{ receptionEvents[0]?.title || 'Wedding Reception' }}
              </h3>

              <div class="mt-5 space-y-2.5 text-sm text-navy/85">
                <p class="inline-flex items-center gap-2 font-heading text-base font-semibold text-navy">
                  <Clock class="h-4 w-4 text-burnt-orange" />
                  <span>
                    {{
                      receptionEvents[0]?.is_tba
                        ? 'Time: To Be Announced'
                        : receptionEvents[0]?.event_time || 'Following Ceremony'
                    }}
                  </span>
                </p>
                <p class="flex items-center justify-center gap-2 font-body">
                  <MapPin class="h-4 w-4 shrink-0 text-rust" />
                  <span>
                    {{
                      receptionEvents[0]?.is_tba || settings.reception_venue_tba
                        ? 'Venue: To Be Announced'
                        : receptionEvents[0]?.venue_name || settings.reception_venue
                    }}
                  </span>
                </p>
                <p
                  v-if="!receptionEvents[0]?.is_tba && (receptionEvents[0]?.venue_address || settings.reception_address)"
                  class="font-body text-xs text-navy/70"
                >
                  {{ receptionEvents[0]?.venue_address || settings.reception_address }}
                </p>
                <p v-if="receptionEvents[0]?.description" class="pt-2 font-body text-sm leading-relaxed text-navy/75">
                  {{ receptionEvents[0].description }}
                </p>
              </div>

              <div v-if="receptionEvents[0]?.is_tba || settings.reception_venue_tba" class="mt-5">
                <span class="inline-block rounded-full border border-rust/30 bg-champagne/40 px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.22em] text-rust">
                  Details To Be Announced
                </span>
              </div>
              <div v-else-if="receptionEvents[0]?.map_url" class="mt-6">
                <a
                  :href="receptionEvents[0].map_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn-rust text-sm"
                >
                  <span>Open Map Directions</span>
                  <ExternalLink class="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. WEDDING PROGRAM TIMELINE -->
    <section v-if="vis.wedding_program" id="program" class="relative">
      <div class="mx-auto max-w-4xl px-4 sm:px-6">
        <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 sm:px-12">
          <div class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90" aria-hidden="true" />
          <div class="relative z-10 text-center">
            <CalendarClock class="mx-auto h-6 w-6 text-burnt-orange" />
            <p class="mt-2 font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
              Order of Celebration
            </p>
            <h2 class="mt-1 font-heading text-3xl font-semibold text-navy sm:text-4xl">
              Wedding Program
            </h2>
            <WeddingBotanicalDivider tone="rust" class="my-3" />

            <div v-if="programEvents.length > 0" class="mx-auto mt-6 max-w-2xl space-y-5 text-left">
              <div
                v-for="item in programEvents"
                :key="item.id"
                class="flex flex-col gap-1 border-l-2 border-champagne pl-5 sm:flex-row sm:items-baseline sm:gap-6"
              >
                <span class="w-28 shrink-0 font-display text-sm font-semibold text-rust">
                  {{ item.is_tba ? 'TBA' : item.event_time || 'TBA' }}
                </span>
                <div>
                  <h3 class="font-heading text-lg font-semibold text-navy">{{ item.title }}</h3>
                  <p v-if="item.description" class="font-body text-sm text-navy/75">
                    {{ item.description }}
                  </p>
                </div>
              </div>
            </div>

            <div v-else class="mx-auto mt-4 max-w-lg rounded-xl border border-champagne bg-ivory-warm/70 px-6 py-6">
              <p class="font-handwriting text-2xl text-rust">To Be Announced</p>
              <p class="mt-1 font-body text-sm text-navy/75">
                Our full ceremony and reception timeline is being thoughtfully prepared and will be published here once finalized.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. VENUE MAPS & DIRECTIONS -->
    <section v-if="vis.venue_maps && eventsWithMaps.length > 0" id="maps" class="relative">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Finding Your Way
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Venue Maps &amp; Directions
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div
            v-for="ev in eventsWithMaps"
            :key="ev.id"
            class="paper-ivory overflow-hidden rounded-2xl p-5"
          >
            <h3 class="font-display text-xl font-semibold text-navy">{{ ev.title }}</h3>
            <p class="mt-1 font-body text-sm text-navy/80">{{ ev.venue_name }}</p>
            <p v-if="ev.venue_address" class="text-xs text-navy/65">{{ ev.venue_address }}</p>

            <iframe
              v-if="ev.map_embed_url"
              :src="ev.map_embed_url"
              class="mt-4 h-56 w-full rounded-xl border border-champagne"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              :title="`Map for ${ev.title}`"
            />

            <a
              v-if="ev.map_url"
              :href="ev.map_url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-rust mt-4 w-full text-sm"
            >
              <MapPin class="h-4 w-4" />
              <span>Get Directions</span>
              <ExternalLink class="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. WEDDING ENTOURAGE -->
    <section v-if="vis.entourage" id="entourage" class="relative">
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
              <p class="font-handwriting text-2xl text-rust">Confirmed Entourage Coming Soon</p>
              <p class="mt-1 font-body text-sm text-navy/75">
                Invited entourage members will appear here once they confirm their special wedding roles through their personalized invitations.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 6. COUPLE'S PHOTO GALLERY -->
    <section v-if="vis.gallery && galleryPhotos.length > 0" id="gallery" class="relative">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Captured Moments
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Couple’s Photo Gallery
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
          <button
            v-for="(photo, idx) in galleryPhotos"
            :key="photo.id"
            type="button"
            class="polaroid-card group relative rounded-sm p-3 pb-10 text-left focus:outline-none focus:ring-2 focus:ring-champagne"
            :style="{
              transform: `rotate(${photo.rotation_deg || (idx % 2 === 0 ? -2 : 2)}deg)`
            }"
            @click="lightboxImage = photo"
          >
            <div class="aspect-square overflow-hidden bg-champagne/25">
              <img
                :src="photo.image_url"
                :alt="photo.title || 'Mark and Desiree wedding gallery photo'"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
            </div>
            <p class="mt-3 text-center font-handwriting text-xl text-navy">
              {{ photo.caption || photo.title || 'Mark & Desiree' }}
            </p>
          </button>
        </div>
      </div>

      <!-- Lightbox Modal -->
      <Teleport to="body">
        <div
          v-if="lightboxImage"
          class="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/90 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          @click.self="lightboxImage = null"
        >
          <div class="relative max-w-2xl rounded-lg bg-ivory p-3 pb-8 shadow-2xl">
            <button
              type="button"
              class="absolute -right-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-rust text-ivory shadow-lg hover:bg-burnt-orange"
              aria-label="Close photo preview"
              @click="lightboxImage = null"
            >
              <X class="h-4 w-4" />
            </button>
            <img
              :src="lightboxImage.image_url"
              :alt="lightboxImage.title || 'Couple photograph'"
              class="max-h-[75vh] w-auto rounded-sm object-contain"
            />
            <p class="mt-3 text-center font-handwriting text-2xl text-navy">
              {{ lightboxImage.caption || lightboxImage.title || 'Mark & Desiree' }}
            </p>
          </div>
        </div>
      </Teleport>
    </section>

    <!-- 7. FREQUENTLY ASKED QUESTIONS -->
    <section v-if="vis.faqs && settings.faqs.length > 0" id="faqs" class="relative">
      <div class="mx-auto max-w-4xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Helpful Details
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Frequently Asked Questions
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-8 space-y-3">
          <div
            v-for="(faq, idx) in settings.faqs"
            :key="idx"
            class="paper-ivory overflow-hidden rounded-xl border border-champagne/80"
          >
            <button
              type="button"
              class="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-heading text-lg font-semibold text-navy transition hover:text-rust"
              :aria-expanded="openFaqIndex === idx"
              @click="toggleFaq(idx)"
            >
              <span>{{ faq.question }}</span>
              <ChevronDown
                class="h-5 w-5 shrink-0 text-burnt-orange transition-transform duration-200"
                :class="openFaqIndex === idx ? 'rotate-180' : ''"
              />
            </button>
            <div
              v-show="openFaqIndex === idx"
              class="border-t border-champagne/60 px-6 pb-5 pt-3 font-body text-sm leading-relaxed text-navy/85"
            >
              {{ faq.answer }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 8. GUEST MESSAGES / WISHES WALL -->
    <section v-if="vis.guest_messages" id="messages" class="relative">
      <div class="mx-auto max-w-5xl px-4 sm:px-6">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Warm Wishes &amp; Blessings
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Guest Messages
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div v-if="messages.length > 0" class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="(msg, idx) in messages"
            :key="msg.id"
            class="paper-ivory relative rounded-xl p-6 text-navy"
            :class="idx % 2 === 0 ? 'rotate-[0.6deg]' : '-rotate-[0.6deg]'"
          >
            <MessageSquareHeart class="h-5 w-5 text-burnt-orange/80" />
            <p class="mt-3 font-body text-sm italic leading-relaxed text-navy/90">
              “{{ msg.message }}”
            </p>
            <div class="mt-4 flex items-center justify-between border-t border-champagne/70 pt-3">
              <span class="font-handwriting text-xl text-rust">{{ msg.author_name }}</span>
              <span class="font-body text-[11px] text-navy/60">
                {{ formatMessageDate(msg.created_at) }}
              </span>
            </div>
          </article>
        </div>

        <div
          v-else
          class="mx-auto mt-8 max-w-xl rounded-2xl border border-champagne/30 bg-navy-deep/55 px-6 py-8 text-center"
        >
          <MessageSquareHeart class="mx-auto h-7 w-7 text-champagne/80" />
          <p class="mt-3 font-handwriting text-2xl text-champagne">
            Be the first to leave a wish for Mark &amp; Desiree
          </p>
          <p class="mt-1 font-body text-sm text-ivory/75">
            Personal messages submitted alongside your RSVP will appear on this keepsake wall.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
