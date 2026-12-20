-- Researches: text direction. is_ltr = true for English (left to right),
-- false for Arabic (right to left). Existing researches stay English.
alter table public.researches
  add column is_ltr boolean not null default true;

-- The app may write the new column (same column-level grants as the rest).
grant insert (is_ltr), update (is_ltr)
  on table public.researches to authenticated;

-- Changing the language counts as an edit, like the other content columns.
drop trigger researches_set_updated_at on public.researches;
create trigger researches_set_updated_at
  before update of title, category, body, body_text, markdown, image_path, is_ltr
  on public.researches
  for each row
  execute function public.set_researches_updated_at();
