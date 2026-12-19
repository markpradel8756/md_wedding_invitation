import type {
  GalleryImage,
  WeddingEvent,
  WeddingRole,
  WeddingSettings
} from '~/types/wedding'

export const OFFICIAL_COLOR_PALETTE = [
  {
    name: 'Navy Blue',
    hex: '#192F4F',
    description: 'Deep twilight velvet — primary wedding backdrop & formal suits'
  },
  {
    name: 'Burnt Orange',
    hex: '#C65D32',
    description: 'Warm autumn sunset — florals, envelopes & satin accents'
  },
  {
    name: 'Rust',
    hex: '#994A32',
    description: 'Heirloom terracotta — botanical depth & ribbon highlights'
  },
  {
    name: 'Champagne',
    hex: '#E0D5B2',
    description: 'Antique gold shimmer — wax seals, trim & evening gowns'
  },
  {
    name: 'Ivory',
    hex: '#F8F5EB',
    description: 'Vintage cotton stationery — reserved for the bride'
  }
] as const

export const DEFAULT_PERSONAL_MESSAGE = `Please consider this our personal invitation to be part of our special day. We haven’t included the full wedding details and program yet, as we’ll send the complete digital invitation once everything is finalized. For now, we just really want to confirm early if you’ll be able to join us and accept this special role.

Since it is an out-of-town celebration, we sincerely apologize in advance that all expenses, including travel and attire, will be at your own cost. We completely understand if the distance or budget makes it tough to attend, so please feel zero pressure at all!

But having you there would truly make our day extra special. Kindly let us know as soon as possible.

Thank you so much. ❤️

Mark & Desiree`

export const DEFAULT_USHER_MESSAGE =
  'Your kindness and bright smile make every moment warmer. So, before we say ‘I do,’ we want our favorite people greeting the ones we love most.'

export const DEFAULT_USHER_QUESTION = 'Will you be one of our ushers or usherettes?'

export const DEFAULT_WEDDING_SETTINGS: WeddingSettings = {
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
  personal_invitation_message: DEFAULT_PERSONAL_MESSAGE,
  entourage_usher_message: DEFAULT_USHER_MESSAGE,
  entourage_usher_question: DEFAULT_USHER_QUESTION,
  background_music_asset_id: null,
  background_music_url: null,
  background_music_title: 'Our Wedding Song',
  background_music_artist: 'Mark & Desiree',
  dress_code: {
    title: 'Formal / Semi-Formal Attire',
    subtitle: 'Kindly draw inspiration from our official wedding palette',
    gentlemen: 'Navy blue, charcoal, or champagne formal suit or barong with burnt orange or rust accents.',
    ladies: 'Floor-length or midi formal dress in navy blue, burnt orange, rust, or champagne tones. Please reserve ivory and white for the bride.',
    notes: 'Further venue-specific attire notes will be shared once all wedding details are finalized.'
  },
  love_story: [
    {
      year: 'Chapter I',
      title: 'How Our Story Began',
      description: 'Every great love story starts with a quiet moment that changes everything. Mark & Desiree’s story can be personalized anytime through the admin dashboard.',
      image_url: '/images/couple-placeholder-1.jpg'
    },
    {
      year: 'Chapter II',
      title: 'Growing Together',
      description: 'Through laughter, shared dreams, and countless memories, two hearts found their forever home in one another.',
      image_url: '/images/couple-placeholder-2.jpg'
    },
    {
      year: 'May 11, 2027',
      title: 'Together, Forever Begins',
      description: 'We look forward to celebrating this milestone surrounded by the family and friends who have filled our lives with warmth.',
      image_url: '/images/couple-placeholder-3.jpg'
    }
  ],
  faqs: [
    {
      question: 'When and where will the wedding take place?',
      answer: 'Our wedding is set for Tuesday, May 11, 2027 (Asia/Manila). Exact ceremony time, reception venue, and program details are currently to be announced and will be shared once finalized.'
    },
    {
      question: 'How do I confirm my attendance and wedding role?',
      answer: 'Use the RSVP section to enter your full name and unique invitation code, or open the personalized invitation link sent directly to you. You may confirm each reserved seat individually and accept or decline any assigned wedding role.'
    },
    {
      question: 'May I bring an additional guest or plus-one?',
      answer: 'To keep our celebration intimate and well-prepared, we can only accommodate the specific guests named under your reserved seats.'
    },
    {
      question: 'What should I wear?',
      answer: 'We kindly encourage formal or semi-formal attire inspired by our wedding colors: Navy Blue, Burnt Orange, Rust, and Champagne. Please reserve Ivory and White for the bride.'
    }
  ],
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
    faqs: true,
    guest_messages: true,
    rsvp: true
  }
}

export const DEFAULT_HERO_POLAROIDS: GalleryImage[] = [
  {
    id: 'placeholder-polaroid-1',
    media_asset_id: null,
    image_url: '/images/couple-placeholder-1.jpg',
    title: 'Mark & Desiree',
    caption: 'Golden Hour • Replaceable Photo',
    category: 'hero_polaroid',
    rotation_deg: -6,
    is_published: true,
    sort_order: 1
  },
  {
    id: 'placeholder-polaroid-2',
    media_asset_id: null,
    image_url: '/images/couple-placeholder-2.jpg',
    title: 'Hand in Hand',
    caption: 'Always & Forever',
    category: 'hero_polaroid',
    rotation_deg: 5,
    is_published: true,
    sort_order: 2
  },
  {
    id: 'placeholder-polaroid-3',
    media_asset_id: null,
    image_url: '/images/couple-placeholder-3.jpg',
    title: 'Cheers to Forever',
    caption: 'May 11, 2027',
    category: 'hero_polaroid',
    rotation_deg: -3,
    is_published: true,
    sort_order: 3
  }
]

export const DEFAULT_WEDDING_EVENTS: WeddingEvent[] = [
  {
    id: 'default-ceremony',
    event_type: 'ceremony',
    title: 'Wedding Ceremony',
    subtitle: 'The Exchange of Vows',
    description: 'Join us as we promise forever in front of Jehovah, family, and our dearest friends. Full venue and schedule details will be announced soon.',
    event_time: 'To Be Announced',
    venue_name: 'To Be Announced',
    venue_address: 'Ceremony location will be shared once finalized',
    map_url: null,
    map_embed_url: null,
    is_tba: true,
    is_published: true,
    sort_order: 1
  },
  {
    id: 'default-reception',
    event_type: 'reception',
    title: 'Wedding Reception',
    subtitle: 'Dinner, Toasts & Celebration',
    description: 'Celebrate with us over an evening of warm dining, heartfelt toasts, and dancing under the stars. Full reception details will follow.',
    event_time: 'To Be Announced',
    venue_name: 'To Be Announced',
    venue_address: 'Reception location will be shared once finalized',
    map_url: null,
    map_embed_url: null,
    is_tba: true,
    is_published: true,
    sort_order: 2
  }
]

export const DEFAULT_WEDDING_ROLES: WeddingRole[] = [
  {
    id: 'role-usher',
    slug: 'usher',
    name: 'Usher',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'A Special Request for You',
    invitation_message: DEFAULT_USHER_MESSAGE,
    role_question: DEFAULT_USHER_QUESTION,
    is_custom_role: false,
    sort_order: 1
  },
  {
    id: 'role-usherette',
    slug: 'usherette',
    name: 'Usherette',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'A Special Request for You',
    invitation_message: DEFAULT_USHER_MESSAGE,
    role_question: DEFAULT_USHER_QUESTION,
    is_custom_role: false,
    sort_order: 2
  },
  {
    id: 'role-best-man',
    slug: 'best-man',
    name: 'Best Man',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Stand By My Side',
    invitation_message: 'Through every milestone and adventure, you have been a brother and steadfast friend. I could not imagine standing at the altar without you right beside me.',
    role_question: 'Will you be my Best Man?',
    is_custom_role: false,
    sort_order: 3
  },
  {
    id: 'role-maid-of-honor',
    slug: 'maid-of-honor',
    name: 'Maid of Honor',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Stand By My Side',
    invitation_message: 'You have shared my laughter, dried my tears, and cheered on our love from the very beginning. I would be honored to have you beside me on our wedding day.',
    role_question: 'Will you be my Maid of Honor?',
    is_custom_role: false,
    sort_order: 4
  },
  {
    id: 'role-bridesmaid',
    slug: 'bridesmaid',
    name: 'Bridesmaid',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Walk With Us Into Forever',
    invitation_message: 'Having your love, grace, and friendship in our lives means the world to us. We would love nothing more than for you to stand beside us as we say ‘I do.’',
    role_question: 'Will you be one of our Bridesmaids?',
    is_custom_role: false,
    sort_order: 5
  },
  {
    id: 'role-groomsman',
    slug: 'groomsman',
    name: 'Groomsman',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Walk With Us Into Forever',
    invitation_message: 'Your brotherhood and unwavering support have shaped so many of our happiest memories. We would be honored to have you stand with us on our big day.',
    role_question: 'Will you be one of our Groomsmen?',
    is_custom_role: false,
    sort_order: 6
  },
  {
    id: 'role-principal-sponsor',
    slug: 'principal-sponsor',
    name: 'Principal Sponsor',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'A Blessing Upon Our Union',
    invitation_message: 'Your wisdom, love, and example inspire the marriage we hope to build together. We humbly ask for your blessing and guidance as we begin our forever.',
    role_question: 'Will you honor us by standing as our Principal Sponsor?',
    is_custom_role: false,
    sort_order: 7
  },
  {
    id: 'role-secondary-sponsor',
    slug: 'secondary-sponsor',
    name: 'Secondary Sponsor',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Part of Our Sacred Vows',
    invitation_message: 'As we unite in love and faith, it would mean so much to have someone we deeply cherish take part in the cherished symbols of our ceremony.',
    role_question: 'Will you be one of our Secondary Sponsors?',
    is_custom_role: false,
    sort_order: 8
  },
  {
    id: 'role-flower-girl',
    slug: 'flower-girl',
    name: 'Flower Girl',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'A Sweet Little Role',
    invitation_message: 'With petals in hand and a joyful smile, you will help light the aisle before the bride walks down. We would love to have you sprinkle magic on our day!',
    role_question: 'Will you be our Flower Girl?',
    is_custom_role: false,
    sort_order: 9
  },
  {
    id: 'role-ring-bearer',
    slug: 'ring-bearer',
    name: 'Ring Bearer',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'Keeper of Our Rings',
    invitation_message: 'We need a very special little gentleman to safely carry the symbols of our forever down the aisle. We would be thrilled to have you lead the way!',
    role_question: 'Will you be our Ring Bearer?',
    is_custom_role: false,
    sort_order: 10
  },
  {
    id: 'role-regular-guest',
    slug: 'regular-guest',
    name: 'Regular Guest',
    is_entourage: false,
    show_personal_message: false,
    invitation_heading: 'You Are Warmly Invited',
    invitation_message: 'Your presence in our lives is a true blessing. We would be overjoyed to celebrate the beginning of our forever with you.',
    role_question: null,
    is_custom_role: false,
    sort_order: 11
  },
  {
    id: 'role-custom',
    slug: 'custom-role',
    name: 'Custom Wedding Role',
    is_entourage: true,
    show_personal_message: true,
    invitation_heading: 'A Special Part of Our Day',
    invitation_message: 'You hold a cherished place in our hearts, and we would be deeply honored to have you play a meaningful role in our wedding celebration.',
    role_question: 'Will you accept this special wedding role?',
    is_custom_role: true,
    sort_order: 12
  }
]
