import { describe, expect, it } from 'vitest'
import { groupEntourage, suggestedRoles } from '~/utils/entourage'

describe('Wedding entourage', () => {
  it('does not suggest sponsor roles in the dashboard', () => {
    expect(suggestedRoles).not.toContain('Principal Sponsor')
    expect(suggestedRoles).not.toContain('Secondary Sponsor')
  })

  it('has no placeholders when the admin list is empty', () => {
    expect(groupEntourage([])).toEqual([])
  })

  it('displays only saved assignments, keeping role labels and order from the dashboard', () => {
    const groups = groupEntourage([
      { guest_name: 'A', role_name: 'Usherette', role_slug: 'usherette', sort_order: 0 },
      { guest_name: 'B', role_name: 'Reader', role_slug: 'reader', sort_order: 1 },
      { guest_name: 'C', role_name: 'Usherette', role_slug: 'usherette', sort_order: 2 },
      { guest_name: 'D', role_name: 'Best man', role_slug: 'best-man', sort_order: 3 }
    ])
    expect(groups).toEqual([
      { role: 'Usherette', names: ['A', 'C'] },
      { role: 'Reader', names: ['B'] },
      { role: 'Best man', names: ['D'] }
    ])
  })
})
