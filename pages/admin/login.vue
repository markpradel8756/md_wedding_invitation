<script setup lang="ts">
import { AlertCircle, ArrowLeft, Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-vue-next'

useHead({ title: 'Admin Sign In | Mark & Desiree Wedding' })

const { data: status, refresh } = await useFetch<{
  configured: boolean
  hasAdmin: boolean
  authenticated: boolean
}>('/api/admin/status')

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const errorMsg = ref<string | null>(null)
const isLoading = ref(false)

watchEffect(() => {
  if (status.value?.authenticated) {
    navigateTo('/admin')
  } else if (status.value?.configured && !status.value?.hasAdmin) {
    navigateTo('/admin/setup')
  }
})

async function handleLogin() {
  errorMsg.value = null
  isLoading.value = true
  try {
    await $fetch('/api/admin/login', {
      method: 'POST',
      body: {
        email: email.value.trim(),
        password: password.value
      }
    })
    await refresh()
    await navigateTo('/admin')
  } catch (err: any) {
    errorMsg.value =
      err?.data?.data?.message ||
      err?.data?.statusMessage ||
      'Invalid email or password.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="scrapbook-canvas flex min-h-screen items-center justify-center px-4 py-12">
    <div class="paper-ivory w-full max-w-md rounded-2xl p-8 sm:p-10">
      <div class="text-center">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy text-champagne">
          <Lock class="h-5 w-5" />
        </div>
        <p class="mt-4 font-heading text-xs font-bold uppercase tracking-[0.28em] text-rust">
          Mark &amp; Desiree Wedding
        </p>
        <h1 class="mt-1 font-display text-3xl font-semibold text-navy">
          Admin Dashboard
        </h1>
        <p class="mt-1 font-body text-xs text-navy/70">
          Secure sign-in for managing guests, RSVPs, invitations, and website content.
        </p>
      </div>

      <!-- Unconfigured Supabase Notice -->
      <div
        v-if="status && !status.configured"
        class="mt-6 space-y-4 rounded-xl border border-burnt-orange/40 bg-champagne/30 p-5 text-sm text-navy"
      >
        <div class="flex items-start gap-2.5">
          <AlertCircle class="mt-0.5 h-5 w-5 shrink-0 text-rust" />
          <div>
            <p class="font-heading text-base font-bold">Connect Supabase to Activate Admin</p>
            <p class="mt-1 font-body text-xs leading-relaxed text-navy/85">
              Supabase environment variables are not configured yet. Follow <code class="rounded bg-ivory px-1 py-0.5">README.md</code> and <code class="rounded bg-ivory px-1 py-0.5">.env.example</code> to connect your Supabase project, apply <code class="rounded bg-ivory px-1 py-0.5">supabase/schema_all.sql</code>, and then initialize your first administrator at <code class="rounded bg-ivory px-1 py-0.5">/admin/setup</code>.
            </p>
          </div>
        </div>
        <div class="flex flex-wrap justify-center gap-2 pt-1">
          <NuxtLink to="/admin/setup" class="btn-rust text-xs">
            <ShieldCheck class="h-3.5 w-3.5" />
            <span>Setup Guide</span>
          </NuxtLink>
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-1.5 rounded-full border border-navy/25 px-4 py-2 font-heading text-xs font-semibold text-navy hover:border-rust hover:text-rust"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Back to Site</span>
          </NuxtLink>
        </div>
      </div>

      <!-- Sign In Form -->
      <form v-else class="mt-6 space-y-4" @submit.prevent="handleLogin">
        <div>
          <label for="login-email" class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Email Address
          </label>
          <input
            id="login-email"
            v-model="email"
            type="email"
            autocomplete="email"
            required
            class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-4 py-2.5 text-sm text-navy focus:border-burnt-orange focus:outline-none"
          />
        </div>

        <div>
          <label for="login-password" class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
            Password
          </label>
          <div class="relative mt-1">
            <input
              id="login-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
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

        <div
          v-if="errorMsg"
          class="flex items-start gap-2 rounded-xl border border-rust/40 bg-rust/10 p-3 text-xs text-rust-dark"
          role="alert"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>

        <button type="submit" class="btn-rust w-full" :disabled="isLoading">
          <LogIn class="h-4 w-4" />
          <span>{{ isLoading ? 'Signing In...' : 'Sign In to Dashboard' }}</span>
        </button>

        <div class="pt-2 text-center">
          <NuxtLink
            to="/"
            class="inline-flex items-center gap-1 font-body text-xs text-navy/70 transition hover:text-rust"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>Return to Mark &amp; Desiree Wedding Website</span>
          </NuxtLink>
        </div>
      </form>
    </div>
  </div>
</template>
