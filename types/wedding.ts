export type AttendanceStatus = 'pending' | 'attending' | 'declined'
export type RoleResponseStatus = 'not_applicable' | 'pending' | 'accepted' | 'declined'
export type InvitationStatus = 'pending' | 'submitted' | 'reopened'
export type AdminRole = 'super_admin' | 'admin'
export type EventType = 'ceremony' | 'reception' | 'program'
export const GALLERY_CATEGORIES = ['gallery', 'love_story'] as const
export type GalleryCategory = typeof GALLERY_CATEGORIES[number]

export interface DressCodeConfig {
  title: string
  subtitle: string
  gentlemen: string
  ladies: string
  notes: string
}

export interface MonetaryGiftConfig {
  title: string
  subtitle: string
  message: string
  thank_you_note: string
  bank_or_wallet_label: string
  account_name: string
  account_number: string
  qr_image_url: string | null
}

export interface LoveStoryItem {
  year: string
  title: string
  description: string
  image_url?: string
}

export interface FaqItem {
  question: string
  answer: string
}

export interface EntourageMemberItem {
  name: string
  role: string
}

export interface SectionVisibility {
  love_story: boolean
  gallery: boolean
  entourage: boolean
  ceremony_details: boolean
  reception_details: boolean
  wedding_program: boolean
  venue_maps: boolean
  dress_code: boolean
  monetary_gift: boolean
  faqs: boolean
  guest_messages: boolean
  rsvp: boolean
}

export interface WeddingSettings {
  id: string
  partner_one_name: string
  partner_two_name: string
  website_title: string
  tagline: string
  wedding_date: string // YYYY-MM-DD
  wedding_day_label: string
  wedding_time: string | null // HH:mm:ss or null
  wedding_time_tba: boolean
  timezone: string
  ceremony_venue: string
  ceremony_address: string | null
  ceremony_venue_tba: boolean
  reception_venue: string
  reception_address: string | null
  reception_venue_tba: boolean
  rsvp_deadline: string | null
  rsvp_enabled: boolean
  personal_invitation_message: string
  entourage_usher_message: string
  entourage_usher_question: string
  background_music_asset_id: string | null
  background_music_url: string | null
  background_music_title: string
  background_music_artist: string
  dress_code: DressCodeConfig
  monetary_gift: MonetaryGiftConfig
  love_story: LoveStoryItem[]
  faqs: FaqItem[]
  entourage_list: EntourageMemberItem[]
  section_visibility: SectionVisibility
  updated_at?: string
}

export interface WeddingRole {
  id: string
  slug: string
  name: string
  is_entourage: boolean
  show_personal_message: boolean
  invitation_heading: string
  invitation_message: string
  role_question: string | null
  is_custom_role: boolean
  sort_order: number
}

export interface WeddingEvent {
  id: string
  event_type: EventType
  title: string
  subtitle: string | null
  description: string | null
  event_time: string | null
  venue_name: string | null
  venue_address: string | null
  map_url: string | null
  map_embed_url: string | null
  is_tba: boolean
  is_published: boolean
  sort_order: number
}

export interface GalleryImage {
  id: string
  media_asset_id: string | null
  image_url: string
  title: string | null
  caption: string | null
  category: GalleryCategory
  rotation_deg: number
  is_published: boolean
  sort_order: number
}

export interface PublicGuestMessage {
  id: string
  author_name: string
  message: string
  created_at: string
}

export interface PublicEntourageEntry {
  guest_name: string
  role_name: string
  role_slug: string
  sort_order: number
}

export interface PublicSitePayload {
  configured: boolean
  settings: WeddingSettings
  roles: WeddingRole[]
  events: WeddingEvent[]
  gallery: GalleryImage[]
  messages: PublicGuestMessage[]
  entourage: PublicEntourageEntry[]
}

export interface VerifiedGuestItem {
  id: string
  first_name: string
  last_name: string
  full_name: string
  is_primary_contact: boolean
  seat_label: string | null
  role_assignment: {
    id: string
    role_id: string
    role_slug: string
    role_name: string
    display_role_title: string
    is_entourage: boolean
    show_personal_message: boolean
    invitation_heading: string
    invitation_message: string
    role_question: string | null
    role_status: 'pending' | 'accepted' | 'declined'
  } | null
  rsvp_response: {
    attendance_status: AttendanceStatus
    role_response: RoleResponseStatus
    submitted_at: string | null
  }
}

export interface VerifiedInvitationPayload {
  invitation_id: string
  invitation_code: string
  verification_token?: string
  status: InvitationStatus
  already_submitted: boolean
  rsvp_submitted_at: string | null
  rsvp_deadline_passed: boolean
  rsvp_deadline: string | null
  group: {
    id: string
    group_name: string
    household_label: string | null
    reserved_seats: number
  }
  personal_message: string | null
  show_personal_message: boolean
  guests: VerifiedGuestItem[]
  existing_message: {
    author_name: string
    message: string
    is_public: boolean
  } | null
}

export interface AdminStats {
  total_groups: number
  total_invited_guests: number
  total_reserved_seats: number
  confirmed_attendees: number
  declined_attendees: number
  pending_responses: number
  submitted_invitations: number
  total_invitations: number
  rsvp_completion_percentage: number
  accepted_wedding_roles: number
  declined_wedding_roles: number
  pending_wedding_roles: number
}

export interface AdminGuestRecord {
  id: string
  group_id: string
  first_name: string
  last_name: string
  full_name: string
  email: string | null
  phone: string | null
  is_primary_contact: boolean
  seat_label: string | null
  dietary_notes: string | null
  sort_order: number
  role_assignment: {
    id: string
    role_id: string
    role_name: string
    role_slug: string
    is_entourage: boolean
    custom_role_title: string | null
    custom_message: string | null
    role_status: 'pending' | 'accepted' | 'declined'
  } | null
  rsvp_response: {
    attendance_status: AttendanceStatus
    role_response: RoleResponseStatus
    submitted_at: string | null
  } | null
}

export interface AdminInvitationGroup {
  id: string
  group_name: string
  household_label: string | null
  reserved_seats: number
  notes: string | null
  created_at: string
  invitation: {
    id: string
    invitation_code: string
    status: InvitationStatus
    personal_message_override: string | null
    rsvp_submitted_at: string | null
    reopened_at: string | null
    viewed_at: string | null
    view_count: number
  }
  guests: AdminGuestRecord[]
  messages: Array<{
    id: string
    author_name: string
    message: string
    is_public: boolean
    is_approved: boolean
    created_at: string
  }>
}
