<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import { useWeddingSite } from '~/composables/useWeddingSite'

const router = useRouter()
const { data: site } = await useWeddingSite()
const settings = computed(() => site.value.settings)

if (!settings.value.section_visibility.entourage) {
  await navigateTo('/', { replace: true })
}

useHead(() => ({
  title: `Wedding Entourage & Assignments | ${settings.value.website_title}`
}))

function backToInvitation() {
  // Return to the guest's original invitation without putting its code in this URL.
  const previous = window.history.state?.back
  if (typeof previous === 'string' && /^\/(?:invite\/[^/?#]+)?(?:[?#]|$)/.test(previous)) {
    router.back()
  } else {
    navigateTo('/')
  }
}
</script>

<template>
  <div class="scrapbook-canvas min-h-screen text-ivory">
    <header class="border-b border-champagne/20 bg-navy/90">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div class="flex items-center gap-2">
          <span class="font-display text-lg tracking-widest text-champagne">M&amp;D</span>
          <span class="hidden h-4 w-px bg-champagne/35 sm:inline-block" />
          <span class="hidden font-script text-2xl sm:inline-block">
            {{ settings.partner_one_name }} &amp; {{ settings.partner_two_name }}
          </span>
        </div>
        <a
          href="/"
          class="inline-flex items-center gap-2 font-heading text-sm font-medium uppercase tracking-[0.18em] text-ivory/85 transition hover:text-champagne"
          @click.prevent="backToInvitation"
        >
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          Back to invitation
        </a>
      </div>
    </header>
    <main>
      <WeddingEntourage v-if="settings.section_visibility.entourage" :entries="site.entourage" />
    </main>
  </div>
</template>
