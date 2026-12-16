<script setup lang="ts">
import { Heart, Sparkles } from 'lucide-vue-next'
import type { VerifiedInvitationPayload } from '~/types/wedding'

const props = defineProps<{
  invitation: VerifiedInvitationPayload
}>()

const entourageGuests = computed(() =>
  props.invitation.guests.filter((g) => Boolean(g.role_assignment?.is_entourage))
)

const primaryEntourageRole = computed(() => entourageGuests.value[0]?.role_assignment || null)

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
    v-if="primaryEntourageRole || invitation.show_personal_message"
    id="personal-invitation"
    class="relative py-12 sm:py-16"
  >
    <div class="mx-auto max-w-4xl space-y-10 px-4 sm:px-6">
      <!-- 1. Personalized Wedding Entourage Role Invitation Card -->
      <div
        v-if="primaryEntourageRole"
        class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-10 text-center sm:px-12 sm:py-14"
      >
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -right-2 -top-2 w-28 -scale-x-100 opacity-80 sm:w-40"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-2 -left-2 w-28 -scale-y-100 opacity-80 sm:w-40"
        />

        <div class="relative z-10 mx-auto max-w-2xl">
          <span
            class="inline-flex items-center gap-1.5 rounded-full border border-burnt-orange/35 bg-burnt-orange/10 px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.26em] text-rust"
          >
            <Sparkles class="h-3.5 w-3.5 text-burnt-orange" />
            <span>{{ primaryEntourageRole.invitation_heading || 'A Special Role For You' }}</span>
          </span>

          <h2 class="mt-4 font-script text-4xl text-navy sm:text-5xl">
            Dear {{ invitation.group.group_name }},
          </h2>

          <div class="mt-3 flex flex-wrap items-center justify-center gap-2">
            <span
              v-for="member in entourageGuests"
              :key="member.id"
              class="rounded-full bg-navy px-4 py-1 font-heading text-xs font-semibold uppercase tracking-[0.18em] text-champagne"
            >
              {{ member.full_name }} • {{ member.role_assignment?.display_role_title }}
            </span>
          </div>

          <WeddingBotanicalDivider tone="rust" class="my-4" />

          <p class="font-body text-base leading-relaxed text-navy/90 sm:text-lg">
            “{{ primaryEntourageRole.invitation_message }}”
          </p>

          <p
            v-if="primaryEntourageRole.role_question"
            class="mt-6 font-handwriting text-3xl text-rust sm:text-4xl"
          >
            {{ primaryEntourageRole.role_question }}
          </p>

          <div class="mt-7">
            <a href="#rsvp" class="btn-rust">
              Respond to Your Role &amp; RSVP
            </a>
          </div>
        </div>
      </div>

      <!-- 2. Vintage Champagne Scalloped Personal Invitation Note Card -->
      <div
        v-if="invitation.show_personal_message && messageParagraphs.length > 0"
        class="relative mx-auto max-w-3xl px-2"
      >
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
                A Personal Note From Us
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
