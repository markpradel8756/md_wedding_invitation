<script setup lang="ts">
const router = useRouter()
// Keep the open invitation, music and unsent RSVP intact during a visit to the entourage.
const invitationPage = computed(() =>
  ['index', 'invite-code', 'entourage'].includes(String(router.currentRoute.value.name))
)
</script>

<template>
  <NuxtPage :keepalive="invitationPage ? { max: 2 } : false" />
</template>
