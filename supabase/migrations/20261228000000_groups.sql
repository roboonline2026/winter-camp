-- Топтар: әр топтың өз оқушылары, өз ашық күндері және өз Zoom сілтемесі бар
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 30),
  live_url text not null default '' check (live_url = '' or live_url ~ '^https://'),
  created_at timestamptz not null default now());
create table public.group_days (
  group_id uuid not null references public.groups(id) on delete cascade,
  day int not null references public.days(id),
  is_open boolean not null default false, home_open boolean not null default false,
  primary key (group_id, day));

create function private.fill_group() returns trigger language plpgsql security definer set search_path = '' as $$
begin insert into public.group_days (group_id, day) select new.id, id from public.days; return new; end $$;
revoke all on function private.fill_group() from public, anon, authenticated;
create trigger fill_group after insert on public.groups for each row execute function private.fill_group();

-- Осыған дейінгі оқушылар, ашық күндер мен сілтеме бірінші топқа көшеді
insert into public.groups (name, live_url) select '1-топ', live_url from public.camp;
update public.group_days g set is_open = d.is_open, home_open = d.home_open from public.days d where d.id = g.day;
alter table public.students add column group_id uuid references public.groups(id) on delete restrict;
update public.students set group_id = (select id from public.groups limit 1);
alter table public.students alter column group_id set not null;
create index students_group on public.students (group_id);

alter table public.groups enable row level security;
alter table public.group_days enable row level security;
revoke all on public.groups, public.group_days from anon, authenticated;
grant select, delete, insert (name), update (name, live_url) on public.groups to authenticated;
grant select, update (is_open, home_open) on public.group_days to authenticated;
grant insert (group_id), update (group_id) on public.students to authenticated;
grant select on public.groups, public.group_days to service_role;
-- Бұрынғы ортақ күн мен сілтеме енді қолданылмайды
revoke update on public.camp, public.days from authenticated;
revoke update (live_url) on public.camp from authenticated;
revoke update (is_open, home_open) on public.days from authenticated;

create policy teacher_all on public.groups for all to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()));
create policy teacher_read on public.group_days for select to authenticated using ((select private.is_teacher()));
create policy teacher_write on public.group_days for update to authenticated using ((select private.is_teacher())) with check ((select private.is_teacher()));

create or replace function public.camp_enter(p_code text) returns json language plpgsql volatile security definer set search_path = '' as $$
declare s public.students;
begin
  select * into s from public.students where code = p_code;
  if not found then return null; end if;
  if s.last_seen is null or s.last_seen < now() - interval '30 seconds' then
    update public.students set last_seen = now() where id = s.id;
  end if;
  return json_build_object(
    'id', s.id, 'name', s.name,
    'days', (select json_agg(json_build_object('id', d.day, 'is_open', d.is_open, 'home_open', d.home_open) order by d.day) from public.group_days d where d.group_id = s.group_id),
    'marks', (select coalesce(json_agg(json_build_object('day', m.day, 'steps', m.steps, 'must', m.must, 'sent_at', m.sent_at)), '[]') from public.marks m where m.student_id = s.id),
    'projects', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'saved_at', p.saved_at)), '[]') from public.projects p where p.student_id = s.id));
end $$;

create or replace function public.camp_mark(p_code text, p_day int, p_steps int[], p_must int[], p_sent boolean) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare s public.students;
begin
  select * into s from public.students where code = p_code;
  if not found or not exists (select 1 from public.group_days where group_id = s.group_id and day = p_day and is_open) then return false; end if;
  if cardinality(p_steps) > 5 or cardinality(p_must) > 3 or exists (select 1 from unnest(p_steps || p_must) v where v is null or v not between 0 and 4) then return false; end if;
  insert into public.marks as m (student_id, day, steps, must, sent_at) values (s.id, p_day, p_steps, p_must, case when p_sent then now() end)
  on conflict (student_id, day) do update set steps = excluded.steps, must = excluded.must, updated_at = now(),
    sent_at = case when p_sent then coalesce(m.sent_at, now()) end;
  return true;
end $$;
