<script setup lang="ts">
import {
  CalendarClock,
  ChevronDown,
  MessageSquareHeart,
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
  entourage: PublicEntourageEntry[]
  messages: PublicGuestMessage[]
}>()

const vis = computed(() => props.settings.section_visibility)

const programEvents = computed(() => props.events.filter((e) => e.event_type === 'program'))

const galleryPhotos = computed(() => props.gallery.filter(img => img.category === 'gallery'))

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
  <div v-if="vis.wedding_program" class="py-6 [&>section]:scroll-mt-20">
    <!-- WEDDING PROGRAM TIMELINE -->
    <section id="program" class="relative">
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
  </div>

  <WeddingEntourage v-if="vis.entourage" :entries="entourage" />

  <div class="space-y-16 py-6 sm:space-y-24 [&>section]:scroll-mt-20">
    <!-- COUPLE'S PHOTO GALLERY -->
    <section v-if="vis.gallery && galleryPhotos.length > 0" id="gallery" class="relative overflow-x-clip">
      <div class="mx-auto max-w-5xl px-8 sm:px-10">
        <div class="text-center">
          <p class="font-heading text-xs uppercase tracking-[0.34em] text-champagne">
            Captured Moments
          </p>
          <h2 class="mt-2 font-script text-5xl text-ivory sm:text-6xl">
            Couple’s Photo Gallery
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-14 grid grid-cols-1 gap-12 sm:grid-cols-2 sm:gap-14 lg:grid-cols-3">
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
            <!-- Watercolor Floral Corner Accents on Every Photo (living breeze sway, never flips on hover) -->
            <div
              aria-hidden="true"
              class="pointer-events-none absolute z-20 select-none"
              :class="
                idx % 2 === 0
                  ? '-left-9 -top-9 w-36 sm:-left-11 sm:-top-11 sm:w-44'
                  : '-right-9 -top-9 w-36 -scale-x-100 sm:-right-11 sm:-top-11 sm:w-44'
              "
            >
              <img
                src="/images/floral-corner-transparent.png"
                alt=""
                class="animate-floral-live w-full drop-shadow-[0_6px_12px_rgba(8,16,30,0.45)]"
                :style="{ animationDelay: `${(idx % 4) * -1.3}s` }"
              />
            </div>
            <div
              aria-hidden="true"
              class="pointer-events-none absolute z-20 select-none"
              :class="
                idx % 2 === 0
                  ? '-bottom-8 -right-8 w-32 rotate-180 sm:-bottom-9 sm:-right-9 sm:w-36'
                  : '-bottom-8 -left-8 w-32 -scale-y-100 sm:-bottom-9 sm:-left-9 sm:w-36'
              "
            >
              <img
                src="/images/floral-corner-transparent.png"
                alt=""
                class="animate-floral-live-alt w-full drop-shadow-[0_6px_12px_rgba(8,16,30,0.45)]"
                :style="{ animationDelay: `${(idx % 4) * -1.7 - 0.8}s` }"
              />
            </div>

            <div class="relative z-10 aspect-square overflow-hidden bg-champagne/25">
              <img
                :src="photo.image_url"
                :alt="photo.title || 'Mark and Desiree wedding gallery photo'"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
            </div>
            <p class="relative z-10 mt-3 text-center font-handwriting text-xl text-navy">
              {{ photo.caption || photo.title || 'Mark & Desiree' }}
            </p>
          </button>
        </div>
      </div>

      <!-- Lightbox Modal -->
      <Teleport to="body">
        <div
          v-if="lightboxImage"
          class="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/90 p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          @click.self="lightboxImage = null"
        >
          <div class="relative max-w-2xl rounded-lg bg-ivory p-3 pb-8 shadow-2xl">
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -left-10 -top-10 z-20 w-36 select-none sm:-left-12 sm:-top-12 sm:w-48"
            >
              <img
                src="/images/floral-corner-transparent.png"
                alt=""
                class="animate-floral-live w-full drop-shadow-[0_6px_14px_rgba(8,16,30,0.5)]"
              />
            </div>
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -bottom-10 -right-10 z-20 w-32 rotate-180 select-none sm:-bottom-12 sm:-right-12 sm:w-44"
            >
              <img
                src="/images/floral-corner-transparent.png"
                alt=""
                class="animate-floral-live-alt w-full drop-shadow-[0_6px_14px_rgba(8,16,30,0.5)]"
              />
            </div>
            <button
              type="button"
              class="absolute -right-3 -top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-rust text-ivory shadow-lg hover:bg-burnt-orange"
              aria-label="Close photo preview"
              @click="lightboxImage = null"
            >
              <X class="h-4 w-4" />
            </button>
            <img
              :src="lightboxImage.image_url"
              :alt="lightboxImage.title || 'Couple photograph'"
              class="relative z-10 max-h-[75vh] w-auto rounded-sm object-contain"
            />
            <p class="relative z-10 mt-3 text-center font-handwriting text-2xl text-navy">
              {{ lightboxImage.caption || lightboxImage.title || 'Mark & Desiree' }}
            </p>
          </div>
        </div>
      </Teleport>
    </section>

    <!-- OUR LOVE STORY -->
    <section v-if="vis.love_story && settings.love_story.length > 0" id="love-story" class="relative overflow-x-clip">
      <div class="mx-auto max-w-5xl px-6 sm:px-8">
        <div class="text-center">
          <h2 class="font-script text-5xl text-ivory sm:text-6xl">
            Our Love Story
          </h2>
          <WeddingBotanicalDivider tone="champagne" class="mt-2" />
        </div>

        <div class="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          <article
            v-for="(chapter, idx) in settings.love_story"
            :key="idx"
            class="polaroid-card relative flex flex-col rounded-md p-3.5 pb-7 text-navy"
            :class="idx % 2 === 0 ? '-rotate-1 hover:rotate-0' : 'rotate-1 hover:rotate-0'"
          >
            <span
              class="washi-tape absolute -top-2.5 left-1/2 z-20 h-5 w-16 -translate-x-1/2"
              aria-hidden="true"
            />
            <!-- Watercolor Floral Corner Accents on Every Story Picture -->
            <template v-if="chapter.image_url">
              <div
                aria-hidden="true"
                class="pointer-events-none absolute z-20 select-none"
                :class="
                  idx % 2 === 0
                    ? '-left-6 -top-6 w-24 sm:-left-7 sm:-top-7 sm:w-28'
                    : '-right-6 -top-6 w-24 -scale-x-100 sm:-right-7 sm:-top-7 sm:w-28'
                "
              >
                <img
                  src="/images/floral-corner-transparent.png"
                  alt=""
                  class="animate-floral-live w-full drop-shadow-[0_6px_12px_rgba(8,16,30,0.45)]"
                  :style="{ animationDelay: `${(idx % 3) * -1.4}s` }"
                />
              </div>
              <div
                aria-hidden="true"
                class="pointer-events-none absolute z-20 select-none"
                :class="
                  idx % 2 === 0
                    ? '-bottom-5 -right-5 w-20 rotate-180 sm:-bottom-6 sm:-right-6 sm:w-24'
                    : '-bottom-5 -left-5 w-20 -scale-y-100 sm:-bottom-6 sm:-left-6 sm:w-24'
                "
              >
                <img
                  src="/images/floral-corner-transparent.png"
                  alt=""
                  class="animate-floral-live-alt w-full drop-shadow-[0_6px_12px_rgba(8,16,30,0.45)]"
                  :style="{ animationDelay: `${(idx % 3) * -1.8 - 0.9}s` }"
                />
              </div>
            </template>
            <div v-if="chapter.image_url" class="relative z-10 aspect-square overflow-hidden bg-champagne/25">
              <img
                :src="chapter.image_url"
                :alt="chapter.title"
                class="h-full w-full object-cover transition duration-500 hover:scale-105"
              />
            </div>
            <div class="relative z-10 mt-4 flex flex-1 flex-col text-center">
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
  </div>

  <WeddingCountdown :settings="settings" />
  <WeddingColorPaletteSection v-if="vis.dress_code" :dress-code="settings.dress_code" show-dress-code />
  <WeddingMonetaryGiftSection
    v-if="vis.monetary_gift"
    :gift="settings.monetary_gift"
    :couple-names="`${settings.partner_one_name} & ${settings.partner_two_name}`"
  />

  <div class="space-y-16 py-6 sm:space-y-24 [&>section]:scroll-mt-20">
    <!-- FREQUENTLY ASKED QUESTIONS -->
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

    <!-- GUEST MESSAGES / WISHES WALL -->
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
