import type { PublicSitePayload } from '~/types/wedding'

export function useWeddingSite() {
  return useAsyncData<PublicSitePayload>('wedding-site-data', () => $fetch('/api/site'), {
    default: () => ({
      configured: false,
      settings: {
        id: 'default-settings',
        partner_one_name: 'Mark',
        partner_two_name: 'Desiree',
        website_title: 'Mark & Desiree Wedding',
        tagline: 'Together, Forever Begins.',
        wedding_date: '2027-05-11',
        wedding_day_label: 'Tuesday',
        wedding_time: null,
        wedding_time_tba: true,
        timezone: 'Asia/Manila',
        ceremony_venue: 'To be announced',
        ceremony_address: null,
        ceremony_venue_tba: true,
        reception_venue: 'To be announced',
        reception_address: null,
        reception_venue_tba: true,
        rsvp_deadline: null,
        rsvp_enabled: true,
        personal_invitation_message: '',
        entourage_usher_message: '',
        entourage_usher_question: '',
        background_music_asset_id: null,
        background_music_url: null,
        background_music_title: 'Our Wedding Song',
        background_music_artist: 'Mark & Desiree',
        dress_code: {
          title: 'Formal / Semi-Formal Attire',
          subtitle: 'Kindly draw inspiration from our official wedding palette',
          gentlemen: '',
          ladies: '',
          notes: ''
        },
        monetary_gift: {
          title: 'A Note on Gifts',
          subtitle: 'Your presence is truly the greatest gift of all',
          message: '',
          thank_you_note: '',
          bank_or_wallet_label: '',
          account_name: '',
          account_number: '',
          qr_image_url: null
        },
        love_story: [],
        faqs: [],
        entourage_list: [],
        section_visibility: {
          love_story: true,
          gallery: true,
          entourage: true,
          ceremony_details: true,
          reception_details: true,
          wedding_program: true,
          venue_maps: true,
          dress_code: true,
          monetary_gift: true,
          faqs: true,
          guest_messages: true,
          rsvp: true
        }
      },
      roles: [],
      events: [],
      gallery: [],
      messages: [],
      entourage: []
    })
  })
}

export function formatWeddingDate(isoDate: string): string {
  const parts = isoDate.split('-').map((n) => Number.parseInt(n, 10))
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return 'May 11, 2027'
  }
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ]
  const month = months[parts[1] - 1] || 'May'
  return `${month} ${parts[2]}, ${parts[0]}`
}
