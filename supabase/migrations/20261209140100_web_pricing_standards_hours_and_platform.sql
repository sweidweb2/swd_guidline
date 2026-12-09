-- Standards: "price range" becomes "hours range" (estimated effort), and
-- platform becomes a fixed list (web, mobile, desktop, …).

-- 1. price_range → hours_range (existing text is kept; edit it as needed).
alter table public.web_pricing_standards
  rename column price_range to hours_range;
alter table public.web_pricing_standards
  rename constraint web_pricing_standards_price_range_length
  to web_pricing_standards_hours_range_length;

-- 2. Platform: map old free-text values onto the new list.
update public.web_pricing_standards
set platform = case
  when platform is null then null
  when lower(trim(platform)) in (
    'web', 'website', 'wordpress', 'shopify', 'webflow', 'framer', 'wix',
    'squarespace', 'woocommerce', 'custom (next.js)', 'next.js', 'nextjs'
  ) then 'web'
  when lower(trim(platform)) in ('mobile', 'ios', 'android') then 'mobile'
  when lower(trim(platform)) in ('desktop', 'windows', 'macos', 'linux') then 'desktop'
  when lower(trim(platform)) in ('cross-platform', 'cross platform', 'cross_platform', 'react native', 'flutter') then 'cross_platform'
  when lower(trim(platform)) in ('backend', 'api', 'backend / api') then 'backend'
  else 'other'
end;

alter table public.web_pricing_standards
  drop constraint web_pricing_standards_platform_length,
  add constraint web_pricing_standards_platform_allowed
    check (
      platform is null
      or platform in ('web', 'mobile', 'desktop', 'cross_platform', 'backend', 'other')
    );

-- Column privileges follow the renamed column; re-grant to be explicit.
grant insert (hours_range), update (hours_range)
  on table public.web_pricing_standards to authenticated;
