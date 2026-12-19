<script setup lang="ts">
import { Heart, Lock } from 'lucide-vue-next'
import { formatWeddingDate, useWeddingSite } from '~/composables/useWeddingSite'

const { data: site, refresh: refreshSite } = await useWeddingSite()

const settings = computed(() => site.value.settings)

useHead(() => ({
  title: settings.value.website_title || 'Mark & Desiree Wedding',
  meta: [
    {
      name: 'description',
      content: `${settings.value.website_title} — ${settings.value.wedding_day_label}, ${formatWeddingDate(settings.value.wedding_date)}. ${settings.value.tagline}`
    }
  ]
}))
</script>

<template>
  <div class="scrapbook-canvas min-h-screen text-ivory">
    <!-- Interactive M&D Loader & Burnt Orange Wax-Seal Envelope Opening -->
    <WeddingOpeningExperience
      :partner-one="settings.partner_one_name"
      :partner-two="settings.partner_two_name"
      :wedding-date-label="formatWeddingDate(settings.wedding_date)"
    />

    <!-- Sticky Scrapbook Navigation -->
    <WeddingSiteNavigation
      :visibility="settings.section_visibility"
      :couple-label="`${settings.partner_one_name} & ${settings.partner_two_name}`"
    />

    <WeddingInvitationContent :site="site" @submitted="refreshSite()" />

    <!-- Romantic Vintage Scrapbook Footer -->
    <footer class="relative overflow-hidden border-t border-champagne/20 bg-navy-deep/80 py-14 text-center">
      <div class="mx-auto max-w-4xl px-4">
        <div class="mx-auto mb-5 h-16 w-16 overflow-hidden rounded-full border-2 border-champagne/70 shadow-wax">
          <img
            src="/images/wax-seal-md.jpg"
            alt="M&D Monogram Wax Seal"
            class="h-full w-full scale-[1.42] object-cover"
          />
        </div>

        <p class="font-script text-4xl text-ivory sm:text-5xl">
          {{ settings.partner_one_name }} &amp; {{ settings.partner_two_name }}
        </p>
        <p class="mt-2 font-heading text-xs uppercase tracking-[0.34em] text-champagne">
          {{ settings.wedding_day_label }} • {{ formatWeddingDate(settings.wedding_date) }}
        </p>
        <p class="mt-1 font-handwriting text-2xl text-burnt-orange-light">
          {{ settings.tagline || 'Together, Forever Begins.' }}
        </p>
        <p class="mt-2 font-heading text-xs font-semibold tracking-[0.24em] text-champagne/90">
          #TheRightMarkForDesiree
        </p>

        <div class="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-champagne/65">
          <span class="inline-flex items-center gap-1">
            Crafted with <Heart class="h-3.5 w-3.5 text-burnt-orange" /> for Mark &amp; Desiree
          </span>
          <span>•</span>
          <NuxtLink
            to="/admin"
            class="inline-flex items-center gap-1 transition hover:text-champagne"
          >
            <Lock class="h-3 w-3" />
            <span>Admin Dashboard</span>
          </NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
