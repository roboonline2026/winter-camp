-- Мұғалім баланың күнін не бір тапсырмасын қайта бастатады.
-- rev: мұғалім өзгерткен сайын өседі, сондықтан баланың құрылғысындағы ескі белгілер қайтып келмейді
-- round: күн басынан басталған сайын өседі, жаңа айналымда жоба да жаңа (s-camp-1-r1), ескісі өшпейді
-- redo: мұғалім қайта жасатқан қадамдар
alter table public.marks
  add column rev int not null default 0,
  add column round int not null default 0,
  add column redo int[] not null default '{}';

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
    'marks', (select coalesce(json_agg(json_build_object('day', m.day, 'steps', m.steps, 'must', m.must, 'sent_at', m.sent_at, 'rev', m.rev, 'round', m.round, 'redo', m.redo)), '[]') from public.marks m where m.student_id = s.id),
    'projects', (select coalesce(json_agg(json_build_object('id', p.id, 'name', p.name, 'saved_at', p.saved_at)), '[]') from public.projects p where p.student_id = s.id));
end $$;

-- p_rev жібермейтін ескі бет те істей береді
drop function public.camp_mark(text, int, int[], int[], boolean);
create function public.camp_mark(p_code text, p_day int, p_steps int[], p_must int[], p_sent boolean, p_rev int default 0) returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare s public.students;
begin
  select * into s from public.students where code = p_code;
  if not found or not exists (select 1 from public.group_days where group_id = s.group_id and day = p_day and is_open) then return false; end if;
  if cardinality(p_steps) > 5 or cardinality(p_must) > 3 or exists (select 1 from unnest(p_steps || p_must) v where v is null or v not between 0 and 4) then return false; end if;
  insert into public.marks as m (student_id, day, steps, must, sent_at) values (s.id, p_day, p_steps, p_must, case when p_sent then now() end)
  on conflict (student_id, day) do update set steps = excluded.steps, must = excluded.must, updated_at = now(),
    redo = array(select v from unnest(m.redo) v where v <> all (excluded.steps)),
    sent_at = case when p_sent then coalesce(m.sent_at, now()) end
  where m.rev = p_rev;
  return true;
end $$;
revoke all on function public.camp_mark(text, int, int[], int[], boolean, int) from public;
grant execute on function public.camp_mark(text, int, int[], int[], boolean, int) to anon, authenticated;

-- p_kind: day – күн басынан, step – эфирдегі қадам, must – үй тапсырмасының талабы, sent – тапсырылған үй жұмысын қайтару
create function public.camp_redo(p_student uuid, p_day int, p_kind text, p_item int default null) returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  if not private.is_teacher() then raise exception 'teacher only' using errcode = '42501'; end if;
  if p_kind is null or p_kind not in ('day', 'step', 'must', 'sent') or (p_kind in ('step', 'must') and p_item is null) then raise exception 'bad kind' using errcode = '22023'; end if;
  insert into public.marks (student_id, day) values (p_student, p_day) on conflict do nothing;
  update public.marks m set rev = m.rev + 1, updated_at = now(),
    round = m.round + (p_kind = 'day')::int,
    steps = case p_kind when 'day' then '{}' when 'step' then array_remove(m.steps, p_item) else m.steps end,
    must = case p_kind when 'day' then '{}' when 'must' then array_remove(m.must, p_item) else m.must end,
    redo = case when p_kind = 'day' then '{}' when p_kind = 'step' and p_item = any (m.steps) then array_append(array_remove(m.redo, p_item), p_item) else m.redo end,
    sent_at = case when p_kind = 'step' then m.sent_at end
  where m.student_id = p_student and m.day = p_day;
end $$;
revoke all on function public.camp_redo(uuid, int, text, int) from public, anon;
grant execute on function public.camp_redo(uuid, int, text, int) to authenticated;
