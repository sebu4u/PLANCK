-- Temă de clasă poate indica un capitol întreg dintr-un traseu (nu itemi individuali).
alter table if exists public.assignments
  add column if not exists learning_path_chapter_id uuid references public.learning_path_chapters(id) on delete restrict;

create index if not exists assignments_learning_path_chapter_id_idx
  on public.assignments (learning_path_chapter_id)
  where learning_path_chapter_id is not null;
