alter table public.profiles
  add column if not exists study_track text not null default 'university',
  add column if not exists exam_targets text[] not null default '{}',
  add column if not exists academic_stream text;

create table if not exists public.course_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text,
  student_name text,
  study_track text not null default 'university',
  school text,
  department text,
  level text,
  exam_targets text[] not null default '{}',
  requested_courses text[] not null default '{}',
  preferred_formats text[] not null default '{}',
  urgency text,
  notes text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create index if not exists idx_course_requests_user_id
  on public.course_requests(user_id);

create index if not exists idx_course_requests_status_created
  on public.course_requests(status, created_at desc);

alter table public.course_requests enable row level security;

drop policy if exists "Users can insert own course requests" on public.course_requests;
create policy "Users can insert own course requests"
  on public.course_requests for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can view own course requests" on public.course_requests;
create policy "Users can view own course requests"
  on public.course_requests for select
  to authenticated
  using ((select auth.uid()) = user_id);
