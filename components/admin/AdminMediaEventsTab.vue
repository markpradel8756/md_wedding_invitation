<script setup lang="ts">
import { Calendar, Gift, Image as ImageIcon, Music, Plus, Trash2, Upload } from 'lucide-vue-next'
import type { GalleryCategory, GalleryImage, MonetaryGiftConfig, WeddingEvent, WeddingSettings } from '~/types/wedding'

const emit = defineEmits<{
  (e: 'changed'): void
}>()

const events = ref<WeddingEvent[]>([])
const gallery = ref<GalleryImage[]>([])
const settings = ref<WeddingSettings | null>(null)
const audioAssets = ref<Array<{ id: string; file_name: string; public_url: string }>>([])
const loading = ref(true)
const notice = ref<string | null>(null)
const errorMsg = ref<string | null>(null)

// New Event Form
const newEvent = reactive({
  event_type: 'program' as 'ceremony' | 'reception' | 'program',
  title: '',
  event_time: '',
  venue_name: '',
  venue_address: '',
  description: '',
  map_url: '',
  map_embed_url: '',
  is_tba: false,
  is_published: true
})

// Photo Upload Form
const photoFile = ref<File | null>(null)
const photoTitle = ref('')
const photoCaption = ref('')
const photoCategory = ref<GalleryCategory>('gallery')
const photoRotation = ref(0)
const uploadingPhoto = ref(false)

// Audio Upload Form
const audioFile = ref<File | null>(null)
const audioTitle = ref('')
const audioArtist = ref('')
const uploadingAudio = ref(false)
const savingAudioMeta = ref(false)

// Monetary Gift & QR Code Form
const giftQrFile = ref<File | null>(null)
const uploadingGiftQr = ref(false)
const savingGift = ref(false)
const giftForm = reactive<MonetaryGiftConfig>({
  title: 'A Note on Gifts',
  subtitle: 'Your presence is truly the greatest gift of all',
  message: '',
  thank_you_note: '',
  bank_or_wallet_label: '',
  account_name: '',
  account_number: '',
  qr_image_url: null
})

function showNotice(msg: string) {
  notice.value = msg
  errorMsg.value = null
  setTimeout(() => {
    if (notice.value === msg) notice.value = null
  }, 4000)
}

async function loadData() {
  loading.value = true
  try {
    const [evRes, galRes, setRes] = await Promise.all([
      $fetch<{ events: WeddingEvent[] }>('/api/admin/events'),
      $fetch<{ gallery: GalleryImage[] }>('/api/admin/gallery'),
      $fetch<{ settings: WeddingSettings; audio_assets: any[] }>('/api/admin/settings')
    ])
    events.value = evRes.events
    gallery.value = galRes.gallery
    settings.value = setRes.settings
    audioAssets.value = setRes.audio_assets
    audioTitle.value = setRes.settings.background_music_title || ''
    audioArtist.value = setRes.settings.background_music_artist || ''
    if (setRes.settings.monetary_gift) {
      Object.assign(giftForm, setRes.settings.monetary_gift)
    }
  } finally {
    loading.value = false
  }
}

async function saveEvent(ev: WeddingEvent) {
  await $fetch(`/api/admin/events/${ev.id}`, {
    method: 'PUT',
    body: ev
  })
  showNotice(`Updated "${ev.title}".`)
  emit('changed')
}

async function createEvent() {
  if (!newEvent.title.trim()) return
  const res = await $fetch<{ event: WeddingEvent }>('/api/admin/events', {
    method: 'POST',
    body: { ...newEvent }
  })
  events.value.push(res.event)
  newEvent.title = ''
  newEvent.event_time = ''
  newEvent.venue_name = ''
  newEvent.venue_address = ''
  newEvent.description = ''
  newEvent.map_url = ''
  newEvent.map_embed_url = ''
  showNotice(`Added "${res.event.title}".`)
  emit('changed')
}

async function deleteEvent(id: string) {
  if (!confirm('Delete this wedding event / program item?')) return
  await $fetch(`/api/admin/events/${id}`, { method: 'DELETE' })
  events.value = events.value.filter((e) => e.id !== id)
  showNotice('Event deleted.')
  emit('changed')
}

function onPhotoChange(e: Event) {
  photoFile.value = (e.target as HTMLInputElement).files?.[0] || null
}

async function uploadDirectToSupabase(params: {
  file: File
  assetType: 'gallery_photo' | 'audio' | 'decorative'
  category?: GalleryCategory
  purpose?: 'gallery' | 'gift_qr'
  title?: string
  caption?: string
  artist?: string
  rotationDeg?: number
}) {
  // 1. Request short-lived signed upload URL (bypasses Vercel's 4.5 MB serverless body limit)
  const signed = await $fetch<{
    bucketName: 'wedding-photos' | 'wedding-audio'
    storagePath: string
    signedUrl: string
    mimeType: string
  }>('/api/admin/upload-url', {
    method: 'POST',
    body: {
      fileName: params.file.name,
      mimeType: params.file.type || '',
      sizeBytes: params.file.size,
      assetType: params.assetType,
      category: params.category || 'gallery',
      purpose: params.purpose || 'gallery'
    }
  })

  // 2. Upload file directly from browser to Supabase Storage
  const putRes = await fetch(signed.signedUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': signed.mimeType,
      'x-upsert': 'false'
    },
    body: params.file
  })

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '')
    throw new Error(errText || `Direct storage upload failed (HTTP ${putRes.status}).`)
  }

  // 3. Register uploaded asset in PostgreSQL
  return await $fetch<{ gallery: GalleryImage | null; public_url?: string }>('/api/admin/upload-complete', {
    method: 'POST',
    body: {
      bucketName: signed.bucketName,
      storagePath: signed.storagePath,
      fileName: params.file.name,
      mimeType: signed.mimeType,
      sizeBytes: params.file.size,
      assetType: params.assetType,
      title: params.title || '',
      caption: params.caption || '',
      artist: params.artist || '',
      category: params.category || 'gallery',
      purpose: params.purpose || 'gallery',
      rotationDeg: params.rotationDeg || 0
    }
  })
}

async function uploadPhoto() {
  if (!photoFile.value) {
    errorMsg.value = 'Please choose an image file (JPG, PNG, WEBP).'
    return
  }
  uploadingPhoto.value = true
  errorMsg.value = null
  try {
    const res = await uploadDirectToSupabase({
      file: photoFile.value,
      assetType: 'gallery_photo',
      category: photoCategory.value,
      title: photoTitle.value,
      caption: photoCaption.value,
      rotationDeg: photoRotation.value
    })
    if (res.gallery) {
      gallery.value.unshift(res.gallery)
    }
    photoFile.value = null
    photoTitle.value = ''
    photoCaption.value = ''
    showNotice('Photograph uploaded to Supabase Storage and published!')
    emit('changed')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Photo upload failed.'
  } finally {
    uploadingPhoto.value = false
  }
}

async function deletePhoto(id: string) {
  if (!confirm('Delete this photo from gallery and storage?')) return
  await $fetch(`/api/admin/gallery/${id}`, { method: 'DELETE' })
  gallery.value = gallery.value.filter((g) => g.id !== id)
  showNotice('Photograph removed.')
  emit('changed')
}

function onAudioChange(e: Event) {
  audioFile.value = (e.target as HTMLInputElement).files?.[0] || null
}

async function uploadAudio() {
  if (!audioFile.value) {
    errorMsg.value = 'Please choose an audio file (MP3, WAV, M4A, OGG).'
    return
  }
  uploadingAudio.value = true
  errorMsg.value = null
  try {
    await uploadDirectToSupabase({
      file: audioFile.value,
      assetType: 'audio',
      title: audioTitle.value || audioFile.value.name,
      artist: audioArtist.value || 'Mark & Desiree'
    })
    audioFile.value = null
    await loadData()
    showNotice('Background music uploaded and attached to the vinyl player!')
    emit('changed')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Audio upload failed.'
  } finally {
    uploadingAudio.value = false
  }
}

async function saveAudioMetadata() {
  savingAudioMeta.value = true
  errorMsg.value = null
  try {
    const res = await $fetch<{ settings: WeddingSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: {
        background_music_title: audioTitle.value.trim() || 'Our Wedding Song',
        background_music_artist: audioArtist.value.trim() || 'Mark & Desiree'
      }
    })
    settings.value = res.settings
    audioTitle.value = res.settings.background_music_title || ''
    audioArtist.value = res.settings.background_music_artist || ''
    showNotice('Saved song title and artist / music owner credit.')
    emit('changed')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Failed to save music credits.'
  } finally {
    savingAudioMeta.value = false
  }
}

async function clearBackgroundMusic() {
  await $fetch('/api/admin/settings', {
    method: 'PUT',
    body: { background_music_asset_id: null }
  })
  await loadData()
  showNotice('Cleared custom background audio track.')
  emit('changed')
}

function onGiftQrChange(e: Event) {
  giftQrFile.value = (e.target as HTMLInputElement).files?.[0] || null
}

async function uploadGiftQr() {
  if (!giftQrFile.value) {
    errorMsg.value = 'Please choose a QR code image (JPG, PNG, WEBP).'
    return
  }
  uploadingGiftQr.value = true
  errorMsg.value = null
  try {
    const res = await uploadDirectToSupabase({
      file: giftQrFile.value,
      assetType: 'decorative',
      purpose: 'gift_qr',
      title: giftForm.bank_or_wallet_label || 'Monetary Gift QR Code'
    })
    if (res.public_url) {
      giftForm.qr_image_url = res.public_url
    }
    giftQrFile.value = null
    await saveMonetaryGift('Monetary gift QR code uploaded and published!')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'QR code upload failed.'
  } finally {
    uploadingGiftQr.value = false
  }
}

async function saveMonetaryGift(successText = 'Saved monetary gift details and message.') {
  savingGift.value = true
  errorMsg.value = null
  try {
    const res = await $fetch<{ settings: WeddingSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: {
        monetary_gift: {
          title: giftForm.title.trim() || 'A Note on Gifts',
          subtitle: giftForm.subtitle.trim(),
          message: giftForm.message,
          thank_you_note: giftForm.thank_you_note,
          bank_or_wallet_label: giftForm.bank_or_wallet_label.trim(),
          account_name: giftForm.account_name.trim(),
          account_number: giftForm.account_number.trim(),
          qr_image_url: giftForm.qr_image_url || null
        }
      }
    })
    settings.value = res.settings
    Object.assign(giftForm, res.settings.monetary_gift)
    showNotice(successText)
    emit('changed')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || err?.message || 'Failed to save monetary gift details.'
  } finally {
    savingGift.value = false
  }
}

async function clearGiftQr() {
  giftForm.qr_image_url = null
  await saveMonetaryGift('Removed monetary gift QR code image.')
}

onMounted(loadData)
</script>

<template>
  <div v-if="loading" class="rounded-2xl border border-champagne bg-ivory p-10 text-center text-sm text-navy/65">
    Loading events, photos, and music...
  </div>

  <div v-else class="space-y-6 sm:space-y-8">
    <div v-if="notice" class="rounded-xl bg-burnt-orange px-4 py-3 text-xs font-semibold text-ivory shadow">
      {{ notice }}
    </div>
    <div v-if="errorMsg" class="rounded-xl bg-rust/15 px-4 py-3 text-xs font-semibold text-rust">
      {{ errorMsg }}
    </div>

    <!-- 1. Couple Photographs & Gallery Uploader -->
    <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
      <div class="flex items-center gap-2">
        <ImageIcon class="h-5 w-5 text-burnt-orange" />
        <h2 class="font-heading text-xl font-semibold text-navy">Wedding Photos</h2>
      </div>
      <p class="mt-1 font-body text-xs text-navy/70">
        Upload photos directly to the Couple’s Photo Gallery.
      </p>

      <div class="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-champagne-dark bg-ivory-cream p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          class="w-full max-w-full overflow-hidden text-xs text-navy file:mr-2 file:rounded-lg file:border-0 file:bg-champagne/70 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-navy sm:col-span-2 lg:col-span-2"
          @change="onPhotoChange"
        />
        <input v-model="photoCaption" type="text" placeholder="Photo Caption" class="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs text-navy sm:py-1.5" />
        <button type="button" class="btn-rust w-full justify-center py-2 text-xs" :disabled="uploadingPhoto" @click="uploadPhoto">
          <Upload class="h-3.5 w-3.5" />
          <span>{{ uploadingPhoto ? 'Uploading...' : 'Upload Photo' }}</span>
        </button>
      </div>

      <div v-if="gallery.length > 0" class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        <div v-for="img in gallery" :key="img.id" class="rounded-xl border border-champagne bg-ivory-cream p-2.5">
          <div class="aspect-square overflow-hidden rounded-lg bg-champagne/25">
            <img :src="img.image_url" :alt="img.caption || 'Wedding photo'" class="h-full w-full object-cover" />
          </div>
          <p class="mt-2 truncate text-xs font-semibold text-navy">{{ img.caption || img.title || 'Untitled' }}</p>
          <div class="mt-1 flex items-center justify-between text-[11px] text-navy/65">
            <span class="capitalize">{{ img.category.replace('_', ' ') }}</span>
            <button type="button" class="text-rust hover:underline" @click="deletePhoto(img.id)">
              Delete
            </button>
          </div>
        </div>
      </div>
      <p v-else class="mt-4 font-body text-xs italic text-navy/65">
        No custom couple photos uploaded yet — temporary replaceable placeholders are currently displayed.
      </p>
    </div>

    <!-- 2. Background Music (Vinyl Record Player) -->
    <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
      <div class="flex items-center gap-2">
        <Music class="h-5 w-5 text-burnt-orange" />
        <h2 class="font-heading text-xl font-semibold text-navy">Vinyl Background Music</h2>
      </div>
      <p class="mt-1 font-body text-xs text-navy/70">
        Upload an MP3, WAV, M4A, or OGG track you have permission to use. It plays when guests open the invitation or tap the vinyl record.
      </p>

      <div v-if="settings?.background_music_url" class="mt-4 flex flex-col gap-3 rounded-xl border border-champagne bg-champagne/25 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 sm:p-4">
        <div class="min-w-0 flex-1">
          <p class="truncate text-xs font-bold text-navy">{{ settings.background_music_title }}</p>
          <p class="truncate text-[11px] text-navy/70">{{ settings.background_music_artist }}</p>
        </div>
        <audio :src="settings.background_music_url" controls class="h-9 w-full sm:w-auto" />
        <button type="button" class="self-start text-xs font-semibold text-rust underline sm:self-center" @click="clearBackgroundMusic">
          Remove Track
        </button>
      </div>

      <div class="mt-4 space-y-3 rounded-xl border border-champagne-dark bg-ivory-cream p-3.5 sm:p-4">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Song Title
            </label>
            <input
              v-model="audioTitle"
              type="text"
              placeholder="e.g., A Thousand Years"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs text-navy sm:py-1.5"
            />
          </div>
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Artist / Music Owner (Credit)
            </label>
            <input
              v-model="audioArtist"
              type="text"
              placeholder="e.g., Christina Perri"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-2 text-xs text-navy sm:py-1.5"
            />
          </div>
        </div>

        <div class="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <input
            type="file"
            accept="audio/*"
            class="w-full max-w-full overflow-hidden text-xs text-navy file:mr-2 file:rounded-lg file:border-0 file:bg-champagne/70 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-navy sm:min-w-0 sm:flex-1"
            @change="onAudioChange"
          />
          <div class="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              class="rounded-full border border-navy/25 bg-ivory px-4 py-2 text-xs font-semibold text-navy transition hover:border-navy/50"
              :disabled="savingAudioMeta"
              @click="saveAudioMetadata"
            >
              {{ savingAudioMeta ? 'Saving...' : 'Save Credits' }}
            </button>
            <button type="button" class="btn-rust justify-center py-2 text-xs" :disabled="uploadingAudio" @click="uploadAudio">
              <Upload class="h-3.5 w-3.5" />
              <span>{{ uploadingAudio ? 'Uploading...' : 'Upload Audio' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Monetary Gift & QR Code -->
    <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
      <div class="flex items-center gap-2">
        <Gift class="h-5 w-5 text-burnt-orange" />
        <h2 class="font-heading text-xl font-semibold text-navy">Monetary Gift &amp; QR Code</h2>
      </div>
      <p class="mt-1 font-body text-xs text-navy/70">
        Upload your GCash, Maya, or bank QR code picture and customize your heartfelt gift &amp; thank-you message.
      </p>

      <!-- Current QR Preview -->
      <div
        v-if="giftForm.qr_image_url"
        class="mt-4 flex flex-col items-center gap-3 rounded-xl border border-champagne bg-champagne/25 p-4 text-center sm:flex-row sm:text-left"
      >
        <div class="h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-champagne bg-white p-1.5">
          <img
            :src="giftForm.qr_image_url"
            alt="Monetary Gift QR Code Preview"
            class="h-full w-full object-contain"
          />
        </div>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold text-navy">
            {{ giftForm.bank_or_wallet_label || 'Active Gift QR Code' }}
          </p>
          <p v-if="giftForm.account_name" class="text-[11px] text-navy/75">
            {{ giftForm.account_name }}
          </p>
          <p v-if="giftForm.account_number" class="font-mono text-[11px] text-navy/65">
            {{ giftForm.account_number }}
          </p>
          <button
            type="button"
            class="mt-2 text-xs font-semibold text-rust underline"
            @click="clearGiftQr"
          >
            Remove QR Image
          </button>
        </div>
      </div>

      <!-- QR Upload & Details Form -->
      <div class="mt-4 space-y-3 rounded-xl border border-champagne-dark bg-ivory-cream p-3.5 sm:p-4">
        <div class="flex flex-col gap-2.5 rounded-lg border border-dashed border-champagne-dark bg-ivory p-3 sm:flex-row sm:items-center sm:gap-3">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            class="w-full max-w-full overflow-hidden text-xs text-navy file:mr-2 file:rounded-lg file:border-0 file:bg-champagne/70 file:px-2.5 file:py-1.5 file:text-xs file:font-semibold file:text-navy sm:min-w-0 sm:flex-1"
            @change="onGiftQrChange"
          />
          <button
            type="button"
            class="btn-rust w-full justify-center py-2 text-xs sm:w-auto"
            :disabled="uploadingGiftQr"
            @click="uploadGiftQr"
          >
            <Upload class="h-3.5 w-3.5" />
            <span>{{ uploadingGiftQr ? 'Uploading QR...' : 'Upload QR Picture' }}</span>
          </button>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Section Title
            </label>
            <input
              v-model="giftForm.title"
              type="text"
              placeholder="A Note on Gifts"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
            />
          </div>
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Subtitle
            </label>
            <input
              v-model="giftForm.subtitle"
              type="text"
              placeholder="Your presence is truly the greatest gift of all"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Bank / E-Wallet Label (Optional)
            </label>
            <input
              v-model="giftForm.bank_or_wallet_label"
              type="text"
              placeholder="e.g., GCash / Maya / BPI"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
            />
          </div>
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Account Name (Optional)
            </label>
            <input
              v-model="giftForm.account_name"
              type="text"
              placeholder="e.g., Mark & Desiree"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
            />
          </div>
          <div>
            <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
              Account Number (Optional)
            </label>
            <input
              v-model="giftForm.account_number"
              type="text"
              placeholder="e.g., 09XX XXX XXXX"
              class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
            />
          </div>
        </div>

        <div>
          <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
            Kind-Hearted Gift Message
          </label>
          <textarea
            v-model="giftForm.message"
            rows="4"
            class="w-full rounded-lg border border-champagne bg-ivory p-2.5 text-xs leading-relaxed text-navy"
          />
        </div>

        <div>
          <label class="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-navy/70">
            Thank-You Note
          </label>
          <textarea
            v-model="giftForm.thank_you_note"
            rows="2"
            class="w-full rounded-lg border border-champagne bg-ivory p-2.5 text-xs leading-relaxed text-navy"
          />
        </div>

        <div class="flex justify-end pt-1">
          <button
            type="button"
            class="w-full rounded-full bg-navy px-5 py-2.5 text-xs font-semibold text-ivory transition hover:bg-rust sm:w-auto sm:py-2"
            :disabled="savingGift"
            @click="saveMonetaryGift()"
          >
            {{ savingGift ? 'Saving...' : 'Save Gift Details' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 4. Ceremony, Reception, Wedding Program & Venue Maps -->
    <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
      <div class="flex items-center gap-2">
        <Calendar class="h-5 w-5 text-burnt-orange" />
        <h2 class="font-heading text-xl font-semibold text-navy">Ceremony, Reception, Program &amp; Maps</h2>
      </div>

      <div class="mt-4 space-y-3">
        <div v-for="ev in events" :key="ev.id" class="space-y-2.5 rounded-xl border border-champagne bg-ivory-cream p-3.5 sm:p-4">
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <select v-model="ev.event_type" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5">
              <option value="ceremony">Ceremony</option>
              <option value="reception">Reception</option>
              <option value="program">Program Timeline</option>
            </select>
            <input v-model="ev.title" type="text" placeholder="Title" class="w-full rounded-lg border border-champagne-dark bg-ivory px-2.5 py-2 text-xs font-semibold text-navy sm:py-1.5" />
            <input v-model="ev.event_time" type="text" placeholder="Time (e.g., 3:00 PM)" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
            <input v-model="ev.venue_name" type="text" placeholder="Venue Name" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
          </div>
          <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input v-model="ev.venue_address" type="text" placeholder="Venue Address" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
            <input v-model="ev.map_url" type="url" placeholder="Google Maps Directions URL (https://...)" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
          </div>
          <textarea v-model="ev.description" rows="2" placeholder="Description" class="w-full rounded-lg border border-champagne bg-ivory p-2 text-xs text-navy" />
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex flex-wrap gap-4 text-xs text-navy">
              <label class="inline-flex items-center gap-1.5">
                <input v-model="ev.is_tba" type="checkbox" class="accent-rust" />
                Mark as TBA
              </label>
              <label class="inline-flex items-center gap-1.5">
                <input v-model="ev.is_published" type="checkbox" class="accent-rust" />
                Published
              </label>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" class="flex-1 rounded-full bg-navy px-4 py-1.5 text-xs font-semibold text-ivory hover:bg-rust sm:flex-none sm:px-3.5 sm:py-1" @click="saveEvent(ev)">
                Save Event
              </button>
              <button type="button" class="rounded-full border border-rust/40 p-1.5 text-rust hover:bg-rust hover:text-ivory" @click="deleteEvent(ev.id)">
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Add New Event / Program Item -->
      <div class="mt-5 space-y-2.5 rounded-xl border border-dashed border-champagne-dark bg-champagne/20 p-3.5 sm:p-4">
        <p class="font-heading text-xs font-bold uppercase tracking-wider text-rust">Add Program Item or Venue Detail</p>
        <div class="grid grid-cols-1 gap-2 sm:grid-cols-4">
          <select v-model="newEvent.event_type" class="w-full rounded-lg border border-champagne-dark bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5">
            <option value="program">Program Item</option>
            <option value="ceremony">Ceremony</option>
            <option value="reception">Reception</option>
          </select>
          <input v-model="newEvent.title" type="text" placeholder="Title (e.g., Processional)" class="w-full rounded-lg border border-champagne-dark bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
          <input v-model="newEvent.event_time" type="text" placeholder="Time (e.g., 4:00 PM)" class="w-full rounded-lg border border-champagne-dark bg-ivory px-2.5 py-2 text-xs text-navy sm:py-1.5" />
          <button type="button" class="btn-rust w-full justify-center py-2 text-xs sm:py-1.5" @click="createEvent">
            <Plus class="h-3.5 w-3.5" /> Add Item
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
