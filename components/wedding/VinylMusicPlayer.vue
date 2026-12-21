<script setup lang="ts">
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-vue-next'
import { useWeddingMusic } from '~/composables/useWeddingMusic'

const props = withDefaults(
  defineProps<{
    audioUrl?: string | null
    trackTitle?: string
    trackArtist?: string
  }>(),
  {
    audioUrl: null,
    trackTitle: 'Our Wedding Song',
    trackArtist: 'Mark & Desiree'
  }
)

const isPlaying = ref(false)
const isMuted = ref(false)
const volume = ref(0.65)
const audioEl = ref<HTMLAudioElement | null>(null)
const hasCustomAudio = computed(() => Boolean(props.audioUrl))
const { registerMusicStarter, unregisterMusicStarter } = useWeddingMusic()
const isPreview = useRoute().query.preview === '1'
const preferenceKey = 'wedding:music'

// A temporary pause while away must not change the listener's choice.
// Music stays strictly silent until the guest opens the letter or clicks Play.
let unlockedByUser = false
let wantsMusic: boolean | null = null
let playbackId = 0
let starting = false

function rememberMusic() {
  if (isPreview || wantsMusic === null) return
  try {
    localStorage.setItem(preferenceKey, JSON.stringify({
      playing: wantsMusic, muted: isMuted.value, volume: volume.value
    }))
  } catch {
    // Storage can be disabled. In-page resume still works.
  }
}

function restoreMusic() {
  if (isPreview) return
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) || 'null')
    if (Number.isFinite(saved?.volume) && saved.volume >= 0 && saved.volume <= 1) {
      volume.value = saved.volume
    }
  } catch {
    // Keep the normal envelope opening behavior without saved preferences.
  }
}

// Gentle built-in romantic harp/music-box Web Audio chord synthesizer fallback
// when an administrator hasn't uploaded an MP3 file yet.
let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null
let chimeTimer: ReturnType<typeof setInterval> | null = null
let chordStep = 0

const ROMANTIC_CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0] // G6
]

function playSynthArpeggio() {
  if (!audioCtx || !masterGain) return
  const notes = ROMANTIC_CHORDS[chordStep % ROMANTIC_CHORDS.length]
  chordStep++
  const now = audioCtx.currentTime

  notes.forEach((freq, idx) => {
    if (!audioCtx || !masterGain) return
    const osc = audioCtx.createOscillator()
    const noteGain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.28)

    noteGain.gain.setValueAtTime(0.0001, now + idx * 0.28)
    noteGain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.28 + 0.08)
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 2.4)

    osc.connect(noteGain)
    noteGain.connect(masterGain)
    osc.start(now + idx * 0.28)
    osc.stop(now + idx * 0.28 + 2.5)
  })
}

function unlockSynth() {
  // Web Audio can leave resume() pending until a user gesture.
  audioCtx?.resume().catch(() => {})
}

async function startSynth(id: number) {
  const Ctx = window.AudioContext || (window as any).webkitAudioContext
  if (!Ctx) return false
  if (!audioCtx) audioCtx = new Ctx()
  if (audioCtx.state !== 'running') {
    document.addEventListener('click', unlockSynth, { once: true })
    await audioCtx.resume()
  }
  if (id !== playbackId || audioCtx.state !== 'running') return false
  document.removeEventListener('click', unlockSynth)
  masterGain = audioCtx.createGain()
  masterGain.gain.value = isMuted.value ? 0 : volume.value * 0.55
  masterGain.connect(audioCtx.destination)
  playSynthArpeggio()
  chimeTimer = setInterval(playSynthArpeggio, 2600)
  return true
}

function stopSynth() {
  document.removeEventListener('click', unlockSynth)
  if (chimeTimer) {
    clearInterval(chimeTimer)
    chimeTimer = null
  }
  masterGain?.disconnect()
  masterGain = null
  audioCtx?.suspend().catch(() => {})
}

async function resumeMusic() {
  if (!unlockedByUser || !wantsMusic || document.hidden || isPlaying.value || starting) return
  const id = ++playbackId
  starting = true
  try {
    if (hasCustomAudio.value && audioEl.value) {
      applyVolume()
      await audioEl.value.play()
    } else if (!(await startSynth(id))) return
    if (id === playbackId) isPlaying.value = true
  } catch (error) {
    if (id === playbackId && error instanceof DOMException && error.name === 'NotAllowedError') {
      document.addEventListener('click', resumeMusic, { once: true })
    }
  } finally {
    if (id === playbackId) starting = false
  }
}

function openWithMusic() {
  unlockedByUser = true
  wantsMusic = true
  if (isMuted.value) {
    isMuted.value = false
  }
  if (volume.value <= 0) {
    volume.value = 0.65
  }
  starting = false
  rememberMusic()
  void resumeMusic()
}

function togglePlay() {
  unlockedByUser = true
  wantsMusic = !isPlaying.value
  rememberMusic()
  if (wantsMusic) void resumeMusic()
  else suspendMusic()
}

function suspendMusic() {
  // Ignore a late play() result if the page was hidden while loading.
  playbackId++
  starting = false
  document.removeEventListener('click', resumeMusic)
  audioEl.value?.pause()
  stopSynth()
  isPlaying.value = false
}

function toggleMute() {
  isMuted.value = !isMuted.value
  applyVolume()
  rememberMusic()
}

function applyVolume() {
  const effective = isMuted.value ? 0 : volume.value
  if (audioEl.value) {
    audioEl.value.muted = isMuted.value
    audioEl.value.volume = effective
  }
  if (masterGain && audioCtx) {
    masterGain.gain.setTargetAtTime(effective * 0.55, audioCtx.currentTime, 0.05)
  }
}

function changeVolume() {
  if (volume.value > 0 && isMuted.value) {
    isMuted.value = false
  }
  applyVolume()
  rememberMusic()
}

watch(
  () => props.audioUrl,
  () => {
    suspendMusic()
    void resumeMusic()
  },
  { flush: 'post' }
)

function handleVisibilityChange() {
  if (document.hidden) suspendMusic()
  else void resumeMusic()
}

onMounted(() => {
  restoreMusic()
  document.addEventListener('visibilitychange', handleVisibilityChange)
  window.addEventListener('pagehide', suspendMusic)
  window.addEventListener('pageshow', resumeMusic)
  registerMusicStarter(openWithMusic)
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  window.removeEventListener('pagehide', suspendMusic)
  window.removeEventListener('pageshow', resumeMusic)
  unregisterMusicStarter(openWithMusic)
  suspendMusic()
  if (audioCtx) {
    audioCtx.close().catch(() => {})
    audioCtx = null
  }
})
</script>

<template>
  <div class="relative flex flex-col items-center">
    <audio
      v-if="audioUrl"
      ref="audioEl"
      :src="audioUrl"
      loop
      playsinline
      preload="auto"
      @ended="isPlaying = false"
    />

    <!-- Handwritten "Click Me" Callout -->
    <div class="mb-2 flex items-center gap-1.5 text-champagne">
      <span class="font-handwriting text-xl leading-none sm:text-2xl">
        {{ isPlaying ? 'Now Playing ♪' : 'Click Me!' }}
      </span>
      <svg class="h-5 w-6 text-champagne/90" viewBox="0 0 28 24" fill="none">
        <path
          d="M4 5C13 5 18 10 19 18M19 18L14 14M19 18L23 13"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>

    <!-- Decorative Vinyl Record with Floral Label -->
    <button
      type="button"
      class="group relative flex h-44 w-44 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-champagne focus:ring-offset-4 focus:ring-offset-navy sm:h-52 sm:w-52"
      :aria-label="isPlaying ? 'Pause wedding music' : 'Play wedding music'"
      :aria-pressed="isPlaying"
      @click="togglePlay"
    >
      <!-- Subtle floral accent peeking from behind vinyl -->
      <img
        src="/images/floral-cluster-navy.jpg"
        alt=""
        aria-hidden="true"
        class="navy-floral-feather pointer-events-none absolute -bottom-8 -left-10 w-44 opacity-80"
      />

      <!-- Spinning Grooved Disc -->
      <div
        class="vinyl-disc relative flex h-full w-full items-center justify-center rounded-full transition-transform duration-300 group-hover:scale-[1.03]"
        :class="isPlaying ? 'animate-vinyl-spin' : ''"
        :style="{ animationPlayState: isPlaying ? 'running' : 'paused' }"
      >
        <div class="vinyl-sheen pointer-events-none absolute inset-0 rounded-full" />

        <!-- Bespoke Floral M&D Vinyl Center Label -->
        <div
          class="relative z-10 h-[48%] w-[48%] overflow-hidden rounded-full border-2 border-champagne/80 shadow-inner"
        >
          <img
            src="/images/vinyl-floral-label.jpg"
            alt="Mark and Desiree Floral Vinyl Label"
            class="h-full w-full scale-[1.08] object-cover"
          />
          <!-- Center spindle dot -->
          <span
            class="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-champagne bg-navy shadow-inner"
          />
        </div>
      </div>

      <!-- Hover Play/Pause Badge -->
      <span
        class="absolute bottom-2 right-2 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-champagne/80 bg-burnt-orange text-ivory shadow-lg transition-transform duration-200 group-hover:scale-110"
      >
        <Pause v-if="isPlaying" class="h-4 w-4" />
        <Play v-else class="ml-0.5 h-4 w-4" />
      </span>
    </button>

    <!-- Compact Vintage Music Controls Card -->
    <div
      class="mt-4 w-full max-w-[260px] rounded-2xl border border-champagne/35 bg-navy-deep/75 px-4 py-3 text-center backdrop-blur-sm"
    >
      <div class="flex items-center justify-center gap-1.5 text-ivory">
        <Music class="h-3.5 w-3.5 shrink-0 text-burnt-orange" />
        <p class="truncate font-heading text-sm font-semibold tracking-wide">
          {{ trackTitle }}
        </p>
      </div>
      <p class="truncate font-body text-[11px] text-champagne/85">
        {{ hasCustomAudio ? trackArtist : `${trackArtist} • Gentle Chime Preview` }}
      </p>

      <div class="mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full bg-rust text-ivory transition hover:bg-burnt-orange"
          :aria-label="isPlaying ? 'Pause music' : 'Play music'"
          @click="togglePlay"
        >
          <Pause v-if="isPlaying" class="h-3.5 w-3.5" />
          <Play v-else class="ml-0.5 h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          class="flex h-8 w-8 items-center justify-center rounded-full border border-champagne/35 text-champagne transition hover:border-champagne hover:text-ivory"
          :aria-label="isMuted ? 'Unmute music' : 'Mute music'"
          @click="toggleMute"
        >
          <VolumeX v-if="isMuted || volume === 0" class="h-3.5 w-3.5" />
          <Volume2 v-else class="h-3.5 w-3.5" />
        </button>

        <input
          v-model.number="volume"
          @input="changeVolume"
          type="range"
          min="0"
          max="1"
          step="0.05"
          aria-label="Music volume"
          class="h-1.5 flex-1 cursor-pointer accent-burnt-orange"
        />
      </div>
    </div>
  </div>
</template>
