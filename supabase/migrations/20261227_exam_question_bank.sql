-- Phase 3: Unified JAMB / WAEC / NECO / POST_UTME exam bank and reading passages.
-- Read-only for authenticated users; writes strictly via service_role sync script.

create table if not exists public.exam_passages (
  id uuid primary key default gen_random_uuid(),
  exam_body text not null check (exam_body in ('JAMB', 'WAEC', 'NECO', 'POST_UTME')),
  subject_code text not null,
  title text,
  body text not null,
  body_hash text generated always as (md5(exam_body || '|' || subject_code || '|' || body)) stored unique,
  created_at timestamptz not null default now()
);

alter table public.exam_passages enable row level security;

drop policy if exists "exam_passages_select_authenticated" on public.exam_passages;
create policy "exam_passages_select_authenticated"
  on public.exam_passages for select
  to authenticated
  using (true);

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  external_source text not null default 'aloc',
  external_id text not null,
  exam_body text not null check (exam_body in ('JAMB', 'WAEC', 'NECO', 'POST_UTME')),
  subject_code text not null,
  exam_year integer,
  paper_type text not null default 'objective' check (paper_type in ('objective', 'theory', 'practical')),
  section_instruction text,
  passage_id uuid references public.exam_passages(id) on delete set null,
  image_url text,
  stem text not null,
  options jsonb,
  correct_index smallint,
  explanation text,
  marking_points jsonb,
  topic text,
  subtopic text,
  difficulty smallint,
  created_at timestamptz not null default now(),
  unique (external_source, external_id)
);

create index if not exists exam_questions_body_subject_year_idx
  on public.exam_questions (exam_body, subject_code, exam_year desc);

create index if not exists exam_questions_body_subject_topic_idx
  on public.exam_questions (exam_body, subject_code, topic);

alter table public.exam_questions enable row level security;

drop policy if exists "exam_questions_select_authenticated" on public.exam_questions;
create policy "exam_questions_select_authenticated"
  on public.exam_questions for select
  to authenticated
  using (true);

create or replace function public.get_exam_bank_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(row_item order by exam_body, subject_code), '[]'::jsonb)
  from (
    select
      exam_body,
      subject_code,
      jsonb_build_object(
        'exam_body', exam_body,
        'subject_code', subject_code,
        'count', count(*)::integer,
        'min_year', min(exam_year),
        'max_year', max(exam_year)
      ) as row_item
    from public.exam_questions
    group by exam_body, subject_code
  ) t;
$$;

revoke all on function public.get_exam_bank_stats() from public, anon;
grant execute on function public.get_exam_bank_stats() to authenticated;
