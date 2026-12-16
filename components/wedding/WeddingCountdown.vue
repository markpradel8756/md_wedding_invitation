<script setup lang="ts">
import { Clock } from 'lucide-vue-next'
import type { WeddingSettings } from '~/types/wedding'
import { formatWeddingDate } from '~/composables/useWeddingSite'

const props = defineProps<{
  settings: WeddingSettings
}>()

const remaining = ref({
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  isPast: false
})

function computeTargetTimestamp(): number {
  const dateStr = props.settings.wedding_date || '2027-05-11'
  const timeStr =
    !props.settings.wedding_time_tba && props.settings.wedding_time
      ? props.settings.wedding_time.slice(0, 8)
      : '00:00:00'
  const normalizedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr
  // Asia/Manila is UTC+08:00 (no DST)
  const offset = props.settings.timezone === 'Asia/Manila' ? '+08:00' : 'Z'
  const parsed = Date.parse(`${dateStr}T${normalizedTime}${offset}`)
  return Number.isNaN(parsed) ? Date.parse('2027-05-11T00:00:00+08:00') : parsed
}

function tick() {
  const target = computeTargetTimestamp()
  const diff = target - Date.now()
  if (diff <= 0) {
    remaining.value = { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true }
    return
  }
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  remaining.value = { days, hours, minutes, seconds, isPast: false }
}

let timer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  tick()
  timer = setInterval(tick, 1000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

watch(
  () => [props.settings.wedding_date, props.settings.wedding_time, props.settings.wedding_time_tba],
  tick
)

const formattedDate = computed(() => formatWeddingDate(props.settings.wedding_date))
const formattedTime = computed(() => {
  if (props.settings.wedding_time_tba || !props.settings.wedding_time) {
    return 'Ceremony Time: To Be Announced'
  }
  const [hh, mm] = props.settings.wedding_time.split(':')
  const h = Number.parseInt(hh || '0', 10)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${mm || '00'} ${suffix}`
})

const units = computed(() => [
  { label: 'Days', value: String(remaining.value.days).padStart(2, '0') },
  { label: 'Hours', value: String(remaining.value.hours).padStart(2, '0') },
  { label: 'Minutes', value: String(remaining.value.minutes).padStart(2, '0') },
  { label: 'Seconds', value: String(remaining.value.seconds).padStart(2, '0') }
])
</script>

<template>
  <section id="countdown" class="relative py-12 sm:py-16">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 text-center sm:px-12 sm:py-14">
        <!-- Double Champagne Stationery Frame -->
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute inset-4 rounded-lg border border-champagne/45"
          aria-hidden="true"
        />

        <!-- Watercolor Corner Florals -->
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

        <div class="relative z-10">
          <p class="font-heading text-xs font-semibold uppercase tracking-[0.34em] text-rust">
            Counting Down the Moments
          </p>
          <h2 class="mt-2 font-heading text-3xl font-semibold text-navy sm:text-4xl">
            Until We Say “I Do”
          </h2>
          <p class="mt-1 font-handwriting text-2xl text-rust/90">
            {{ settings.wedding_day_label }}, {{ formattedDate }}
          </p>

          <WeddingBotanicalDivider tone="rust" class="my-3" />

          <!-- Countdown Grid -->
          <div
            v-if="!remaining.isPast"
            class="mx-auto mt-6 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5"
          >
            <div
              v-for="unit in units"
              :key="unit.label"
              class="rounded-xl border border-champagne bg-ivory-cream/85 px-3 py-5 shadow-sm"
            >
              <span
                class="block font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl"
              >
                {{ unit.value }}
              </span>
              <span
                class="mt-1.5 block font-heading text-xs font-semibold uppercase tracking-[0.26em] text-rust"
              >
                {{ unit.label }}
              </span>
            </div>
          </div>

          <div
            v-else
            class="mt-6 rounded-xl border border-champagne bg-champagne/25 px-6 py-5 font-script text-4xl text-navy"
          >
            Today Is Our Wedding Day!
          </div>

          <p
            class="mt-6 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-champagne/80 bg-ivory-warm/80 px-4 py-1.5 font-body text-xs text-navy/80"
          >
            <Clock class="h-3.5 w-3.5 text-burnt-orange" />
            <span>{{ formattedTime }}</span>
            <span class="text-champagne-dark">•</span>
            <span>{{ settings.timezone || 'Asia/Manila' }}</span>
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
