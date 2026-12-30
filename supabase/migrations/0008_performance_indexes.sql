-- Migration 0008: Performance indexes aligned with repository query patterns.
-- Idempotent: safe to re-run without error.

-- Portfolio public & admin sorting / joins
create index if not exists portfolio_items_occasion_idx
  on portfolio_items (occasion_id)
  where occasion_id is not null;

create index if not exists portfolio_items_featured_feed_idx
  on portfolio_items (is_featured desc, sort_order asc, published_at desc)
  where status = 'published';

create index if not exists portfolio_items_admin_updated_idx
  on portfolio_items (updated_at desc, sort_order asc);

-- Media assets cover lookup
create index if not exists media_assets_cover_lookup_idx
  on media_assets (portfolio_item_id, is_cover desc, position asc, created_at asc);

-- Bookings inbox, calendar & FK lookups
create index if not exists bookings_created_desc_idx
  on bookings (created_at desc);

create index if not exists bookings_kind_created_idx
  on bookings (kind, created_at desc);

create index if not exists bookings_calendar_starts_idx
  on bookings (starts_at)
  where status in ('quoted', 'accepted', 'confirmed') and starts_at is not null;

create index if not exists bookings_calendar_deadline_idx
  on bookings (deadline)
  where status in ('quoted', 'accepted', 'confirmed') and deadline is not null;

create index if not exists bookings_service_fk_idx on bookings (service_id);
create index if not exists bookings_package_fk_idx on bookings (package_id) where package_id is not null;
create index if not exists bookings_occasion_fk_idx on bookings (occasion_id) where occasion_id is not null;

-- Enquiries, testimonials, FAQs, services, legal documents & outbox
create index if not exists enquiries_created_desc_idx
  on enquiries (created_at desc);

create index if not exists testimonials_published_idx
  on testimonials (sort_order asc, created_at desc)
  where status = 'published';

create index if not exists testimonials_booking_fk_idx
  on testimonials (booking_id)
  where booking_id is not null;

create index if not exists faqs_published_idx
  on faqs (sort_order asc, question asc)
  where is_published;

create index if not exists services_active_kind_idx
  on services (kind, sort_order asc)
  where is_active;

create index if not exists legal_documents_slug_effective_idx
  on legal_documents (slug, effective_at desc);

create index if not exists email_outbox_created_desc_idx
  on email_outbox (created_at desc);

create index if not exists email_outbox_sent_cleanup_idx
  on email_outbox (sent_at)
  where status = 'sent' and sent_at is not null;
