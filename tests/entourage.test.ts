import { describe, expect, it } from 'vitest'
import { groupEntourage } from '~/utils/entourage'

describe('Wedding entourage', () => {
  it('shows empty roles from parents and witnesses through ushers without inventing guests', () => {
    const groups = groupEntourage([])
    const roles = groups.map(group => group.role)
    expect(roles.slice(0, 5)).toEqual([
      'Parents of the Bride', 'Parents of the Groom', 'Principal Sponsor',
      "Groom's Witness", "Bride's Witness"
    ])
    expect(roles.slice(-2)).toEqual(['Usher', 'Usherette'])
    expect(groups.every(group => group.names.length === 0)).toBe(true)
  })

  it('groups names in entry order and keeps custom roles before the ushers', () => {
    const groups = groupEntourage([
      { guest_name: 'A', role_name: 'Usherette', role_slug: 'usherette', sort_order: 0 },
      { guest_name: 'B', role_name: 'Principal Sponsor', role_slug: 'sponsor', sort_order: 1 },
      { guest_name: 'C', role_name: 'principal sponsor', role_slug: 'sponsor', sort_order: 2 },
      { guest_name: 'D', role_name: 'Reader', role_slug: 'reader', sort_order: 3 }
    ])
    expect(groups.filter(group => group.names.length)).toEqual([
      { role: 'Principal Sponsor', names: ['B', 'C'] },
      { role: 'Reader', names: ['D'] },
      { role: 'Usherette', names: ['A'] }
    ])
  })
})
