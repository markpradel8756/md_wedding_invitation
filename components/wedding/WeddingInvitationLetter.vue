<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
import type { WeddingSettings } from '~/types/wedding'
import { formatWeddingDate } from '~/composables/useWeddingSite'

const props = defineProps<{
  settings: WeddingSettings
}>()

const coupleNames = computed(
  () => `${props.settings.partner_one_name} & ${props.settings.partner_two_name}`
)
const formattedFullDate = computed(
  () => `${props.settings.wedding_day_label || 'Tuesday'}, ${formatWeddingDate(props.settings.wedding_date)}`
)
</script>

<template>
  <section id="invitation-letter" class="relative py-10 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="relative">
        <!-- Subtle tilted champagne stationery mat behind the main letter -->
        <div
          class="pointer-events-none absolute inset-0 -rotate-1 rounded-2xl border border-champagne/45 bg-champagne/20"
          aria-hidden="true"
        />

        <!-- Main Vintage Ivory Invitation Letter -->
        <article
          class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 text-center sm:px-14 sm:py-16"
        >
          <!-- Double delicate champagne stationery frame -->
          <div
            class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
            aria-hidden="true"
          />
          <div
            class="pointer-events-none absolute inset-4 rounded-lg border border-champagne/45"
            aria-hidden="true"
          />

          <!-- Seamless Watercolor Corner Roses -->
          <img
            src="/images/floral-corner-ivory.jpg"
            alt=""
            aria-hidden="true"
            class="watercolor-multiply absolute -left-2 -top-2 w-28 opacity-80 sm:w-40"
          />
          <img
            src="/images/floral-corner-ivory.jpg"
            alt=""
            aria-hidden="true"
            class="watercolor-multiply absolute -bottom-2 -right-2 w-28 rotate-180 opacity-80 sm:w-40"
          />

          <div class="relative z-10 mx-auto max-w-2xl">
            <!-- Opening Epigraph -->
            <p class="font-heading text-xs font-bold uppercase tracking-[0.34em] text-rust">
              Our Invitation to You
            </p>
            <p class="mt-3 font-heading text-2xl italic font-medium text-navy sm:text-3xl">
              Two hearts, one love, one lifetime.
            </p>

            <p class="mt-4 font-body text-sm leading-relaxed text-navy/90 sm:text-base sm:leading-8">
              With boundless joy and grateful hearts,<br class="hidden sm:inline" />
              we warmly invite you to gather with us<br class="hidden sm:inline" />
              as we promise our lives to one another in marriage.
            </p>

            <!-- Calligraphic Names + Official Hashtag -->
            <div class="mt-6">
              <h2 class="font-script text-5xl text-navy sm:text-6xl">
                {{ coupleNames }}
              </h2>
              <p
                class="mt-2 inline-flex items-center gap-1.5 rounded-full border border-champagne-dark/80 bg-champagne/30 px-4 py-1 font-heading text-xs font-bold tracking-[0.18em] text-rust sm:text-sm"
              >
                <Heart class="h-3.5 w-3.5 text-burnt-orange" />
                <span>#TheRightMarkForDesiree</span>
              </p>
            </div>

            <WeddingBotanicalDivider tone="rust" class="my-6" />

            <!-- Heartfelt Body Paragraph -->
            <div class="space-y-4 font-body text-sm leading-relaxed text-navy/90 sm:text-base sm:leading-8">
              <p>
                Every love story is made richer, deeper, and more meaningful by the family and friends who walk beside it.
                Through every season that led us to this moment, your friendship, support, and love have been a blessing to us both.
                Having you present on our wedding day—to witness our promises, share in our laughter, lift us in prayer, and bless our union—would make our celebration truly complete and unforgettable.
              </p>
            </div>

            <!-- Featured Date Plaque -->
            <div class="my-8 inline-block border-y border-champagne-dark px-8 py-3">
              <p class="font-display text-xl font-semibold tracking-wide text-navy sm:text-2xl">
                {{ formattedFullDate }}
              </p>
            </div>

            <!-- Gentle Out-of-Town Courtesy Note -->
            <div class="mx-auto max-w-xl rounded-xl border border-champagne-dark/70 bg-champagne/25 px-5 py-4">
              <p class="font-body text-xs leading-relaxed text-navy/85 sm:text-sm">
                Kindly note that this is an out-of-town wedding, and we humbly ask for your understanding that transportation and accommodation will be at your own expense.
              </p>
            </div>

            <!-- Warm Closing Signature -->
            <p class="mt-7 font-handwriting text-2xl text-rust sm:text-3xl">
              We cannot wait to celebrate this special day with you!
            </p>

            <div class="mt-4">
              <p class="font-heading text-xs uppercase tracking-[0.26em] text-navy/70">
                Always,
              </p>
              <p class="mt-1 font-script text-4xl text-navy sm:text-5xl">
                {{ coupleNames }}
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
