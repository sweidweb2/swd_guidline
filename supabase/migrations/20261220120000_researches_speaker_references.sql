-- Researches: two optional fields.
-- speaker          who gave / presented the research (short plain text)
-- references_html  sanitized rich-text HTML (bullets and links), made on
--                  the server like body. ("references" is an SQL keyword.)
alter table public.researches
  add column speaker text,
  add column references_html text,
  add constraint researches_speaker_length
    check (speaker is null or char_length(trim(speaker)) between 1 and 120),
  add constraint researches_references_length
    check (references_html is null or char_length(references_html) <= 20000);

-- The app may write the new columns (same column-level grants as the rest).
grant insert (speaker, references_html), update (speaker, references_html)
  on table public.researches to authenticated;

-- Changing them counts as an edit, like the other content columns.
drop trigger researches_set_updated_at on public.researches;
create trigger researches_set_updated_at
  before update of title, category, body, body_text, markdown, image_path,
    is_ltr, speaker, references_html
  on public.researches
  for each row
  execute function public.set_researches_updated_at();
