import type { PublicEntourageEntry } from '~/types/wedding'

const weddingRoles = [
  'Parents of the Bride',
  'Parents of the Groom',
  'Principal Sponsor',
  "Groom's Witness",
  "Bride's Witness",
  'Secondary Sponsor',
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
  'Flower Girl'
]

const ushers = ['Usher', 'Usherette']
export const suggestedRoles = [...weddingRoles, ...ushers]

export function groupEntourage(entries: PublicEntourageEntry[]) {
  const groups = new Map<string, string[]>()
  for (const { role_name, guest_name } of entries) {
    const role = suggestedRoles.find(r => r.toLowerCase() === role_name.toLowerCase()) || role_name
    const names = groups.get(role) || []
    names.push(guest_name)
    groups.set(role, names)
  }

  // Keep custom assignments ahead of the ushers. Placeholder names never enter guest records.
  const custom = [...groups.keys()].filter(role => !suggestedRoles.includes(role))
  const order = [...weddingRoles, ...custom, ...ushers]
  return order.map(role => ({ role, names: groups.get(role) || [] }))
}
