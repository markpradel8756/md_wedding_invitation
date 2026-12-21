<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
import type { WeddingSettings } from '~/types/wedding'
import { formatWeddingDate } from '~/composables/useWeddingSite'

const props = defineProps<{
  settings: WeddingSettings
  guestBanner?: string | null
}>()

const formattedDate = computed(() => formatWeddingDate(props.settings.wedding_date))
</script>

<template>
  <section
    id="invitation"
    class="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16"
  >
    <!-- Top Watercolor Floral Arrangement on Navy -->
    <img
      src="/images/floral-cluster-navy.jpg"
      alt=""
      aria-hidden="true"
      class="navy-floral-feather pointer-events-none absolute -top-10 left-1/2 w-[620px] max-w-[115vw] -translate-x-1/2 rotate-180 opacity-65"
    />

    <div class="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <!-- Top Calligraphic Masthead -->
      <header class="text-center">
        <div
          v-if="guestBanner"
          class="mb-4 inline-flex items-center gap-2 rounded-full border border-champagne/45 bg-navy-deep/70 px-5 py-1.5 font-heading text-xs uppercase tracking-[0.24em] text-champagne"
        >
          <Heart class="h-3.5 w-3.5 text-burnt-orange" />
          <span>{{ guestBanner }}</span>
        </div>

        <p class="font-heading text-xs uppercase tracking-[0.38em] text-champagne sm:text-sm">
          {{ settings.tagline || 'Together, Forever Begins.' }}
        </p>

        <h1
          class="mt-3 font-script text-6xl leading-[1.08] text-ivory drop-shadow-[0_6px_22px_rgba(8,16,30,0.6)] sm:text-7xl lg:text-8xl"
        >
          {{ settings.partner_one_name }}
          <span class="mx-1 text-5xl text-burnt-orange sm:mx-2 sm:text-6xl lg:text-7xl">&amp;</span>
          {{ settings.partner_two_name }}
        </h1>

        <WeddingBotanicalDivider tone="champagne" class="mt-2" />

        <p class="mx-auto mt-2 max-w-xl font-handwriting text-2xl text-champagne/95 sm:text-3xl">
          We joyfully invite you to celebrate the beginning of our forever
        </p>
      </header>

      <WeddingInvitationLetter :settings="settings" />
      <slot name="note" />

      <div class="mx-auto mt-12 grid max-w-3xl grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-16">
        <!-- Arched invitation card and envelope -->
        <div class="relative mx-auto w-full max-w-md">
          <!-- Open Burnt Orange Envelope Peeking Behind the Arched Card -->
          <div
            class="burnt-orange-paper pointer-events-none absolute -bottom-5 -left-3 -right-3 top-24 -rotate-2 overflow-hidden rounded-xl border border-champagne/25 sm:-left-5 sm:-right-5"
            aria-hidden="true"
          >
            <img
              src="/images/envelope-liner-floral.jpg"
              alt=""
              class="h-28 w-full object-cover opacity-90"
            />
            <div class="h-full w-full bg-gradient-to-b from-burnt-orange/85 to-rust" />
          </div>

          <!-- Arched Ivory Wedding Invitation Card -->
          <div
            class="paper-ivory arched-stationery relative z-10 overflow-hidden px-6 pb-9 pt-14 text-center sm:px-10 sm:pb-12 sm:pt-16"
          >
            <!-- Delicate Inner Arched Champagne Border -->
            <div
              class="arched-stationery pointer-events-none absolute inset-3 border border-champagne/90"
              aria-hidden="true"
            />

            <!-- Lush Watercolor Floral Corner Accents Blended Seamlessly -->
            <img
              src="/images/floral-corner-ivory.jpg"
              alt=""
              aria-hidden="true"
              class="watercolor-multiply absolute -left-3 -top-3 w-36 opacity-85 contrast-[1.06] saturate-[1.08] sm:w-44"
            />
            <img
              src="/images/floral-corner-ivory.jpg"
              alt=""
              aria-hidden="true"
              class="watercolor-multiply absolute -right-3 -top-3 w-36 -scale-x-100 opacity-85 contrast-[1.06] saturate-[1.08] sm:w-44"
            />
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

            <!-- Photorealistic Burnt Orange Satin Ribbon Bow Crown -->
            <div class="relative z-10 mx-auto -mt-4 mb-2 w-28 sm:w-32">
              <img
                src="/images/satin-ribbon-bow.jpg"
                alt="Burnt orange satin ribbon bow"
                class="watercolor-multiply mx-auto w-full"
              />
            </div>

            <!-- Save the Date Stationery Copy -->
            <div class="relative z-10">
              <p class="font-heading text-xs font-semibold uppercase tracking-[0.34em] text-rust">
                Save the Date
              </p>

              <p class="mt-2 font-script text-5xl text-navy sm:text-6xl">
                {{ settings.partner_one_name }}
                <span class="text-4xl text-burnt-orange">&amp;</span>
                {{ settings.partner_two_name }}
              </p>

              <WeddingBotanicalDivider tone="rust" class="my-2" />

              <div class="mt-2 inline-block border-y border-champagne px-6 py-3">
                <p class="font-display text-2xl font-semibold tracking-wide text-navy sm:text-3xl">
                  {{ formattedDate }}
                </p>
                <p class="mt-1 font-heading text-sm font-semibold uppercase tracking-[0.28em] text-rust">
                  {{ settings.wedding_day_label || 'Tuesday' }}
                </p>
              </div>

              <!-- Quick Action CTA to RSVP -->
              <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
                <a v-if="settings.section_visibility.rsvp" href="#rsvp" class="btn-rust">
                  Confirm Attendance
                </a>
                <a
                  href="#countdown"
                  class="inline-flex items-center justify-center rounded-full border border-navy/25 bg-ivory/70 px-5 py-3 font-heading text-sm font-semibold tracking-wide text-navy transition hover:border-rust hover:text-rust"
                >
                  View Details
                </a>
              </div>
            </div>
          </div>

          <!-- Mini Wax Seal Badge Perched on Corner of Envelope -->
          <div
            class="pointer-events-none absolute -bottom-7 right-4 z-20 h-16 w-16 overflow-hidden rounded-full border-2 border-champagne/90 shadow-wax sm:h-20 sm:w-20"
            aria-hidden="true"
          >
            <img
              src="/images/wax-seal-md.jpg"
              alt=""
              class="h-full w-full scale-[1.42] object-cover"
            />
          </div>
        </div>

        <!-- RIGHT COLUMN: Decorative Save the Date Mini Card + Interactive Vinyl Record -->
        <div class="flex flex-col items-center gap-8">
          <!-- Interactive Vinyl Record Music Player -->
          <WeddingVinylMusicPlayer
            :audio-url="settings.background_music_url"
            :track-title="settings.background_music_title"
            :track-artist="settings.background_music_artist"
          />

          <!-- Vintage Mini Save-the-Date Keepsake Ticket -->
          <div
            class="paper-champagne relative w-full max-w-[260px] rotate-2 rounded-xl border border-ivory/60 px-5 py-4 text-center transition hover:rotate-0"
          >
            <span
              class="washi-tape absolute -top-2.5 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-3"
              aria-hidden="true"
            />
            <p class="font-heading text-[10px] font-bold uppercase tracking-[0.3em] text-rust">
              Keepsake Note
            </p>
            <p class="mt-1 font-display text-lg font-semibold text-navy">
              05 • 11 • 2027
            </p>
            <p class="mt-1 font-handwriting text-xl text-navy/90">
              Save our special Tuesday!
            </p>
            <p class="mt-1 font-body text-[11px] text-navy/75">
              Timezone: {{ settings.timezone || 'Asia/Manila' }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Watercolor Floral Swag on Navy -->
    <div class="relative z-10 mx-auto mt-10 flex max-w-2xl justify-center px-4">
      <img
        src="/images/floral-cluster-navy.jpg"
        alt=""
        aria-hidden="true"
        class="navy-floral-feather w-full max-w-lg opacity-90"
      />
    </div>
  </section>
</template>
