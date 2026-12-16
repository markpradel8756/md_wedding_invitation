<script setup lang="ts">
import { Lock, Menu, X } from 'lucide-vue-next'
import type { SectionVisibility } from '~/types/wedding'

const props = defineProps<{
  visibility: SectionVisibility
  coupleLabel?: string
}>()

const mobileOpen = ref(false)

const navLinks = computed(() => {
  const items: Array<{ label: string; href: string }> = [
    { label: 'Invitation', href: '#invitation' },
    { label: 'Countdown', href: '#countdown' },
    { label: 'Palette', href: '#color-palette' }
  ]
  if (props.visibility.love_story) items.push({ label: 'Story', href: '#love-story' })
  if (props.visibility.ceremony_details || props.visibility.reception_details) {
    items.push({ label: 'Details', href: '#details' })
  }
  if (props.visibility.gallery) items.push({ label: 'Gallery', href: '#gallery' })
  if (props.visibility.faqs) items.push({ label: 'FAQs', href: '#faqs' })
  if (props.visibility.rsvp) items.push({ label: 'RSVP', href: '#rsvp' })
  return items
})
</script>

<template>
  <nav
    class="sticky top-0 z-40 border-b border-champagne/20 bg-navy/90 backdrop-blur-md"
    aria-label="Primary wedding navigation"
  >
    <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
      <a href="#invitation" class="flex items-center gap-2 focus:outline-none">
        <span class="font-display text-lg tracking-widest text-champagne">M&amp;D</span>
        <span class="hidden h-4 w-px bg-champagne/35 sm:inline-block" />
        <span class="hidden font-script text-2xl text-ivory sm:inline-block">
          {{ coupleLabel || 'Mark & Desiree' }}
        </span>
      </a>

      <!-- Desktop Links -->
      <div class="hidden items-center gap-6 md:flex">
        <a
          v-for="link in navLinks"
          :key="link.href"
          :href="link.href"
          class="font-heading text-sm font-medium uppercase tracking-[0.18em] text-ivory/85 transition hover:text-champagne"
        >
          {{ link.label }}
        </a>

        <a
          href="#rsvp"
          class="rounded-full bg-burnt-orange px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-[0.2em] text-ivory transition hover:bg-rust"
        >
          RSVP
        </a>

        <NuxtLink
          to="/admin"
          class="inline-flex items-center gap-1 text-xs text-champagne/70 transition hover:text-champagne"
          title="Administrator Dashboard"
        >
          <Lock class="h-3.5 w-3.5" />
          <span class="sr-only">Admin</span>
        </NuxtLink>
      </div>

      <!-- Mobile Menu Toggle -->
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-full border border-champagne/35 text-champagne md:hidden"
        :aria-label="mobileOpen ? 'Close menu' : 'Open menu'"
        @click="mobileOpen = !mobileOpen"
      >
        <X v-if="mobileOpen" class="h-5 w-5" />
        <Menu v-else class="h-5 w-5" />
      </button>
    </div>

    <!-- Mobile Dropdown -->
    <div
      v-if="mobileOpen"
      class="border-t border-champagne/20 bg-navy-deep px-6 py-4 md:hidden"
    >
      <div class="flex flex-col gap-3">
        <a
          v-for="link in navLinks"
          :key="link.href"
          :href="link.href"
          class="font-heading text-base uppercase tracking-[0.18em] text-ivory/90"
          @click="mobileOpen = false"
        >
          {{ link.label }}
        </a>
        <NuxtLink
          to="/admin"
          class="mt-2 inline-flex items-center gap-2 border-t border-champagne/20 pt-3 font-heading text-xs uppercase tracking-[0.2em] text-champagne/80"
          @click="mobileOpen = false"
        >
          <Lock class="h-3.5 w-3.5" />
          <span>Couple Admin Dashboard</span>
        </NuxtLink>
      </div>
    </div>
  </nav>
</template>
