-- Standards: replace the free-text hours range with numbers —
-- either a single estimate (hours) or a range (min_hours – max_hours).
-- Existing standards are wiped first (requested): their free text can't be
-- converted to numbers reliably.

delete from public.web_pricing_standards;

alter table public.web_pricing_standards
  drop constraint web_pricing_standards_hours_range_length,
  drop column hours_range,
  add column hours numeric(6, 1),
  add column min_hours numeric(6, 1),
  add column max_hours numeric(6, 1),
  add constraint web_pricing_standards_hours_values
    check (
      (hours is null or (hours > 0 and hours <= 10000))
      and (min_hours is null or (min_hours >= 0 and min_hours <= 10000))
      and (max_hours is null or (max_hours > 0 and max_hours <= 10000))
    ),
  -- Either a single value or a full range (both ends), never both.
  add constraint web_pricing_standards_hours_mode
    check (
      (min_hours is null) = (max_hours is null)
      and (hours is null or min_hours is null)
    ),
  add constraint web_pricing_standards_hours_range_order
    check (min_hours is null or min_hours < max_hours);

grant insert (hours, min_hours, max_hours),
  update (hours, min_hours, max_hours)
  on table public.web_pricing_standards to authenticated;
