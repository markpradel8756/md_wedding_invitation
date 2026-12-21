<script setup lang="ts">
import { Check, Eye, EyeOff, MessageSquareHeart, Trash2 } from 'lucide-vue-next'

interface AdminMsgRow {
  id: string
  author_name: string
  message: string
  is_public: boolean
  is_approved: boolean
  created_at: string
  invitations?: {
    invitation_code?: string
    invitation_groups?: { group_name?: string }
  }
}

const messages = ref<AdminMsgRow[]>([])
const loading = ref(true)

async function loadMessages() {
  loading.value = true
  try {
    const res = await $fetch<{ messages: AdminMsgRow[] }>('/api/admin/messages')
    messages.value = res.messages
  } finally {
    loading.value = false
  }
}

async function toggleField(msg: AdminMsgRow, field: 'is_approved' | 'is_public') {
  const nextVal = !msg[field]
  await $fetch(`/api/admin/messages/${msg.id}`, {
    method: 'PATCH',
    body: { [field]: nextVal }
  })
  msg[field] = nextVal
}

async function removeMessage(id: string) {
  if (!confirm('Delete this guest message permanently?')) return
  await $fetch(`/api/admin/messages/${id}`, { method: 'DELETE' })
  messages.value = messages.value.filter((m) => m.id !== id)
}

onMounted(loadMessages)
</script>

<template>
  <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="font-heading text-xl font-semibold text-navy">Guest Messages &amp; Wishes</h2>
        <p class="font-body text-xs text-navy/70">
          Review heartfelt notes left by guests and control which wishes appear publicly on the wedding website.
        </p>
      </div>
      <span class="rounded-full bg-navy px-3.5 py-1 font-heading text-xs font-semibold text-champagne">
        {{ messages.length }} Messages
      </span>
    </div>

    <div v-if="loading" class="py-10 text-center text-sm text-navy/65">Loading guest messages...</div>

    <div v-else-if="messages.length === 0" class="py-12 text-center">
      <MessageSquareHeart class="mx-auto h-8 w-8 text-champagne-dark" />
      <p class="mt-2 font-body text-sm text-navy/70">No guest messages have been submitted yet.</p>
    </div>

    <div v-else class="mt-5 space-y-3.5 sm:mt-6 sm:space-y-4">
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="rounded-xl border border-champagne bg-ivory-cream p-4 sm:p-5"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div class="min-w-0 flex-1">
            <p class="break-words font-body text-sm italic leading-relaxed text-navy">“{{ msg.message }}”</p>
            <p class="mt-2 font-heading text-sm font-semibold text-rust">
              — {{ msg.author_name }}
              <span v-if="msg.invitations?.invitation_code" class="ml-1.5 font-mono text-xs text-navy/55">
                ({{ msg.invitations.invitation_code }})
              </span>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 border-t border-champagne/60 pt-3 sm:border-t-0 sm:pt-0">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:py-1"
              :class="
                msg.is_approved && msg.is_public
                  ? 'border-burnt-orange bg-burnt-orange text-ivory'
                  : 'border-champagne-dark bg-ivory text-navy/75'
              "
              @click="toggleField(msg, 'is_approved')"
            >
              <Check v-if="msg.is_approved" class="h-3.5 w-3.5" />
              <span>{{ msg.is_approved ? 'Approved' : 'Hidden' }}</span>
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-full border border-champagne-dark bg-ivory px-3 py-1.5 text-xs font-semibold text-navy hover:border-navy sm:py-1"
              @click="toggleField(msg, 'is_public')"
            >
              <Eye v-if="msg.is_public" class="h-3.5 w-3.5" />
              <EyeOff v-else class="h-3.5 w-3.5" />
              <span>{{ msg.is_public ? 'Public' : 'Private' }}</span>
            </button>

            <button
              type="button"
              class="ml-auto rounded-full border border-rust/35 p-1.5 text-rust hover:bg-rust hover:text-ivory sm:ml-0"
              title="Delete message"
              @click="removeMessage(msg.id)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
