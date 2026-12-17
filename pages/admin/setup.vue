<script setup lang="ts">
import { AlertCircle, Eye, EyeOff, KeyRound, ShieldCheck, UserPlus } from 'lucide-vue-next'

useHead({ title: 'Initial Admin Setup | Mark & Desiree Wedding' })

const { data: status, refresh } = await useFetch<{
  configured: boolean
  hasAdmin: boolean
  authenticated: boolean
}>('/api/admin/status')

const fullName = ref('')
const email = ref('')
const password = ref('')
const setupSecret = ref('')
const showPassword = ref(false)
const showSetupSecret = ref(false)
const errorMsg = ref<string | null>(null)
const isSubmitting = ref(false)

watchEffect(() => {
  if (status.value?.authenticated) {
    navigateTo('/admin')
  } else if (status.value?.configured && status.value?.hasAdmin) {
    navigateTo('/admin/login')
  }
})

async function handleSetup() {
  errorMsg.value = null
  isSubmitting.value = true
  try {
    await $fetch('/api/admin/setup', {
      method: 'POST',
      body: {
        fullName: fullName.value.trim(),
        email: email.value.trim(),
        password: password.value,
        setupSecret: setupSecret.value.trim()
      }
    })
    await refresh()
    await navigateTo('/admin')
  } catch (err: any) {
    errorMsg.value =
      err?.data?.data?.message ||
      err?.data?.statusMessage ||
      'Unable to complete initial setup. Please check your credentials and environment variables.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="scrapbook-canvas flex min-h-screen items-center justify-center px-4 py-12">
    <div class="paper-ivory w-full max-w-lg rounded-2xl p-8 sm:p-10">
      <div class="text-center">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy text-champagne">
          <ShieldCheck class="h-6 w-6" />
        </div>
        <p class="mt-4 font-heading text-xs font-bold uppercase tracking-[0.28em] text-rust">
          Mark &amp; Desiree Wedding
        </p>
        <h1 class="mt-1 font-display text-3xl font-semibold text-navy">
          Initial Administrator Setup
        </h1>
        <p class="mt-2 font-body text-sm text-navy/75">
          Create the primary Super Admin account for Mark &amp; Desiree. This setup screen locks automatically once an administrator exists.
        </p>
      </div>

      <!-- Unconfigured Supabase Checklist -->
      <div
        v-if="status && !status.configured"
        class="mt-6 space-y-4 rounded-xl border border-burnt-orange/40 bg-champagne/30 p-5 text-sm text-navy"
      >
        <div class="flex items-start gap-2.5">
          <AlertCircle class="mt-0.5 h-5 w-5 shrink-0 text-rust" />
          <div>
            <p class="font-heading text-base font-bold">Supabase Not Configured Yet</p>
            <p class="mt-1 font-body text-xs leading-relaxed text-navy/80">
              Complete these 3 steps before creating your administrator account:
            </p>
          </div>
        </div>
        <ol class="list-decimal space-y-2 pl-5 font-body text-xs text-navy/85">
          <li>Create a project at <strong>supabase.com</strong> and run <code class="rounded bg-ivory px-1 py-0.5">supabase/schema_all.sql</code> (or migrations 001–004) in the Supabase SQL Editor.</li>
          <li>Copy <code class="rounded bg-ivory px-1 py-0.5">.env.example</code> to <code class="rounded bg-ivory px-1 py-0.5">.env</code> and fill in <code class="rounded bg-ivory px-1 py-0.5">NUXT_PUBLIC_SUPABASE_URL</code>, <code class="rounded bg-ivory px-1 py-0.5">NUXT_PUBLIC_SUPABASE_ANON_KEY</code>, <code class="rounded bg-ivory px-1 py-0.5">SUPABASE_SERVICE_ROLE_KEY</code>, <code class="rounded bg-ivory px-1 py-0.5">ADMIN_SETUP_SECRET</code>, and <code class="rounded bg-ivory px-1 py-0.5">RSVP_SESSION_SECRET</code>.</li>
          <li>Restart the Nuxt server and reload this page to finish onboarding.</li>
        </ol>
        <div class="pt-2 text-center">
          <NuxtLink to="/" class="btn-rust text-xs">
            Return to Wedding Website
          </NuxtLink>
        </div>
      </div>

      <!-- Setup Form -->
      <form v-else class="mt-6 space-y-4" @submit.prevent="handleSetup">
        <div>
          <label for="setup-name" class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Full Name
          </label>
          <input
            id="setup-name"
            v-model="fullName"
            type="text"
            placeholder="Mark & Desiree"
            required
            class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-4 py-2.5 text-sm text-navy focus:border-burnt-orange focus:outline-none"
          />
        </div>

        <div>
          <label for="setup-email" class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Administrator Email
          </label>
          <input
            id="setup-email"
            v-model="email"
            type="email"
            placeholder="admin@yourdomain.com"
            required
            class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-4 py-2.5 text-sm text-navy focus:border-burnt-orange focus:outline-none"
          />
        </div>

        <div>
          <label for="setup-password" class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Password (minimum 10 characters)
          </label>
          <div class="relative mt-1">
            <input
              id="setup-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              minlength="10"
              required
              class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-2.5 pl-4 pr-11 text-sm text-navy focus:border-burnt-orange focus:outline-none"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-navy/60 transition hover:text-rust focus:outline-none"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="h-4 w-4" />
              <Eye v-else class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div>
          <label for="setup-secret" class="flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-navy">
            <KeyRound class="h-3.5 w-3.5 text-rust" />
            <span>Server Setup Secret (ADMIN_SETUP_SECRET)</span>
          </label>
          <div class="relative mt-1">
            <input
              id="setup-secret"
              v-model="setupSecret"
              :type="showSetupSecret ? 'text' : 'password'"
              required
              placeholder="Matches ADMIN_SETUP_SECRET in .env"
              class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-2.5 pl-4 pr-11 text-sm text-navy focus:border-burnt-orange focus:outline-none"
            />
            <button
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-navy/60 transition hover:text-rust focus:outline-none"
              :aria-label="showSetupSecret ? 'Hide setup secret' : 'Show setup secret'"
              :aria-pressed="showSetupSecret"
              @click="showSetupSecret = !showSetupSecret"
            >
              <EyeOff v-if="showSetupSecret" class="h-4 w-4" />
              <Eye v-else class="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          v-if="errorMsg"
          class="flex items-start gap-2 rounded-xl border border-rust/40 bg-rust/10 p-3 text-xs text-rust-dark"
          role="alert"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <button type="submit" class="btn-rust w-full" :disabled="isSubmitting">
          <UserPlus class="h-4 w-4" />
          <span>{{ isSubmitting ? 'Creating Administrator...' : 'Create Primary Admin Account' }}</span>
        </button>

        <p class="text-center font-body text-xs text-navy/65">
          Already initialized?
          <NuxtLink to="/admin/login" class="font-semibold text-rust underline">
            Sign in here
          </NuxtLink>
        </p>
      </form>
    </div>
  </div>
</template>
