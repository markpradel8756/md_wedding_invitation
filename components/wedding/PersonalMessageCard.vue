<script setup lang="ts">
import { Heart } from 'lucide-vue-next'
import type { VerifiedInvitationPayload } from '~/types/wedding'

const props = defineProps<{
  invitation: VerifiedInvitationPayload
}>()

const messageParagraphs = computed(() => {
  const raw = props.invitation.personal_message || ''
  return raw
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
})
</script>

<template>
  <section
    v-if="invitation.show_personal_message && messageParagraphs.length > 0"
    id="personal-invitation"
    class="relative py-12 sm:py-16"
  >
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <!-- Vintage Champagne Scalloped Personal Note Card (shown when a custom personal note is set) -->
      <div class="relative mx-auto max-w-3xl px-2">
        <div
          class="paper-champagne scalloped-card relative overflow-hidden px-6 py-10 sm:px-12 sm:py-14"
        >
          <div
            class="pointer-events-none absolute inset-3.5 rounded-xl border border-navy/20"
            aria-hidden="true"
          />

          <img
            src="/images/floral-corner-ivory.jpg"
            alt=""
            aria-hidden="true"
            class="watercolor-multiply absolute -left-3 -top-3 w-28 opacity-75 sm:w-36"
          />
          <img
            src="/images/floral-corner-ivory.jpg"
            alt=""
            aria-hidden="true"
            class="watercolor-multiply absolute -bottom-3 -right-3 w-28 rotate-180 opacity-75 sm:w-36"
          />

          <div class="relative z-10 mx-auto max-w-2xl">
            <div class="text-center">
              <p class="font-heading text-xs font-bold uppercase tracking-[0.3em] text-rust">
                A Personal Note For {{ invitation.group.group_name }}
              </p>
              <h3 class="mt-1 font-handwriting text-3xl text-navy sm:text-4xl">
                With All Our Love &amp; Gratitude
              </h3>
              <WeddingBotanicalDivider tone="navy" class="my-3" />
            </div>

            <div class="mt-4 space-y-4 font-body text-sm leading-relaxed text-navy/95 sm:text-base sm:leading-8">
              <p
                v-for="(paragraph, idx) in messageParagraphs"
                :key="idx"
                :class="
                  idx === messageParagraphs.length - 1
                    ? 'pt-2 text-right font-script text-3xl text-navy sm:text-4xl'
                    : ''
                "
              >
                {{ paragraph }}
              </p>
            </div>

            <div class="mt-6 flex justify-center">
              <Heart class="h-5 w-5 text-rust/80" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
