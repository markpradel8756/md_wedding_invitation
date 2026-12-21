<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    size?: 'md' | 'lg'
  }>(),
  {
    size: 'lg'
  }
)

const sizeClass = computed(() =>
  props.size === 'md'
    ? 'w-36 opacity-90 sm:w-52 md:w-60'
    : 'w-40 opacity-95 sm:w-60 md:w-72'
)
</script>

<template>
  <div class="pointer-events-none" aria-hidden="true">
    <!-- Top-Left Lush Watercolor Corner -->
    <img
      src="/images/floral-corner-ivory.jpg"
      alt=""
      class="watercolor-multiply absolute -left-3 -top-3 contrast-[1.06] saturate-[1.08] sm:-left-4 sm:-top-4"
      :class="sizeClass"
    />
    <!-- Top-Right Lush Watercolor Corner -->
    <img
      src="/images/floral-corner-ivory.jpg"
      alt=""
      class="watercolor-multiply absolute -right-3 -top-3 -scale-x-100 contrast-[1.06] saturate-[1.08] sm:-right-4 sm:-top-4"
      :class="sizeClass"
    />
    <!-- Bottom-Left Lush Watercolor Corner -->
    <img
      src="/images/floral-corner-ivory.jpg"
      alt=""
      class="watercolor-multiply absolute -bottom-3 -left-3 -scale-y-100 contrast-[1.06] saturate-[1.08] sm:-bottom-4 sm:-left-4"
      :class="sizeClass"
    />
    <!-- Bottom-Right Lush Watercolor Corner -->
    <img
      src="/images/floral-corner-ivory.jpg"
      alt=""
      class="watercolor-multiply absolute -bottom-3 -right-3 rotate-180 contrast-[1.06] saturate-[1.08] sm:-bottom-4 sm:-right-4"
      :class="sizeClass"
    />
  </div>
</template>
