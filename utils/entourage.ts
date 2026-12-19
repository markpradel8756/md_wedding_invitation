import type { PublicEntourageEntry } from '~/types/wedding'

export const suggestedRoles = [
  'Parents of the Bride',
  'Parents of the Groom',
  "Groom's Witness",
  "Bride's Witness",
  'Wedding Coordinator',
  'Director of the Feast',
  'Assistant Director of the Feast',
  'Food Director',
  'Chairman',
  'Officiating Minister',
  'Speaker',
  'Program Director / Host',
  'Maid of Honor',
  'Best Man',
  'Bridesmaid',
  'Groomsman',
  'Ring Bearer',
  'Bible Bearer',
  'Flower Girl',
  'Usher',
  'Usherette'
]

export function groupEntourage(entries: PublicEntourageEntry[]) {
  const groups = new Map<string, string[]>()
  for (const { role_name: role, guest_name } of entries) {
    const names = groups.get(role) || []
    names.push(guest_name)
    groups.set(role, names)
  }

  return Array.from(groups, ([role, names]) => ({ role, names }))
}
