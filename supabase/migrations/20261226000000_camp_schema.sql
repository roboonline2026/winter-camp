create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create function private.new_code() returns text language sql volatile set search_path = '' as $$
  select string_agg((get_byte(b, i) % 10)::text, '' order by i)
  from (select extensions.gen_random_bytes(10) b) r, generate_series(0, 9) i
$$;

create table public.teachers (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.camp (id int primary key default 1 check (id = 1), live_url text not null default '' check (live_url = '' or live_url ~ '^https://'));
create table public.days (id int primary key check (id between 1 and 5), is_open boolean not null default false, home_open boolean not null default false);
create table public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 24),
  code text not null unique default private.new_code() check (code ~ '^[0-9]{10}$'),
  created_at timestamptz not null default now(), last_seen timestamptz);
create table public.marks (
  student_id uuid not null references public.students(id) on delete cascade,
  day int not null references public.days(id),
  steps int[] not null default '{}', must int[] not null default '{}', sent_at timestamptz,
  updated_at timestamptz not null default now(), primary key (student_id, day));
create table public.projects (
  student_id uuid not null references public.students(id) on delete cascade,
  id text not null check (id ~ '^s-[A-Za-z0-9-]{1,40}$'),
  name text not null check (char_length(name) <= 40), saved_at bigint not null, size int not null,
  primary key (student_id, id));

insert into public.camp default values;
insert into public.days (id) select generate_series(1, 5);

create function private.is_teacher() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.teachers where user_id = (select auth.uid()))
$$;
revoke all on function private.is_teacher() from public, anon;
grant execute on function private.is_teacher() to authenticated;
revoke all on function private.new_code() from public, anon;
grant execute on function private.new_code() to authenticated;

alter table public.teachers enable row level security;
alter table public.camp enable row level security;
alter table public.days enable row level security;
alter table public.students enable row level security;
alter table public.marks enable row level security;
alter table public.projects enable row level security;

revoke all on public.teachers, public.camp, public.days, public.students, public.marks, public.projects from anon, authenticated;
grant select on public.teachers, public.camp, public.days, public.students, public.marks, public.projects to authenticated;
grant update (live_url) on public.camp to authenticated;
grant update (is_open, home_open) on public.days to authenticated;
grant insert (name), update (name), delete on public.students to authenticated;
grant all on public.students, public.projects to service_role;

create policy own on public.teachers for select to authenticated using (user_id = (select auth.uid()));
create policy teacher_read on public.camp for select to authenticated using ((select private.is_teacher()));
create policy teacher_write on public.camp for update to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()));
create policy teacher_read on public.days for select to authenticated using ((select private.is_teacher()));
create policy teacher_write on public.days for update to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()));
create policy teacher_all on public.students for all to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()));
create policy teacher_read on public.marks for select to authenticated using ((select private.is_teacher()));
create policy teacher_read on public.projects for select to authenticated using ((select private.is_teacher()));

-- Бала тек өз кодымен осы екі функцияны шақыра алады
create function public.camp_enter(p_code text) returns json language plpgsql volatile security definer set search_path = '' as $$
declare s public.students;
begin
  select * into s from public.students where code = p_code;
  if not found then return null; end if;
  if s.last_seen is null or s.last_seen < now() - interval '30 seconds' then
    update public.students set last_seen = now() where id = s.id;
  end if;
  return json_build_object(
    'id', s.id, 'name', s.name,
    'live_url', (select live_url from public.camp),
    'days', (select json_agg(d order by d.id) from public.days d),
    'marks', (select coalesce(json_agg(json_build_object('day', m.day, 'steps', m.steps, 'must', m.must, 'sent_at', m.sent_at)), '[]') from public.marks m where m.student_id = s.id),
    'projects', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'saved_at', p.saved_at)), '[]') from public.projects p where p.student_id = s.id));
end $$;

create function public.camp_mark(p_code text, p_day int, p_steps int[], p_must int[], p_sent boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare sid uuid;
begin
  select id into sid from public.students where code = p_code;
  if not found or not exists (select 1 from public.days where id = p_day and is_open) then return false; end if;
  if cardinality(p_steps) > 5 or cardinality(p_must) > 3 or exists (select 1 from unnest(p_steps || p_must) v where v is null or v not between 0 and 4) then return false; end if;
  insert into public.marks as m (student_id, day, steps, must, sent_at) values (sid, p_day, p_steps, p_must, case when p_sent then now() end)
  on conflict (student_id, day) do update set steps = excluded.steps, must = excluded.must, updated_at = now(),
    sent_at = case when p_sent then coalesce(m.sent_at, now()) end;
  return true;
end $$;
revoke all on function public.camp_enter(text), public.camp_mark(text, int, int[], int[], boolean) from public;
grant execute on function public.camp_enter(text), public.camp_mark(text, int, int[], int[], boolean) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit) values ('projects', 'projects', false, 5242880);
create policy teacher_read_files on storage.objects for select to authenticated using (bucket_id = 'projects' and (select private.is_teacher()));
create policy teacher_delete_files on storage.objects for delete to authenticated using (bucket_id = 'projects' and (select private.is_teacher()));
