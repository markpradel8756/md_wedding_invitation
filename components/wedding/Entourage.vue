<script setup lang="ts">
import { Sparkles } from 'lucide-vue-next'
import type { PublicEntourageEntry } from '~/types/wedding'
import { groupEntourage } from '~/utils/entourage'

const props = defineProps<{ entries: PublicEntourageEntry[] }>()

type ChapterId = 'all' | 'family' | 'ministry' | 'bridal' | 'ushers' | 'special'

interface EntourageGroup {
  role: string
  names: string[]
  chapter: Exclude<ChapterId, 'all'>
}

const CHAPTER_META: Array<{ id: ChapterId; label: string }> = [
  { id: 'all', label: 'Full Entourage' },
  { id: 'family', label: 'Parents & Witnesses' },
  { id: 'ministry', label: 'Ministry & Program' },
  { id: 'bridal', label: 'Bridal Party' },
  { id: 'ushers', label: 'Ushers & Usherettes' },
  { id: 'special', label: 'Special Roles' }
]

function classifyRole(role: string): Exclude<ChapterId, 'all'> {
  const lower = role.toLowerCase()
  if (/parent|witness|sponsor/.test(lower)) return 'family'
  if (/minister|speaker|coordinator|director|chairman|host|program|food|feast/.test(lower)) {
    return 'ministry'
  }
  if (/maid of honor|best man|bridesmaid|groomsman|groomsmen|bearer|flower girl/.test(lower)) {
    return 'bridal'
  }
  if (/usher/.test(lower)) return 'ushers'
  return 'special'
}

const allGroups = computed<EntourageGroup[]>(() =>
  groupEntourage(props.entries).map((g) => ({
    ...g,
    chapter: classifyRole(g.role)
  }))
)

const activeChapter = ref<ChapterId>('all')

const availableChapters = computed(() => {
  const present = new Set(allGroups.value.map((g) => g.chapter))
  const tabs = CHAPTER_META.filter((c) => c.id === 'all' || present.has(c.id))
  // Only show chapter filter pills when there are multiple chapters
  return tabs.length > 2 ? tabs : []
})

const filteredGroups = computed(() =>
  allGroups.value.filter((g) => activeChapter.value === 'all' || g.chapter === activeChapter.value)
)

const groupedByChapter = computed(() => {
  if (activeChapter.value !== 'all') {
    return [{ id: activeChapter.value, label: null as string | null, groups: filteredGroups.value }]
  }

  // Group into elegant editorial chapters preserving original order of first appearance
  const sections: Array<{ id: Exclude<ChapterId, 'all'>; label: string; groups: EntourageGroup[] }> = []
  const sectionMap = new Map<Exclude<ChapterId, 'all'>, EntourageGroup[]>()

  for (const group of filteredGroups.value) {
    let bucket = sectionMap.get(group.chapter)
    if (!bucket) {
      bucket = []
      sectionMap.set(group.chapter, bucket)
      const meta = CHAPTER_META.find((c) => c.id === group.chapter)
      sections.push({
        id: group.chapter,
        label: meta?.label || 'Special Roles',
        groups: bucket
      })
    }
    bucket.push(group)
  }

  return sections
})

function isWideGroup(groups: EntourageGroup[], index: number): boolean {
  const group = groups[index]
  if (!group) return false
  if (group.names.length >= 6) return true
  if (index !== groups.length - 1) return false
  let colPos = 0
  for (let i = 0; i < index; i++) {
    colPos = groups[i].names.length >= 6 ? 0 : (colPos + 1) % 2
  }
  return colPos === 0
}

function isTbaName(name: string): boolean {
  const clean = name.trim().toLowerCase()
  return clean === 'tba' || clean === 'na' || clean === 'n/a' || clean === 'to be announced'
}
</script>

<template>
  <section id="entourage" class="relative mx-auto max-w-5xl scroll-mt-20 px-4 py-14 sm:px-6 sm:py-20">
    <!-- Subtle Tilted Champagne Stationery Backing Mat -->
    <div class="relative">
      <div
        class="pointer-events-none absolute -inset-1.5 -rotate-[0.65deg] rounded-[26px] border border-champagne/40 bg-champagne/15 sm:-inset-2.5"
        aria-hidden="true"
      />

      <!-- Main Heirloom Wedding Program Folio -->
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-5 py-12 sm:px-12 sm:py-16">
        <!-- Double Archival Hairline Border -->
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />
        <div
          class="pointer-events-none absolute inset-4 rounded-lg border border-champagne/45"
          aria-hidden="true"
        />

        <!-- Seamless Watercolor Rose Corners -->
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -left-3 -top-3 w-28 opacity-80 sm:w-44"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-3 -right-3 w-28 rotate-180 opacity-80 sm:w-44"
        />

        <div class="relative z-10">
          <!-- Folio Masthead -->
          <header class="mx-auto max-w-2xl text-center">
            <div
              class="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-champagne-dark/70 bg-champagne/25 px-4 py-1"
            >
              <Sparkles class="h-3.5 w-3.5 text-burnt-orange" aria-hidden="true" />
              <span class="font-heading text-[11px] font-bold uppercase tracking-[0.28em] text-rust">
                Standing Beside Us
              </span>
            </div>

            <h2 class="font-script text-5xl leading-tight text-navy sm:text-6xl">
              Wedding Entourage
            </h2>
            <p class="mt-0.5 font-heading text-lg italic tracking-[0.14em] text-rust sm:text-xl">
              &amp; Ceremonial Assignments
            </p>

            <WeddingBotanicalDivider tone="rust" class="my-4" />

            <p class="font-body text-xs leading-relaxed text-navy/75 sm:text-sm">
              Honoring the cherished family, ministers, sponsors, and friends walking with us into forever.
            </p>
          </header>

          <!-- Interactive Chapter Filter Pills -->
          <div
            v-if="allGroups.length && availableChapters.length"
            class="mx-auto mt-8 max-w-3xl"
          >
            <div
              class="flex flex-wrap items-center justify-center gap-2"
              role="tablist"
              aria-label="Filter wedding entourage by group"
            >
              <button
                v-for="tab in availableChapters"
                :key="tab.id"
                type="button"
                role="tab"
                :aria-selected="activeChapter === tab.id"
                class="rounded-full border px-4 py-1.5 font-heading text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200"
                :class="
                  activeChapter === tab.id
                    ? 'border-navy bg-navy text-ivory shadow-sm'
                    : 'border-champagne-dark/80 bg-ivory-cream/90 text-navy/80 hover:border-rust hover:text-rust'
                "
                @click="activeChapter = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <!-- Editorial Program Chapters -->
          <div v-if="filteredGroups.length" class="mt-10 space-y-10">
            <div
              v-for="section in groupedByChapter"
              :key="section.id"
              class="space-y-5"
            >
              <!-- Chapter Ribbon Header (visible in Full Entourage view) -->
              <div
                v-if="section.label && groupedByChapter.length > 1"
                class="flex items-center justify-center gap-3 pt-1"
              >
                <span class="h-px flex-1 bg-gradient-to-r from-transparent via-champagne-dark/70 to-champagne-dark" />
                <span
                  class="rounded-full border border-champagne-dark/80 bg-champagne/30 px-4 py-1 font-heading text-xs font-bold uppercase tracking-[0.26em] text-navy"
                >
                  {{ section.label }}
                </span>
                <span class="h-px flex-1 bg-gradient-to-l from-transparent via-champagne-dark/70 to-champagne-dark" />
              </div>

              <!-- Balanced Editorial Stationery Grid -->
              <dl class="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div
                  v-for="(group, index) in section.groups"
                  :key="group.role"
                  class="group relative flex flex-col justify-start overflow-hidden rounded-2xl border border-champagne/90 bg-ivory-cream/85 px-6 py-6 text-center shadow-[0_6px_22px_-12px_rgba(25,47,79,0.22)] transition-all duration-300 hover:border-burnt-orange/50 hover:bg-ivory-cream"
                  :class="{
                    'sm:col-span-2': isWideGroup(section.groups, index),
                    'border-champagne-dark bg-gradient-to-b from-ivory-cream to-champagne/20':
                      group.chapter === 'family' || /maid of honor|best man/i.test(group.role)
                  }"
                >
                  <!-- Subtle Top Accent Bar -->
                  <span
                    class="mx-auto mb-3 block h-0.5 w-10 rounded-full transition-all duration-300 group-hover:w-16"
                    :class="
                      group.chapter === 'family' || /maid of honor|best man/i.test(group.role)
                        ? 'bg-burnt-orange/80'
                        : 'bg-champagne-dark'
                    "
                    aria-hidden="true"
                  />

                  <!-- Role Heading -->
                  <dt
                    class="text-balance font-heading text-xs font-bold uppercase tracking-[0.26em] text-rust sm:text-[13px]"
                  >
                    {{ group.role }}
                  </dt>

                  <!-- Delicate Ornamental Dot Divider -->
                  <div class="my-2.5 flex items-center justify-center gap-1.5" aria-hidden="true">
                    <span class="h-px w-6 bg-champagne-dark/65" />
                    <span class="h-1 w-1 rotate-45 bg-burnt-orange/70" />
                    <span class="h-px w-6 bg-champagne-dark/65" />
                  </div>

                  <!-- Multi-Column Roster for Large Roles (e.g., 11 Ushers, 10 Usherettes) -->
                  <div
                    v-if="group.names.length >= 6"
                    class="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3"
                  >
                    <dd
                      v-for="(name, i) in group.names"
                      :key="i"
                      class="min-w-0 break-words font-body text-sm text-navy/90"
                    >
                      <span
                        v-if="isTbaName(name)"
                        class="inline-block rounded-full border border-champagne-dark/70 bg-champagne/25 px-3 py-0.5 font-heading text-xs italic tracking-wider text-navy/65"
                      >
                        To Be Announced
                      </span>
                      <span v-else>{{ name }}</span>
                    </dd>
                  </div>

                  <!-- Classic Centered Ceremonial Stack for Standard Roles -->
                  <div v-else class="mt-1 space-y-1.5">
                    <dd
                      v-for="(name, i) in group.names"
                      :key="i"
                      class="min-w-0 break-words"
                      :class="
                        group.chapter === 'family' || /maid of honor|best man/i.test(group.role)
                          ? 'font-display text-[15px] font-medium text-navy sm:text-base'
                          : 'font-body text-sm text-navy/90'
                      "
                    >
                      <span
                        v-if="isTbaName(name)"
                        class="inline-block rounded-full border border-champagne-dark/70 bg-champagne/25 px-3 py-0.5 font-heading text-xs italic tracking-wider text-navy/65"
                      >
                        To Be Announced
                      </span>
                      <span v-else>{{ name }}</span>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>

          <!-- Empty List State (When Admin Hasn't Added Entries Yet) -->
          <div
            v-else
            class="mx-auto mt-8 max-w-lg rounded-xl border border-champagne bg-ivory-warm/70 px-6 py-8 text-center"
          >
            <p class="font-handwriting text-3xl text-rust">
              Wedding Entourage Coming Soon
            </p>
            <p class="mt-1 font-body text-sm text-navy/75">
              Our wedding entourage and assignments will be shared here once published.
            </p>
          </div>

          <!-- Subtle Bottom Folio Monogram Seal -->
          <div
            v-if="allGroups.length"
            class="mt-10 flex flex-col items-center justify-center pt-2 text-center"
            aria-hidden="true"
          >
            <div class="flex items-center gap-3">
              <span class="h-px w-12 bg-champagne-dark/70" />
              <span class="font-display text-sm tracking-[0.3em] text-rust/85">M &amp; D</span>
              <span class="h-px w-12 bg-champagne-dark/70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
