<script setup lang="ts">
import { gsap } from 'gsap'
import { Sparkles } from 'lucide-vue-next'
import { useWeddingMusic } from '~/composables/useWeddingMusic'

const props = withDefaults(
  defineProps<{
    partnerOne?: string
    partnerTwo?: string
    weddingDateLabel?: string
    guestGreeting?: string | null
    skipInitially?: boolean
  }>(),
  {
    partnerOne: 'Mark',
    partnerTwo: 'Desiree',
    weddingDateLabel: 'May 11, 2027',
    guestGreeting: null,
    skipInitially: false
  }
)

const emit = defineEmits<{
  (e: 'opened'): void
}>()

const phase = ref<'loading' | 'envelope' | 'opening' | 'done'>(
  props.skipInitially ? 'done' : 'loading'
)

const overlayEl = ref<HTMLElement | null>(null)
const headerEl = ref<HTMLElement | null>(null)
const ctaEl = ref<HTMLElement | null>(null)
const envelopeBodyEl = ref<HTMLElement | null>(null)
const waxSealEl = ref<HTMLElement | null>(null)
const sealRingEl = ref<HTMLElement | null>(null)
const flapEl = ref<HTMLElement | null>(null)
const cardEl = ref<HTMLElement | null>(null)
const pocketShadowEl = ref<HTMLElement | null>(null)

const prefersReducedMotion = ref(false)
const { startMusicOnUserGesture } = useWeddingMusic()
let activeTimeline: gsap.core.Timeline | null = null
let loadTimer: ReturnType<typeof setTimeout> | null = null

function unlockBodyScroll() {
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
}

function finishOpening() {
  phase.value = 'done'
  unlockBodyScroll()
  emit('opened')
}

onMounted(() => {
  if (props.skipInitially) {
    emit('opened')
    return
  }

  document.body.style.overflow = 'hidden'
  prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Stage 1: Personalized M&D monogram loader
  const loadDelay = prefersReducedMotion.value ? 300 : 1250
  loadTimer = setTimeout(() => {
    if (phase.value === 'loading') {
      phase.value = 'envelope'
    }
  }, loadDelay)
})

onBeforeUnmount(() => {
  if (loadTimer) clearTimeout(loadTimer)
  if (activeTimeline) activeTimeline.kill()
  unlockBodyScroll()
})

function openEnvelope() {
  if (phase.value !== 'envelope') return
  phase.value = 'opening'

  // Start wedding music synchronously inside the user's click gesture
  startMusicOnUserGesture()

  if (prefersReducedMotion.value) {
    finishOpening()
    return
  }

  // Ensure elements are mounted cleanly
  if (!flapEl.value || !cardEl.value || !waxSealEl.value || !envelopeBodyEl.value) {
    finishOpening()
    return
  }

  // Calculate responsive lift distance proportional to actual envelope height so the letter
  // completely clears the pocket top lip BEFORE switching z-index (zero pop on any screen size)
  const envHeight = envelopeBodyEl.value.getBoundingClientRect().height || 260
  const envShiftDownY = Math.round(envHeight * 0.42)
  const pullOutY = -Math.round(envHeight * 0.96)
  const presentY = -Math.round(envHeight * 0.08)

  gsap.set(flapEl.value, {
    transformOrigin: '50% 0%',
    transformPerspective: 1200,
    rotateX: 0,
    zIndex: 30
  })
  gsap.set(cardEl.value, { y: 0, scale: 0.96, zIndex: 12 })

  const tl = gsap.timeline({
    onComplete: () => finishOpening()
  })
  activeTimeline = tl

  // Beat 1: Fade out header prompt & CTA pill to clear headroom for the rising letter
  tl.to([headerEl.value, ctaEl.value], {
    opacity: 0,
    y: -14,
    duration: 0.35,
    ease: 'power2.out'
  }, 0)

  // Beat 2: Wax seal gently pulses with a soft champagne shimmer ring, then unseals downward
  if (sealRingEl.value) {
    tl.fromTo(
      sealRingEl.value,
      { scale: 0.9, opacity: 0.85 },
      { scale: 1.75, opacity: 0, duration: 0.55, ease: 'power2.out' },
      0.04
    )
  }

  tl.to(waxSealEl.value, {
    scale: 1.09,
    duration: 0.2,
    ease: 'power2.out'
  }, 0)
    .to(waxSealEl.value, {
      y: 18,
      scale: 0.72,
      opacity: 0,
      rotation: -12,
      duration: 0.36,
      ease: 'power2.in'
    }, 0.2)

  // Beat 3: Top burnt-orange flap smoothly hinges open in true 3D (0deg -> 180deg),
  // revealing the bespoke floral watercolor inner liner on its back face
  tl.to(flapEl.value, {
    rotateX: 180,
    transformPerspective: 1200,
    duration: 0.82,
    ease: 'power2.inOut'
  }, 0.34)

  // Halfway through flap opening (90deg), drop flap behind the letter (zIndex: 5)
  // so the rising ivory card slides cleanly IN FRONT of the open floral liner!
  tl.set(flapEl.value, { zIndex: 5 }, 0.75)

  // Softly fade the closed flap crease shadow as it opens
  if (pocketShadowEl.value) {
    tl.to(pocketShadowEl.value, {
      opacity: 0,
      duration: 0.4,
      ease: 'power1.out'
    }, 0.45)
  }

  // Gently lower the envelope body so the rising letter has ample headroom on mobile & desktop
  tl.to(envelopeBodyEl.value, {
    y: envShiftDownY,
    duration: 0.85,
    ease: 'power2.inOut'
  }, 0.48)

  // Beat 4: Ivory wedding invitation card glides smoothly ALL the way out of the pocket
  tl.to(cardEl.value, {
    y: pullOutY,
    scale: 1,
    duration: 0.82,
    ease: 'power3.out'
  }, 0.88)

  // Beat 5: Now 100% clear of the front pocket lip, seamlessly bring the letter in front (zIndex: 35)
  // and glide it gracefully down center-stage so the guest can read it clearly
  tl.set(cardEl.value, { zIndex: 35 }, 1.71)

  tl.to(cardEl.value, {
    y: presentY,
    scale: 1.08,
    boxShadow: '0 30px 65px -12px rgba(8, 16, 30, 0.72), 0 10px 24px -6px rgba(8, 16, 30, 0.45)',
    duration: 0.65,
    ease: 'power3.inOut'
  }, 1.72)

  // Beat 6: Brief romantic pause, then smoothly dissolve into the scrapbook website
  tl.to(cardEl.value, {
    y: presentY - 20,
    scale: 1.14,
    opacity: 0,
    duration: 0.48,
    ease: 'power2.in'
  }, 2.75)

  tl.to(envelopeBodyEl.value, {
    opacity: 0,
    scale: 0.96,
    duration: 0.45,
    ease: 'power2.in'
  }, 2.75)

  tl.to(overlayEl.value, {
    opacity: 0,
    duration: 0.48,
    ease: 'power2.out'
  }, 2.95)
}

function skipOpening() {
  if (activeTimeline) activeTimeline.kill()
  startMusicOnUserGesture()
  finishOpening()
}
</script>

<template>
  <div
    v-if="phase !== 'done'"
    ref="overlayEl"
    class="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-navy px-4 py-8 text-ivory"
    role="dialog"
    aria-modal="true"
    aria-label="Mark and Desiree Wedding Invitation Opening"
  >
    <!-- Soft navy scrapbook backdrop & subtle floral accents -->
    <div class="pointer-events-none absolute inset-0 scrapbook-canvas" />
    <img
      src="/images/floral-cluster-navy.jpg"
      alt=""
      aria-hidden="true"
      class="navy-floral-feather pointer-events-none absolute -top-10 left-1/2 w-[520px] max-w-[110vw] -translate-x-1/2 rotate-180 opacity-45"
    />
    <img
      src="/images/floral-cluster-navy.jpg"
      alt=""
      aria-hidden="true"
      class="navy-floral-feather pointer-events-none absolute -bottom-10 left-1/2 w-[560px] max-w-[115vw] -translate-x-1/2 opacity-55"
    />

    <!-- Skip Intro button -->
    <button
      type="button"
      class="absolute right-4 top-4 z-50 rounded-full border border-champagne/40 bg-navy-deep/75 px-4 py-1.5 font-heading text-xs uppercase tracking-[0.2em] text-champagne transition hover:border-champagne hover:text-ivory sm:right-6 sm:top-6"
      @click="skipOpening"
    >
      Skip Intro
    </button>

    <!-- STAGE 1: Personalized M&D Monogram Loading Animation -->
    <Transition
      enter-active-class="transition duration-500 ease-out"
      enter-from-class="opacity-0 scale-95"
      leave-active-class="transition duration-400 ease-in"
      leave-to-class="opacity-0 scale-105"
      mode="out-in"
    >
      <div
        v-if="phase === 'loading'"
        key="loader"
        class="relative z-10 flex flex-col items-center text-center"
      >
        <div class="relative flex h-36 w-36 items-center justify-center sm:h-44 sm:w-44">
          <svg
            class="absolute inset-0 h-full w-full animate-spin text-champagne/50"
            style="animation-duration: 18s"
            viewBox="0 0 160 160"
            fill="none"
          >
            <circle
              cx="80"
              cy="80"
              r="72"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="6 6"
            />
            <circle cx="80" cy="80" r="64" stroke="currentColor" stroke-width="0.8" opacity="0.55" />
          </svg>
          <div class="flex flex-col items-center">
            <span class="font-display text-4xl tracking-wider text-champagne sm:text-5xl">
              M<span class="font-script text-3xl text-burnt-orange sm:text-4xl">&amp;</span>D
            </span>
          </div>
        </div>

        <p class="mt-5 font-script text-3xl text-ivory sm:text-4xl">
          {{ partnerOne }} &amp; {{ partnerTwo }}
        </p>
        <p class="mt-2 font-heading text-xs uppercase tracking-[0.32em] text-champagne/90">
          Preparing your wedding invitation • {{ weddingDateLabel }}
        </p>

        <div class="mt-5 h-0.5 w-44 overflow-hidden rounded-full bg-champagne/20">
          <div class="loader-bar h-full w-full origin-left rounded-full bg-gradient-to-r from-burnt-orange via-champagne to-burnt-orange" />
        </div>
      </div>

      <!-- STAGE 2 & 3: Interactive 3D Burnt Orange Envelope with Two-Sided Floral Flap & Rising Letter -->
      <div
        v-else
        key="envelope"
        class="relative z-10 flex w-full max-w-md flex-col items-center text-center"
      >
        <!-- Invitation Heading (fades cleanly upward as envelope opens) -->
        <div ref="headerEl" class="mb-7 flex flex-col items-center">
          <p
            v-if="guestGreeting"
            class="mb-2 rounded-full border border-champagne/40 bg-navy-deep/65 px-4 py-1 font-heading text-xs uppercase tracking-[0.22em] text-champagne"
          >
            {{ guestGreeting }}
          </p>

          <h1 class="font-handwriting text-4xl text-champagne drop-shadow sm:text-5xl">
            You are invited!
          </h1>
          <p class="mt-1.5 font-heading text-xs tracking-[0.22em] text-ivory/85 uppercase sm:text-sm">
            Tap the wax seal to open your invitation
          </p>
        </div>

        <!-- 3D Envelope Stage (perspective directly on stage; overflow visible so open flap & rising letter never clip) -->
        <div
          ref="envelopeBodyEl"
          class="envelope-stage group relative w-full max-w-[340px] cursor-pointer select-none sm:max-w-[400px]"
          role="button"
          tabindex="0"
          :aria-disabled="phase === 'opening'"
          aria-label="Open Mark and Desiree's wedding invitation envelope"
          @click="openEnvelope"
          @keydown.enter.prevent="openEnvelope"
          @keydown.space.prevent="openEnvelope"
        >
          <div class="envelope-frame relative mx-auto aspect-[4/2.75] w-full">
            <!-- LAYER 1 (z-0): Envelope Back Wall & Bespoke Floral Watercolor Liner -->
            <div
              class="absolute inset-0 z-0 overflow-hidden rounded-lg bg-burnt-orange-dark shadow-envelope ring-1 ring-champagne/20"
            >
              <img
                src="/images/envelope-liner-floral.jpg"
                alt=""
                aria-hidden="true"
                class="h-full w-full object-cover opacity-95"
              />
              <!-- Subtle inner pocket shadow depth -->
              <div class="absolute inset-0 bg-gradient-to-b from-navy/15 via-transparent to-navy/35" />
            </div>

            <!-- LAYER 2 (z-12 -> z-35): Rising Ivory Wedding Invitation Letter -->
            <div
              ref="cardEl"
              class="paper-ivory absolute inset-x-4 bottom-2.5 top-3 z-[12] flex flex-col items-center justify-center overflow-hidden rounded-md border border-champagne px-5 py-4 text-center"
            >
              <!-- Delicate double inner stationery line -->
              <div class="pointer-events-none absolute inset-2 rounded border border-champagne/75" />
              <!-- Corner watercolor florals seamlessly multiplied onto ivory cotton paper -->
              <img
                src="/images/floral-corner-ivory.jpg"
                alt=""
                aria-hidden="true"
                class="watercolor-multiply absolute -left-2 -top-2 w-20 opacity-75 sm:w-24"
              />
              <img
                src="/images/floral-corner-ivory.jpg"
                alt=""
                aria-hidden="true"
                class="watercolor-multiply absolute -bottom-2 -right-2 w-20 rotate-180 opacity-75 sm:w-24"
              />

              <div class="relative z-10">
                <p class="font-heading text-[10px] font-bold uppercase tracking-[0.3em] text-rust">
                  Save the Date
                </p>
                <p class="mt-1 font-script text-3xl leading-tight text-navy sm:text-4xl">
                  {{ partnerOne }} <span class="text-2xl text-burnt-orange sm:text-3xl">&amp;</span> {{ partnerTwo }}
                </p>
                <div class="mx-auto my-2 h-px w-16 bg-champagne" />
                <p class="font-display text-xs font-semibold tracking-[0.22em] text-navy/90 uppercase">
                  {{ weddingDateLabel }}
                </p>
                <p class="mt-1 font-handwriting text-base text-rust">
                  Together, Forever Begins
                </p>
              </div>
            </div>

            <!-- LAYER 3 (z-20): Front Burnt Orange Envelope Pocket (Left, Right & Bottom Folds) -->
            <div class="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-lg">
              <!-- Left triangular fold -->
              <div
                class="absolute inset-0"
                style="
                  clip-path: polygon(0 0, 51% 54%, 0 100%);
                  background: linear-gradient(125deg, #c65d32 0%, #b14d25 100%);
                "
              />
              <!-- Right triangular fold -->
              <div
                class="absolute inset-0"
                style="
                  clip-path: polygon(100% 0, 49% 54%, 100% 100%);
                  background: linear-gradient(235deg, #cc6439 0%, #ab4a23 100%);
                "
              />
              <!-- Bottom pocket fold with realistic top paper crease highlight -->
              <svg
                class="absolute inset-0 h-full w-full"
                viewBox="0 0 400 275"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="envBottomGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#c96035" />
                    <stop offset="45%" stop-color="#b95128" />
                    <stop offset="100%" stop-color="#994a32" />
                  </linearGradient>
                </defs>
                <!-- Soft cast shadow under bottom flap -->
                <polygon points="0,275 200,122 400,275" fill="rgba(17,33,56,0.22)" />
                <!-- Main bottom fold -->
                <polygon points="0,275 200,128 400,275" fill="url(#envBottomGrad)" />
                <!-- Crisp folded paper edge highlight -->
                <polyline
                  points="0,275 200,128 400,275"
                  fill="none"
                  stroke="rgba(248,245,235,0.22)"
                  stroke-width="1.5"
                />
              </svg>

              <!-- Soft shadow cast by closed top flap onto pocket (fades as flap lifts) -->
              <div
                ref="pocketShadowEl"
                class="absolute inset-x-0 top-0 h-[62%]"
                style="
                  clip-path: polygon(0 0, 100% 0, 50% 100%);
                  background: linear-gradient(180deg, rgba(17, 33, 56, 0.08) 0%, rgba(17, 33, 56, 0.36) 100%);
                  transform: translateY(6px);
                "
              />
            </div>

            <!-- LAYER 4 (z-30 -> drops to z-5 at 90deg): Two-Sided 3D Hinged Top Flap -->
            <div
              ref="flapEl"
              class="envelope-flap pointer-events-none absolute inset-x-0 top-0 z-30 h-[58%]"
            >
              <!-- FRONT FACE (Visible while closed — Burnt Orange Outer Flap) -->
              <div class="envelope-flap-face envelope-flap-front">
                <svg
                  class="h-full w-full"
                  viewBox="0 0 400 160"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="envTopFlapGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#d46e43" />
                      <stop offset="55%" stop-color="#c65d32" />
                      <stop offset="100%" stop-color="#a84923" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,0 L400,0 L214,151 Q200,162 186,151 Z"
                    fill="url(#envTopFlapGrad)"
                  />
                  <path
                    d="M0,1 L186,151 Q200,161 214,151 L400,1"
                    fill="none"
                    stroke="rgba(248,245,235,0.24)"
                    stroke-width="1.5"
                  />
                </svg>
              </div>

              <!-- BACK FACE (Visible once opened past 90deg — Floral Watercolor Inner Liner!) -->
              <!-- Because back face is pre-rotated rotateX(180deg), local y=100% maps to the top hinge and y=0% maps to the open upward tip -->
              <div class="envelope-flap-face envelope-flap-back">
                <div
                  class="relative h-full w-full overflow-hidden"
                  style="clip-path: polygon(0 100%, 100% 100%, 50% 2%)"
                >
                  <!-- Outer burnt orange paper rim -->
                  <div class="absolute inset-0 bg-burnt-orange" />
                  <!-- Inset floral watercolor liner -->
                  <div
                    class="absolute inset-x-3 bottom-0 top-3 overflow-hidden"
                    style="clip-path: polygon(0 100%, 100% 100%, 50% 4%)"
                  >
                    <img
                      src="/images/envelope-liner-floral.jpg"
                      alt=""
                      aria-hidden="true"
                      class="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- LAYER 5 (z-40): Centered Champagne M&D Wax Seal (static positioning wrapper prevents GSAP offset jump!) -->
            <div class="pointer-events-none absolute left-1/2 top-[55%] z-40 -translate-x-1/2 -translate-y-1/2">
              <!-- Champagne pulse halo on click -->
              <span
                ref="sealRingEl"
                class="pointer-events-none absolute inset-0 rounded-full border-2 border-champagne opacity-0"
              />
              <!-- Animated Wax Seal disc -->
              <div
                ref="waxSealEl"
                class="relative h-20 w-20 overflow-hidden rounded-full border-2 border-champagne/85 shadow-wax transition-transform duration-300 group-hover:scale-105 sm:h-24 sm:w-24"
              >
                <img
                  src="/images/wax-seal-md.jpg"
                  alt="M&D Champagne Wax Seal"
                  class="h-full w-full scale-[1.42] object-cover"
                />
                <span
                  class="pointer-events-none absolute inset-0 rounded-full ring-2 ring-inset ring-ivory/30"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- CTA Pill (fades cleanly as envelope opens) -->
        <button
          ref="ctaEl"
          type="button"
          class="mt-7 inline-flex items-center gap-2 rounded-full border border-champagne/45 bg-navy-deep/70 px-6 py-2.5 font-heading text-xs uppercase tracking-[0.24em] text-champagne transition hover:border-champagne hover:bg-burnt-orange hover:text-ivory focus:outline-none focus:ring-2 focus:ring-champagne"
          :disabled="phase === 'opening'"
          @click="openEnvelope"
        >
          <Sparkles class="h-3.5 w-3.5" />
          <span>Open Invitation</span>
        </button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.envelope-frame {
  perspective: 1200px;
}

.envelope-flap {
  transform-style: preserve-3d;
  transform-origin: 50% 0%;
  will-change: transform;
}

.envelope-flap-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.envelope-flap-front {
  transform: rotateX(0deg);
}

.envelope-flap-back {
  transform: rotateX(180deg);
}

.loader-bar {
  animation: loaderFill 1.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes loaderFill {
  0% {
    transform: scaleX(0.06);
  }
  100% {
    transform: scaleX(1);
  }
}
</style>
