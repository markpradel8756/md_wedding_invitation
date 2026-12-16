-- ============================================================================
-- Migration 004: Default Wedding Configuration & Official Wedding Roles
-- NOTE: Contains ONLY official wedding settings, role templates, and TBA
-- event placeholders. Zero fake guests, zero fake RSVPs, zero fake accounts.
-- ============================================================================

-- 1. Default Wedding Settings (Mark & Desiree — Tuesday, May 11, 2027)
insert into public.wedding_settings (
  singleton_key,
  partner_one_name,
  partner_two_name,
  website_title,
  tagline,
  wedding_date,
  wedding_day_label,
  wedding_time,
  wedding_time_tba,
  timezone,
  ceremony_venue,
  ceremony_venue_tba,
  reception_venue,
  reception_venue_tba,
  rsvp_enabled,
  personal_invitation_message,
  entourage_usher_message,
  entourage_usher_question,
  background_music_title,
  background_music_artist,
  dress_code,
  love_story,
  faqs,
  section_visibility
)
values (
  'primary',
  'Mark',
  'Desiree',
  'Mark & Desiree Wedding',
  'Together, Forever Begins.',
  date '2027-05-11',
  'Tuesday',
  null,
  true,
  'Asia/Manila',
  'To be announced',
  true,
  'To be announced',
  true,
  true,
  E'Please consider this our personal invitation to be part of our special day. We haven’t included the full wedding details and program yet, as we’ll send the complete digital invitation once everything is finalized. For now, we just really want to confirm early if you’ll be able to join us and accept this special role.\n\nSince it is an out-of-town celebration, we sincerely apologize in advance that all expenses, including travel and attire, will be at your own cost. We completely understand if the distance or budget makes it tough to attend, so please feel zero pressure at all!\n\nBut having you there would truly make our day extra special. Kindly let us know as soon as possible.\n\nThank you so much. ❤️\n\nMark & Desiree',
  'Your kindness and bright smile make every moment warmer. So, before we say ‘I do,’ we want our favorite people greeting the ones we love most.',
  'Will you be one of our ushers or usherettes?',
  'Our Wedding Song',
  'Mark & Desiree',
  '{
    "title": "Formal / Semi-Formal Attire",
    "subtitle": "Kindly draw inspiration from our official wedding palette",
    "gentlemen": "Navy blue, charcoal, or champagne formal suit or barong with burnt orange or rust accents.",
    "ladies": "Floor-length or midi formal dress in navy blue, burnt orange, rust, or champagne tones. Please reserve ivory and white for the bride.",
    "notes": "Further dress code guidelines will be shared once the venue is finalized."
  }'::jsonb,
  '[
    {
      "year": "Chapter I",
      "title": "How Our Story Began",
      "description": "Every great love story starts with a quiet moment that changes everything. Mark & Desiree''s full story can be customized anytime from the admin dashboard.",
      "image_url": "/images/couple-placeholder-1.jpg"
    },
    {
      "year": "Chapter II",
      "title": "Growing Together",
      "description": "Through laughter, late-night talks, and shared adventures, two hearts found home in each other.",
      "image_url": "/images/couple-placeholder-2.jpg"
    },
    {
      "year": "May 11, 2027",
      "title": "Together, Forever Begins",
      "description": "We cannot wait to celebrate this unforgettable milestone surrounded by the family and friends we cherish most.",
      "image_url": "/images/couple-placeholder-3.jpg"
    }
  ]'::jsonb,
  '[
    {
      "question": "When and where will the wedding take place?",
      "answer": "Our wedding is set for Tuesday, May 11, 2027. The exact ceremony time, reception venue, and full program are currently to be announced and will be shared once finalized."
    },
    {
      "question": "How do I confirm my attendance and wedding role?",
      "answer": "Use the RSVP section below to search for your full name and enter your unique invitation code, or open the personalized link sent to you. You can confirm each reserved seat individually and respond to your wedding role if applicable."
    },
    {
      "question": "May I bring an additional plus-one?",
      "answer": "To keep our celebration intimate and well-prepared, we can only accommodate the specific guests listed under your reserved seats."
    },
    {
      "question": "What should I wear?",
      "answer": "We warmly encourage guests to wear formal or semi-formal attire inspired by our wedding color palette: Navy Blue, Burnt Orange, Rust, and Champagne (please reserve Ivory/White for the bride)."
    }
  ]'::jsonb,
  '{
    "love_story": true,
    "gallery": true,
    "entourage": true,
    "ceremony_details": true,
    "reception_details": true,
    "wedding_program": true,
    "venue_maps": true,
    "dress_code": true,
    "faqs": true,
    "guest_messages": true,
    "rsvp": true
  }'::jsonb
)
on conflict (singleton_key) do nothing;

-- 2. Official Wedding Roles (all 12 roles specified)
insert into public.wedding_roles (
  slug,
  name,
  is_entourage,
  show_personal_message,
  invitation_heading,
  invitation_message,
  role_question,
  is_custom_role,
  sort_order
)
values
  (
    'usher',
    'Usher',
    true,
    true,
    'A Special Request for You',
    'Your kindness and bright smile make every moment warmer. So, before we say ‘I do,’ we want our favorite people greeting the ones we love most.',
    'Will you be one of our ushers or usherettes?',
    false,
    1
  ),
  (
    'usherette',
    'Usherette',
    true,
    true,
    'A Special Request for You',
    'Your kindness and bright smile make every moment warmer. So, before we say ‘I do,’ we want our favorite people greeting the ones we love most.',
    'Will you be one of our ushers or usherettes?',
    false,
    2
  ),
  (
    'best-man',
    'Best Man',
    true,
    true,
    'Stand By My Side',
    'Through every milestone and adventure, you have been a brother and steadfast friend. I could not imagine standing at the altar without you right beside me.',
    'Will you be my Best Man?',
    false,
    3
  ),
  (
    'maid-of-honor',
    'Maid of Honor',
    true,
    true,
    'Stand By My Side',
    'You have shared my laughter, dried my tears, and cheered on our love from the very beginning. I would be honored to have you beside me on our wedding day.',
    'Will you be my Maid of Honor?',
    false,
    4
  ),
  (
    'bridesmaid',
    'Bridesmaid',
    true,
    true,
    'Walk With Us Into Forever',
    'Having your love, grace, and friendship in our lives means the world to us. We would love nothing more than for you to stand beside us as we say ‘I do.’',
    'Will you be one of our Bridesmaids?',
    false,
    5
  ),
  (
    'groomsman',
    'Groomsman',
    true,
    true,
    'Walk With Us Into Forever',
    'Your brotherhood and unwavering support have shaped so many of our happiest memories. We would be honored to have you stand with us on our big day.',
    'Will you be one of our Groomsmen?',
    false,
    6
  ),
  (
    'principal-sponsor',
    'Principal Sponsor',
    true,
    true,
    'A Blessing Upon Our Union',
    'Your wisdom, love, and example inspire the marriage we hope to build together. We humbly ask for your blessing and guidance as we begin our forever.',
    'Will you honor us by standing as our Principal Sponsor?',
    false,
    7
  ),
  (
    'secondary-sponsor',
    'Secondary Sponsor',
    true,
    true,
    'Part of Our Sacred Vows',
    'As we unite in love and faith, it would mean so much to have someone we deeply cherish take part in the cherished symbols of our ceremony.',
    'Will you be one of our Secondary Sponsors?',
    false,
    8
  ),
  (
    'flower-girl',
    'Flower Girl',
    true,
    true,
    'A Sweet Little Role',
    'With petals in hand and a joyful smile, you will help light the aisle before the bride walks down. We would love to have you sprinkle magic on our day!',
    'Will you be our Flower Girl?',
    false,
    9
  ),
  (
    'ring-bearer',
    'Ring Bearer',
    true,
    true,
    'Keeper of Our Rings',
    'We need a very special little gentleman to safely carry the symbols of our forever down the aisle. We would be thrilled to have you lead the way!',
    'Will you be our Ring Bearer?',
    false,
    10
  ),
  (
    'regular-guest',
    'Regular Guest',
    false,
    false,
    'You Are Warmly Invited',
    'Your presence in our lives is a true blessing. We would be overjoyed to celebrate the beginning of our forever with you.',
    null,
    false,
    11
  ),
  (
    'custom-role',
    'Custom Wedding Role',
    true,
    true,
    'A Special Part of Our Day',
    'You hold a cherished place in our hearts, and we would be deeply honored to have you play a meaningful role in our wedding celebration.',
    'Will you accept this special wedding role?',
    true,
    12
  )
on conflict (slug) do nothing;

-- 3. Default TBA Wedding Events (Ceremony & Reception placeholders)
insert into public.wedding_events (
  event_type,
  title,
  subtitle,
  description,
  event_time,
  venue_name,
  venue_address,
  is_tba,
  is_published,
  sort_order
)
select * from (
  values
    (
      'ceremony',
      'Wedding Ceremony',
      'The Exchange of Vows',
      'Join us as we promise forever in front of God, family, and our dearest friends. Full venue and schedule details will be announced soon.',
      'To Be Announced',
      'To Be Announced',
      'Venue location will be shared once finalized',
      true,
      true,
      1
    ),
    (
      'reception',
      'Wedding Reception',
      'Dinner, Toasts & Celebration',
      'Celebrate with us over an evening of warm dining, heartfelt toasts, and dancing under the stars. Full reception details will follow.',
      'To Be Announced',
      'To Be Announced',
      'Reception venue will be shared once finalized',
      true,
      true,
      2
    )
) as defaults(event_type, title, subtitle, description, event_time, venue_name, venue_address, is_tba, is_published, sort_order)
where not exists (select 1 from public.wedding_events);
