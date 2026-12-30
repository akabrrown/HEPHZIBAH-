import crypto from "node:crypto";

export const DEFAULT_OWNER_ID = "11111111-1111-4111-8111-111111111111";
export const DEFAULT_CONTENT_ADMIN_ID = "22222222-2222-4222-8222-222222222222";
export const DEFAULT_BOOKINGS_ADMIN_ID = "33333333-3333-4333-8333-333333333333";

function generateEphemeralBase32(bytesLen = 10): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bytes = crypto.randomBytes(bytesLen);
  let out = "";
  for (const b of bytes) {
    out += alphabet[b % alphabet.length] ?? "A";
  }
  return out;
}

declare global {
  var __hephzibahEphemeralSeedPass: string | undefined;
  var __hephzibahEphemeralSeedTotp: Record<string, string> | undefined;
}

/**
 * Reads local dev/test admin password from environment or generates a process-scoped
 * ephemeral random string. Never returns a hardcoded repository credential.
 */
export function getSeedAdminPassword(): string {
  const fromEnv = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (fromEnv) return fromEnv;
  if (!globalThis.__hephzibahEphemeralSeedPass) {
    globalThis.__hephzibahEphemeralSeedPass = `Ephemeral#${crypto.randomBytes(12).toString("base64url")}`;
  }
  return globalThis.__hephzibahEphemeralSeedPass;
}

/**
 * Reads local dev/test TOTP base32 secret from envKey or generates a process-scoped
 * ephemeral base32 secret. Zero static TOTP secrets are committed to source.
 */
export function getSeedTotpSecret(envKey: string): string {
  const fromEnv = process.env[envKey]?.trim();
  if (fromEnv) return fromEnv;
  if (!globalThis.__hephzibahEphemeralSeedTotp) {
    globalThis.__hephzibahEphemeralSeedTotp = {};
  }
  if (!globalThis.__hephzibahEphemeralSeedTotp[envKey]) {
    globalThis.__hephzibahEphemeralSeedTotp[envKey] = generateEphemeralBase32(10);
  }
  return globalThis.__hephzibahEphemeralSeedTotp[envKey]!;
}

export const EXTRA_SEED_SQL = `
-- Seed default site settings (id = 1 singleton)
insert into site_settings (
  id, business_name, contact_email, whatsapp_e164, phone_e164, address_text,
  social, min_lead_days, max_advance_days, quote_validity_days, budget_bands
) values (
  1,
  'Hephzibah Media',
  'desk@hephzibahmedia.com',
  '+233240000000',
  '+233302000000',
  'Ring Road Central, Accra, Ghana',
  '{"instagram":"https://www.instagram.com/hephzibahphotography_","tiktok":"https://www.tiktok.com/@hephzibah_photography?_r=1&_t=ZS-9BTfXSCc6bf","youtube":"https://youtube.com/@hephzibahmedia","momo_number":"","bank_details":""}'::jsonb,
  3,
  540,
  7,
  '["Under GHS 3,000","GHS 3,000 - 6,000","GHS 6,000 - 12,000","Above GHS 12,000","Not sure yet"]'::jsonb
) on conflict (id) do nothing;

-- Seed versioned legal documents (v1.0)
insert into legal_documents (slug, version, title, body_md, effective_at, summary_of_changes) values
(
  'privacy',
  '1.0',
  'Privacy Policy',
  '## Plain-language summary
We collect only the details needed to review your booking request, send an itemised quote, and turn up on the day. We do not run ad trackers or sell your contact details.

## 1. Who handles your data
Hephzibah Media (Accra, Ghana) is the data controller for booking requests and contact enquiries submitted through this website, in line with the Data Protection Act, 2012 (Act 843).

## 2. What we collect and why
- **Booking requests:** Your name, phone number, email address, event date or design deadline, venue or brief, and reference links. We use these to check crew availability, prepare your quote, and coordinate delivery.
- **Contact enquiries:** Your name, email, optional phone number, and message so we can reply.
- **Technical logs:** Short-lived server request IDs for security and uptime checks. Version 1 sets no non-essential cookies and uses no third-party analytics trackers.

## 3. Service providers
We rely on managed infrastructure providers (hosting, PostgreSQL database, image delivery, transactional email, and bot protection) to operate this service reliably. Data may be processed outside Ghana under standard vendor data-processing terms.

## 4. How long we keep your details
Personal contact details on closed bookings (completed, declined, cancelled, or expired) are anonymised after 24 months, while financial quote totals and payment records are retained without personal contact fields for accounting compliance. Contact enquiries are removed after 12 months.

## 5. Portfolio consent
We never publish photographs, films, or design work showing identifiable people or private family occasions without explicit written client consent. You may withdraw consent at any time by emailing us.

## 6. Your rights
Under Act 843, you may ask to view, correct, or erase your personal data by emailing desk@hephzibahmedia.com.',
  '2026-11-01T00:00:00Z',
  'Initial launch policy.'
),
(
  'terms',
  '1.0',
  'Terms and Conditions',
  '## Plain-language summary
These terms govern use of the Hephzibah Media website and how commissioned photography, videography, and graphic design work is delivered and licensed.

## 1. Website use and booking requests
Submitting a booking request through this website does not lock a date or form a binding contract. A booking is only confirmed once you accept an itemised quote, pay the agreed deposit, and receive written confirmation from us.

## 2. Scope of services
Deliverables, crew hours, turnaround times, and revision rounds are stated on each itemised quote. Requests outside the agreed hours or deliverable list require a written variation.

## 3. Copyright and usage rights
Commissioned photography, video, and graphic design licences are governed by the Copyright Act, 2005 (Act 690) and your accepted quote. Clients receive a personal or stated commercial licence upon full payment. Hephzibah Media only features commissioned work in its public portfolio where client consent has been granted.

## 4. Client responsibilities
For events, the client is responsible for securing venue permissions and informing guests where photography or filming is taking place. For design jobs, the client warrants they hold rights to any supplied text, fonts, or logos.

## 5. Liability
If illness, equipment failure, or circumstances beyond reasonable control prevent coverage, our maximum liability is limited to a full refund of fees paid for the unfulfilled portion.',
  '2026-11-01T00:00:00Z',
  'Initial launch terms.'
),
(
  'booking-policy',
  '1.0',
  'Booking, Cancellation and Refund Policy',
  '## Plain-language summary
A date is held only when your deposit is received and confirmed by our team. Quotes stay valid for 7 days unless stated otherwise.

## 1. Quotes and validity
Every booking request is reviewed within one working day. Itemised quotes show exact deliverables, total cost in Ghana Cedis (GHS), the required deposit, and the expiry date (default 7 days). Prices on an issued quote are frozen even if public package prices change later.

## 2. Securing a date
One crew serves one photography or videography job per time window. Sending or accepting a quote does not block the calendar publicly; your date is reserved only after the deposit is recorded and your booking moves to Confirmed.

## 3. Deposits and balance payments
Deposits are paid via Mobile Money or bank transfer using the instructions shown on your status page. The remaining balance is due as stated on your quote prior to final gallery or master file release.

## 4. Rescheduling and cancellations
- You may cancel a request or booking at any time from your private booking status link or via WhatsApp.
- Cancelling before a deposit is paid carries no fee.
- Once a date is confirmed with a deposit, refunds or date transfers depend on notice given and unrecoverable crew or preparation costs. Contact our desk promptly so we can review alternatives.

## 5. Rush requests
Online booking enforces a minimum 3-day lead time. If your event or deadline is sooner, message us directly on WhatsApp so we can check immediate crew availability.',
  '2026-11-01T00:00:00Z',
  'Initial launch booking policy.'
)
on conflict (slug, version) do nothing;

-- Seed packages across services (prices in integer pesewas: 100 pesewas = 1 GHS)
insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000001'::uuid,
  id,
  'Ceremony Only Coverage',
  'Focused coverage for church, mosque, court, or family hall ceremonies in Accra.',
  280000,
  4.0,
  array['1 lead photographer', 'Up to 4 hours on location', '180+ colour-graded photographs', 'Private online delivery within 7 working days'],
  false,
  10
from services where slug = 'event-photography'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000002'::uuid,
  id,
  'Full-Day Wedding & Reception',
  'Unrushed documentation from bridal preparation through the final reception dance.',
  580000,
  10.0,
  array['2 photographers', 'Up to 10 hours coverage', '450+ edited high-resolution frames', 'Next-day preview set of 15 frames', 'Online delivery within 14 working days'],
  true,
  20
from services where slug = 'event-photography'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000003'::uuid,
  id,
  'Studio Portrait Session',
  'Clean, directed studio or location portraits for professionals and families.',
  120000,
  2.0,
  array['Up to 2 hours session time', '25 retouched high-resolution portraits', '3 outfit or backdrop looks', 'Delivery within 5 working days'],
  false,
  10
from services where slug = 'portrait-photography'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000004'::uuid,
  id,
  'Commercial Product Set',
  'Consistent studio lighting and clean colour accuracy for menus and online catalogues.',
  180000,
  4.0,
  array['Up to 15 styled product frames', 'Consistent white or dark-surface backgrounds', 'Web and print export sizes', 'Delivery within 5 working days'],
  false,
  10
from services where slug = 'product-photography'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000005'::uuid,
  id,
  'Ceremony Film & Highlight Reel',
  'Multi-camera audio and cinema coverage capturing speeches, vows, and music cleanly.',
  620000,
  8.0,
  array['2 camera operators with dedicated audio capture', '5-minute graded highlight film', 'Full-length edited ceremony cut', '4K digital delivery within 21 working days'],
  true,
  10
from services where slug = 'event-videography'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000006'::uuid,
  id,
  'Performance Music Video',
  'Pre-production treatment, cinema lighting, and colour grade for artists.',
  750000,
  10.0,
  array['Director treatment and shot list', 'Single full-day shoot in Greater Accra', '4K cinema edit and colour grade', 'Vertical teaser cut for social channels'],
  false,
  10
from services where slug = 'music-video'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000007'::uuid,
  id,
  'Brand Documentary Short',
  'Founder interviews and workplace b-roll shaped for corporate campaigns.',
  480000,
  6.0,
  array['Pre-shoot interview planning call', '3-minute master brand film', '30-second social cutdown', 'Licensed audio and clean subtitles'],
  false,
  10
from services where slug = 'brand-promo-video'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000008'::uuid,
  id,
  'Complete Identity System',
  'Primary mark, monochrome variations, typography rules, and usage sheets.',
  250000,
  null,
  array['2 initial logo directions', 'Up to 3 revision rounds', 'Vector SVG, EPS, PDF, and PNG exports', 'Concise brand colour and type sheet'],
  true,
  10
from services where slug = 'logo-and-brand-identity'
on conflict (id) do nothing;

insert into packages (id, service_id, name, summary, price_minor, duration_hours, deliverables, is_featured, sort_order)
select
  'a1000000-0000-4000-8000-000000000009'::uuid,
  id,
  'Event Flyer & Social Suite',
  'Print-ready posters plus sized assets for WhatsApp status and Instagram.',
  95000,
  null,
  array['A3/A4 print-ready CMYK PDF', 'Square and 4:5 Instagram feed sizes', '9:16 WhatsApp Status and story cut', '2 revision rounds included'],
  false,
  10
from services where slug = 'flyers-and-posters'
on conflict (id) do nothing;

-- Update starting prices on services to reflect active packages
update services s
   set starting_price_minor = sub.min_price
  from (
    select service_id, min(price_minor) as min_price
      from packages
     where is_active
     group by service_id
  ) sub
 where s.id = sub.service_id
   and s.starting_price_minor is null;

-- Seed FAQs
insert into faqs (id, question, answer, sort_order, is_published) values
(
  'e1000000-0000-4000-8000-000000000001'::uuid,
  'How does booking work and when is my date secured?',
  'Send a request using the four-step booking form. We review crew availability and reply within one working day with an itemised quote in Ghana Cedis. Your date is reserved only after you accept the quote and pay the deposit shown on your status page.',
  10,
  true
),
(
  'e1000000-0000-4000-8000-000000000002'::uuid,
  'How do we pay deposits and balances?',
  'Deposits are paid by MTN Mobile Money or bank transfer using the studio details displayed once you accept a quote. Send your payment reference on WhatsApp so our desk can record it and confirm your booking.',
  20,
  true
),
(
  'e1000000-0000-4000-8000-000000000003'::uuid,
  'How long does delivery take after an event or design brief?',
  'Portrait sessions and graphic design jobs typically deliver within 5 working days. Full-day event photography galleries deliver within 7 to 14 working days, and multi-camera event films within 21 working days.',
  30,
  true
),
(
  'e1000000-0000-4000-8000-000000000004'::uuid,
  'Will our photos or videos appear publicly on your website?',
  'Never without your consent. We ask explicitly before publishing any private family event, memorial, or portrait on our portfolio, and you can withdraw consent at any time.',
  40,
  true
),
(
  'e1000000-0000-4000-8000-000000000005'::uuid,
  'What happens if we need to reschedule or cancel?',
  'You can cancel any open request from your private status link. If a confirmed date needs to move due to family or venue changes, message us on WhatsApp as early as possible so we can check alternative dates under our Booking Policy.',
  50,
  true
)
on conflict (id) do nothing;

-- Seed Face of PUSAG photography collection (imported from https://hephzibahphotography.pixieset.com/faceofpusag/)
insert into portfolio_items (
  id, kind, slug, title, summary, location_text, shot_on,
  status, is_featured, sort_order, client_consent_to_publish, consent_note, published_at
) values (
  'f1000000-0000-4000-8000-000000000001'::uuid,
  'photography',
  'face-of-pusag',
  'Face of PUSAG',
  'Official event and portrait coverage from Face of PUSAG by Hephzibah Photography.',
  'Accra',
  '2026-11-07',
  'published',
  true,
  1,
  true,
  'Imported from https://hephzibahphotography.pixieset.com/faceofpusag/',
  now()
) on conflict (id) do nothing;

insert into media_assets (
  id, portfolio_item_id, type, position, is_cover, cloudinary_public_id, width, height, alt_text
) values
  ('f2000000-0000-4000-8000-000000000001'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 0, true, 'https://images.pixieset.com/263376621/4062c6077f77bd0ffc75b752946f7ce3-cover-large.jpg', 1600, 1067, 'Face of PUSAG cover portrait'),
  ('f2000000-0000-4000-8000-000000000002'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 1, false, 'https://images.pixieset.com/263376621/a2e2a37692160fcf696945a4c1cc12d2-large.jpg', 1600, 1067, 'Face of PUSAG photo 2'),
  ('f2000000-0000-4000-8000-000000000003'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 2, false, 'https://images.pixieset.com/263376621/3da9f093af89c76b23f81d19f58cf937-large.jpg', 1600, 1067, 'Face of PUSAG photo 3'),
  ('f2000000-0000-4000-8000-000000000004'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 3, false, 'https://images.pixieset.com/263376621/25c41ab2c0e1de022ded46b34929b279-large.jpg', 1600, 1067, 'Face of PUSAG photo 4'),
  ('f2000000-0000-4000-8000-000000000005'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 4, false, 'https://images.pixieset.com/263376621/4685bb4061eff9e36c0afb962fd443ca-large.jpg', 1600, 1067, 'Face of PUSAG photo 5'),
  ('f2000000-0000-4000-8000-000000000006'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 5, false, 'https://images.pixieset.com/263376621/d2e6badcf2eafe6fba0c16ce6cc2f1fa-large.jpg', 1600, 1067, 'Face of PUSAG photo 6'),
  ('f2000000-0000-4000-8000-000000000007'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 6, false, 'https://images.pixieset.com/263376621/66e197d33c16148a3879f64247e1a979-large.jpg', 1600, 1067, 'Face of PUSAG photo 7'),
  ('f2000000-0000-4000-8000-000000000008'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 7, false, 'https://images.pixieset.com/263376621/57aa5b30e106f20213e380a1f2ac48b9-large.jpg', 1600, 1067, 'Face of PUSAG photo 8'),
  ('f2000000-0000-4000-8000-000000000009'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 8, false, 'https://images.pixieset.com/263376621/2e8b82c2e559cbf2a12247a278c03616-large.jpg', 1600, 1067, 'Face of PUSAG photo 9'),
  ('f2000000-0000-4000-8000-000000000010'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 9, false, 'https://images.pixieset.com/263376621/830c6881ddbfa049461329c1260ba4d0-large.jpg', 1600, 1067, 'Face of PUSAG photo 10'),
  ('f2000000-0000-4000-8000-000000000011'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 10, false, 'https://images.pixieset.com/263376621/d98ebe348546065f3aa86b99d788e0fd-large.jpg', 1600, 1067, 'Face of PUSAG photo 11'),
  ('f2000000-0000-4000-8000-000000000012'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 11, false, 'https://images.pixieset.com/263376621/ae125d7d3cb46025ea5cfb832b4c94c3-large.jpg', 1600, 1067, 'Face of PUSAG photo 12'),
  ('f2000000-0000-4000-8000-000000000013'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 12, false, 'https://images.pixieset.com/263376621/574234cae06aa61f47c7f76d270091b4-large.jpg', 1600, 1067, 'Face of PUSAG photo 13'),
  ('f2000000-0000-4000-8000-000000000014'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 13, false, 'https://images.pixieset.com/263376621/880c60ffd30c911314ffc62118adfd12-large.jpg', 1600, 1067, 'Face of PUSAG photo 14'),
  ('f2000000-0000-4000-8000-000000000015'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 14, false, 'https://images.pixieset.com/263376621/8fcda53d90dc105d8ad61e34517c3678-large.jpg', 1600, 1067, 'Face of PUSAG photo 15'),
  ('f2000000-0000-4000-8000-000000000016'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 15, false, 'https://images.pixieset.com/263376621/5110bfa8a300667b74d33a15f92987ae-large.jpg', 1600, 1067, 'Face of PUSAG photo 16'),
  ('f2000000-0000-4000-8000-000000000017'::uuid, 'f1000000-0000-4000-8000-000000000001'::uuid, 'image', 16, false, 'https://images.pixieset.com/263376621/4041a5e2ca78aa599e0b3a7f2141f9ad-large.jpg', 1600, 1067, 'Face of PUSAG photo 17')
on conflict (id) do nothing;

-- Seed Studio Rich, UPSA Graduation, Hephzibah Photos, and Face of NUGS 2026 Finals
insert into portfolio_items (
  id, kind, slug, title, summary, location_text, shot_on,
  status, is_featured, sort_order, client_consent_to_publish, consent_note, published_at
) values
(
  'f1000000-0000-4000-8000-000000000002'::uuid,
  'photography',
  'studio-rich',
  'Studio Rich',
  'Studio portrait and editorial lighting session by Hephzibah Media.',
  'Accra',
  '2026-05-02',
  'published',
  true,
  2,
  true,
  'Imported from https://richhero.pixieset.com/studiorich/',
  now()
),
(
  'f1000000-0000-4000-8000-000000000003'::uuid,
  'photography',
  'upsa-graduation',
  'UPSA Graduation',
  'Second session graduation portraits and family celebration coverage at UPSA, Accra.',
  'Accra',
  null,
  'published',
  true,
  3,
  true,
  'Imported from https://hephzibahmedia49.pixieset.com/upsa2ndsessiongradution/',
  now()
),
(
  'f1000000-0000-4000-8000-000000000004'::uuid,
  'photography',
  'face-of-nugs-2026-finals',
  'Face of NUGS 2026 Finals',
  'Main stage, runway, and crowning moments from the Face of NUGS 2026 Finals.',
  'Accra',
  '2026-10-31',
  'published',
  true,
  4,
  true,
  'Imported from https://hephzibahmedia49.pixieset.com/faceofnugs2026finals/',
  now()
),
(
  'f1000000-0000-4000-8000-000000000005'::uuid,
  'photography',
  'hephzibah-photos',
  'Hephzibah Studio Highlights',
  'Selected portrait and event frames from the Hephzibah Media archive.',
  'Accra',
  null,
  'published',
  false,
  5,
  true,
  'Imported from https://hephzibahmedia49.pixieset.com/hephzibaphotos/',
  now()
) on conflict (id) do nothing;

insert into media_assets (
  id, portfolio_item_id, type, position, is_cover, cloudinary_public_id, width, height, alt_text
) values
  -- Studio Rich (17 photos)
  ('f2000000-0000-4000-8000-000000000101'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 0, true, 'https://images.pixieset.com/909149311/ba1b8813f698bfeb27bba1feb4261275-cover.jpg', 1600, 1067, 'Studio Rich cover portrait'),
  ('f2000000-0000-4000-8000-000000000102'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 1, false, 'https://images.pixieset.com/909149311/e96cc2763851262f27144a0a3717a10d-large.jpg', 1600, 1067, 'Studio Rich portrait 2'),
  ('f2000000-0000-4000-8000-000000000103'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 2, false, 'https://images.pixieset.com/909149311/b7a5eeed375406b8413d85c8ae43e943-large.jpg', 1600, 1067, 'Studio Rich portrait 3'),
  ('f2000000-0000-4000-8000-000000000104'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 3, false, 'https://images.pixieset.com/909149311/00a74b6f4469cad4cda1cfba60d752a2-large.jpg', 1600, 1067, 'Studio Rich portrait 4'),
  ('f2000000-0000-4000-8000-000000000105'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 4, false, 'https://images.pixieset.com/909149311/a2149d4410a60d75aaee5b47a035274e-large.jpg', 1600, 1067, 'Studio Rich portrait 5'),
  ('f2000000-0000-4000-8000-000000000106'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 5, false, 'https://images.pixieset.com/909149311/da1b379e79acdb92e5914f0a974bab69-large.jpg', 1600, 1067, 'Studio Rich portrait 6'),
  ('f2000000-0000-4000-8000-000000000107'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 6, false, 'https://images.pixieset.com/909149311/64bbf522caea721a207992ba968254c4-large.jpg', 1600, 1067, 'Studio Rich portrait 7'),
  ('f2000000-0000-4000-8000-000000000108'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 7, false, 'https://images.pixieset.com/909149311/de5c328f29555e221cb7712cead90850-large.jpg', 1600, 1067, 'Studio Rich portrait 8'),
  ('f2000000-0000-4000-8000-000000000109'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 8, false, 'https://images.pixieset.com/909149311/79b27a62d4f71f33cb9c7edc54987f91-large.jpg', 1600, 1067, 'Studio Rich portrait 9'),
  ('f2000000-0000-4000-8000-000000000110'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 9, false, 'https://images.pixieset.com/909149311/42938938bb5e86fe8bacfad931ff6e32-large.jpg', 1600, 1067, 'Studio Rich portrait 10'),
  ('f2000000-0000-4000-8000-000000000111'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 10, false, 'https://images.pixieset.com/909149311/6fe43274d6ee3c39c5d6cbd442250f44-large.jpg', 1600, 1067, 'Studio Rich portrait 11'),
  ('f2000000-0000-4000-8000-000000000112'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 11, false, 'https://images.pixieset.com/909149311/1875de310874c0b365699a98f0248716-large.jpg', 1600, 1067, 'Studio Rich portrait 12'),
  ('f2000000-0000-4000-8000-000000000113'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 12, false, 'https://images.pixieset.com/909149311/9c3d12f91a594b87c1d4888a2e519014-large.jpg', 1600, 1067, 'Studio Rich portrait 13'),
  ('f2000000-0000-4000-8000-000000000114'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 13, false, 'https://images.pixieset.com/909149311/483c79dcd3621bbe199fea03b10d3c73-large.jpg', 1600, 1067, 'Studio Rich portrait 14'),
  ('f2000000-0000-4000-8000-000000000115'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 14, false, 'https://images.pixieset.com/909149311/74fa68424e301090236af65a6ea9df69-large.jpg', 1600, 1067, 'Studio Rich portrait 15'),
  ('f2000000-0000-4000-8000-000000000116'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 15, false, 'https://images.pixieset.com/909149311/539ba718c5873c40332a0587659b479d-large.jpg', 1600, 1067, 'Studio Rich portrait 16'),
  ('f2000000-0000-4000-8000-000000000117'::uuid, 'f1000000-0000-4000-8000-000000000002'::uuid, 'image', 16, false, 'https://images.pixieset.com/909149311/a6da61ef2711df27ac39d56110d8867f-large.jpg', 1600, 1067, 'Studio Rich portrait 17'),

  -- UPSA Graduation (17 photos)
  ('f2000000-0000-4000-8000-000000000201'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 0, true, 'https://images.pixieset.com/004665521/378c0b5289d94d59d8ef4ba91c523643-cover.jpg', 1600, 1067, 'UPSA Graduation cover portrait'),
  ('f2000000-0000-4000-8000-000000000202'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 1, false, 'https://images.pixieset.com/004665521/0613d7969ba47a76cecd2b0565ff3529-large.jpg', 1600, 1067, 'UPSA Graduation photo 2'),
  ('f2000000-0000-4000-8000-000000000203'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 2, false, 'https://images.pixieset.com/004665521/5352f88203294b44389c40222e57ce2b-large.jpg', 1600, 1067, 'UPSA Graduation photo 3'),
  ('f2000000-0000-4000-8000-000000000204'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 3, false, 'https://images.pixieset.com/004665521/841902d8ecadc4a1090b0605faf9b20f-large.jpg', 1600, 1067, 'UPSA Graduation photo 4'),
  ('f2000000-0000-4000-8000-000000000205'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 4, false, 'https://images.pixieset.com/004665521/ed06438e6ab3f2d535c1b87bcf0aae5f-large.jpg', 1600, 1067, 'UPSA Graduation photo 5'),
  ('f2000000-0000-4000-8000-000000000206'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 5, false, 'https://images.pixieset.com/004665521/1a6ed2c7a1eb78c1a46d429ab4c37451-large.jpg', 1600, 1067, 'UPSA Graduation photo 6'),
  ('f2000000-0000-4000-8000-000000000207'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 6, false, 'https://images.pixieset.com/004665521/b7b61a592c68468d5f795d5c275b6b7f-large.jpg', 1600, 1067, 'UPSA Graduation photo 7'),
  ('f2000000-0000-4000-8000-000000000208'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 7, false, 'https://images.pixieset.com/004665521/2e723b980fe3a6aaef7d8deaae581c90-large.jpg', 1600, 1067, 'UPSA Graduation photo 8'),
  ('f2000000-0000-4000-8000-000000000209'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 8, false, 'https://images.pixieset.com/004665521/4c7d5ea8c55af9a30fd34a1c69aa056c-large.jpg', 1600, 1067, 'UPSA Graduation photo 9'),
  ('f2000000-0000-4000-8000-000000000210'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 9, false, 'https://images.pixieset.com/004665521/2f4abc2ed3dd048576aaf7ac26717549-large.jpg', 1600, 1067, 'UPSA Graduation photo 10'),
  ('f2000000-0000-4000-8000-000000000211'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 10, false, 'https://images.pixieset.com/004665521/ebb454e91413800d7c2de835b75331b1-large.jpg', 1600, 1067, 'UPSA Graduation photo 11'),
  ('f2000000-0000-4000-8000-000000000212'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 11, false, 'https://images.pixieset.com/004665521/1e3a997138c8a7bf72ce371fdfbcf283-large.jpg', 1600, 1067, 'UPSA Graduation photo 12'),
  ('f2000000-0000-4000-8000-000000000213'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 12, false, 'https://images.pixieset.com/004665521/1cc85a677fee2af620bfe1a170af39d1-large.jpg', 1600, 1067, 'UPSA Graduation photo 13'),
  ('f2000000-0000-4000-8000-000000000214'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 13, false, 'https://images.pixieset.com/004665521/bb10adfee651ebc13f4c53b6d6521926-large.jpg', 1600, 1067, 'UPSA Graduation photo 14'),
  ('f2000000-0000-4000-8000-000000000215'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 14, false, 'https://images.pixieset.com/004665521/444d07d0f45821e78b880217c9c7653e-large.jpg', 1600, 1067, 'UPSA Graduation photo 15'),
  ('f2000000-0000-4000-8000-000000000216'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 15, false, 'https://images.pixieset.com/004665521/b29b53d7f1855b95f5d9b45df24a195a-large.jpg', 1600, 1067, 'UPSA Graduation photo 16'),
  ('f2000000-0000-4000-8000-000000000217'::uuid, 'f1000000-0000-4000-8000-000000000003'::uuid, 'image', 16, false, 'https://images.pixieset.com/004665521/62578a65fba9fd0c7955601639cb602c-large.jpg', 1600, 1067, 'UPSA Graduation photo 17'),

  -- Face of NUGS 2026 Finals (17 photos)
  ('f2000000-0000-4000-8000-000000000301'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 0, true, 'https://images.pixieset.com/772560621/46e4d0e0ad58dbe162d368c1c238c1c5-cover.jpg', 1600, 1067, 'Face of NUGS 2026 Finals cover'),
  ('f2000000-0000-4000-8000-000000000302'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 1, false, 'https://images.pixieset.com/772560621/63f197da93d038d0ba3b576dba5305bc-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 2'),
  ('f2000000-0000-4000-8000-000000000303'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 2, false, 'https://images.pixieset.com/772560621/3aea635d79e4460546710ff3b13effa5-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 3'),
  ('f2000000-0000-4000-8000-000000000304'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 3, false, 'https://images.pixieset.com/772560621/2800270400901b777cc8f4214b974e34-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 4'),
  ('f2000000-0000-4000-8000-000000000305'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 4, false, 'https://images.pixieset.com/772560621/228334b12129dba22dc71c2eaf14c431-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 5'),
  ('f2000000-0000-4000-8000-000000000306'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 5, false, 'https://images.pixieset.com/772560621/fa66899c91513d4d24f631b43555bb2b-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 6'),
  ('f2000000-0000-4000-8000-000000000307'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 6, false, 'https://images.pixieset.com/772560621/91276c90f9ac959e955d6d02f58dce92-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 7'),
  ('f2000000-0000-4000-8000-000000000308'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 7, false, 'https://images.pixieset.com/772560621/122ef11067853607b836af2e1af75847-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 8'),
  ('f2000000-0000-4000-8000-000000000309'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 8, false, 'https://images.pixieset.com/772560621/069157df9134546739557852dc2f20ce-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 9'),
  ('f2000000-0000-4000-8000-000000000310'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 9, false, 'https://images.pixieset.com/772560621/70e62c8d0af48fed195e666860387c0e-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 10'),
  ('f2000000-0000-4000-8000-000000000311'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 10, false, 'https://images.pixieset.com/772560621/1b1f88d62b36e3fec570f67c8d0807a0-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 11'),
  ('f2000000-0000-4000-8000-000000000312'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 11, false, 'https://images.pixieset.com/772560621/a08d4bf9416a52c7ca3ab01a0b1bc64e-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 12'),
  ('f2000000-0000-4000-8000-000000000313'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 12, false, 'https://images.pixieset.com/772560621/84a6b9dc706a782d382149eac99a708e-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 13'),
  ('f2000000-0000-4000-8000-000000000314'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 13, false, 'https://images.pixieset.com/772560621/8b89d24308b4b624a4043d01c0143f39-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 14'),
  ('f2000000-0000-4000-8000-000000000315'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 14, false, 'https://images.pixieset.com/772560621/ee5d02a1a116c2cba597ce06ef6ae090-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 15'),
  ('f2000000-0000-4000-8000-000000000316'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 15, false, 'https://images.pixieset.com/772560621/cf1588206111639131677f83b2fd693e-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 16'),
  ('f2000000-0000-4000-8000-000000000317'::uuid, 'f1000000-0000-4000-8000-000000000004'::uuid, 'image', 16, false, 'https://images.pixieset.com/772560621/262d4eec852f545cffb19a9ec3bc96f4-large.jpg', 1600, 1067, 'Face of NUGS 2026 Finals photo 17'),

  -- Hephzibah Studio Highlights (17 photos)
  ('f2000000-0000-4000-8000-000000000401'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 0, true, 'https://images.pixieset.com/455726421/522f3253a4664285ba07e738c3a6b59b-cover.jpeg', 1600, 1067, 'Hephzibah Studio Highlights cover'),
  ('f2000000-0000-4000-8000-000000000402'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 1, false, 'https://images.pixieset.com/455726421/81343544d767af987538cdc6aedf09c5-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 2'),
  ('f2000000-0000-4000-8000-000000000403'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 2, false, 'https://images.pixieset.com/455726421/64178c7902596ac92911490e8f4bf5a8-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 3'),
  ('f2000000-0000-4000-8000-000000000404'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 3, false, 'https://images.pixieset.com/455726421/ecb58c0a81426ba9ef0d6741bccb57e8-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 4'),
  ('f2000000-0000-4000-8000-000000000405'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 4, false, 'https://images.pixieset.com/455726421/29d03726b1ca412e016c16e6541c1021-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 5'),
  ('f2000000-0000-4000-8000-000000000406'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 5, false, 'https://images.pixieset.com/455726421/f9a6c13af36525bd8862e6493bb8f3d2-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 6'),
  ('f2000000-0000-4000-8000-000000000407'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 6, false, 'https://images.pixieset.com/455726421/f0bb41eb8486ab77d9548eff24401452-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 7'),
  ('f2000000-0000-4000-8000-000000000408'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 7, false, 'https://images.pixieset.com/455726421/0046272ee5001f33c278523827d39d0f-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 8'),
  ('f2000000-0000-4000-8000-000000000409'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 8, false, 'https://images.pixieset.com/455726421/3b511661523d063845fe14f4bdd5a760-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 9'),
  ('f2000000-0000-4000-8000-000000000410'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 9, false, 'https://images.pixieset.com/455726421/1681bd70ed4e5712718cb881429dea0e-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 10'),
  ('f2000000-0000-4000-8000-000000000411'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 10, false, 'https://images.pixieset.com/455726421/8a054de7872616095a5c3468253a8ec3-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 11'),
  ('f2000000-0000-4000-8000-000000000412'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 11, false, 'https://images.pixieset.com/455726421/b1c92fc6fdf1a10d31b048f28950aa18-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 12'),
  ('f2000000-0000-4000-8000-000000000413'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 12, false, 'https://images.pixieset.com/455726421/c398a5007fd31eae8a718cde56c6db8f-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 13'),
  ('f2000000-0000-4000-8000-000000000414'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 13, false, 'https://images.pixieset.com/455726421/57e8ab2160625b8d0ba1559e5b1bb883-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 14'),
  ('f2000000-0000-4000-8000-000000000415'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 14, false, 'https://images.pixieset.com/455726421/65f2dcd8a4bd72f87d45a3376b69c808-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 15'),
  ('f2000000-0000-4000-8000-000000000416'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 15, false, 'https://images.pixieset.com/455726421/bcc183b8c6873c0043f099f94aba0285-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 16'),
  ('f2000000-0000-4000-8000-000000000417'::uuid, 'f1000000-0000-4000-8000-000000000005'::uuid, 'image', 16, false, 'https://images.pixieset.com/455726421/272ece8fb990346e4d134003c9bec560-large.jpg', 1600, 1067, 'Hephzibah Studio Highlights photo 17')
on conflict (id) do nothing;
`;
