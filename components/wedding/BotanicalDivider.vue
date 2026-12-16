<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'champagne' | 'navy' | 'rust'
  }>(),
  { tone: 'champagne' }
)
</script>

<template>
  <div class="flex items-center justify-center gap-3 py-2" aria-hidden="true">
    <span
      class="h-px w-12 sm:w-20"
      :class="{
        'bg-champagne/55': tone === 'champagne',
        'bg-navy/25': tone === 'navy',
        'bg-rust/40': tone === 'rust'
      }"
    />
    <svg
      class="h-5 w-14 shrink-0"
      viewBox="0 0 80 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      :class="{
        'text-champagne': tone === 'champagne',
        'text-rust': tone === 'rust',
        'text-navy/60': tone === 'navy'
      }"
    >
      <path
        d="M4 14C14 14 20 7 29 14C20 21 14 14 4 14Z"
        stroke="currentColor"
        stroke-width="1.2"
        fill="currentColor"
        fill-opacity="0.16"
      />
      <path
        d="M76 14C66 14 60 7 51 14C60 21 66 14 76 14Z"
        stroke="currentColor"
        stroke-width="1.2"
        fill="currentColor"
        fill-opacity="0.16"
      />
      <circle cx="40" cy="14" r="3" fill="currentColor" />
      <circle cx="33" cy="14" r="1.4" fill="currentColor" fill-opacity="0.7" />
      <circle cx="47" cy="14" r="1.4" fill="currentColor" fill-opacity="0.7" />
    </svg>
    <span
      class="h-px w-12 sm:w-20"
      :class="{
        'bg-champagne/55': tone === 'champagne',
        'bg-navy/25': tone === 'navy',
        'bg-rust/40': tone === 'rust'
      }"
    />
  </div>
</template>
