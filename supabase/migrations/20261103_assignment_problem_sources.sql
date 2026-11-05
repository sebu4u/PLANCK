-- Homework can include physics, math, or informatics problems.
-- problem_id stays text; the source says which catalog it belongs to.

alter table public.assignment_problems
  drop constraint if exists assignment_problems_problem_id_fkey;

alter table public.submissions
  drop constraint if exists submissions_problem_id_fkey;

alter table public.assignment_problems
  add column if not exists problem_source text not null default 'fizica';

alter table public.assignment_problems
  drop constraint if exists assignment_problems_problem_source_check;

alter table public.assignment_problems
  add constraint assignment_problems_problem_source_check
  check (problem_source in ('fizica', 'matematica', 'informatica'));
