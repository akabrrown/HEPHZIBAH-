-- Migration 0007: Add 'Pageants, awards & galas' occasion and link pageant portfolio collections.
-- Idempotent: safe to re-run without duplicating rows.

insert into occasions (slug, name, applies_to, sort_order)
values ('pageants-awards-galas', 'Pageants, awards & galas', '{photography,videography}', 85)
on conflict (slug) do nothing;

update portfolio_items
   set occasion_id = (select id from occasions where slug = 'pageants-awards-galas')
 where slug in ('face-of-nugs-2026-finals', 'face-of-pusag');
