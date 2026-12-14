-- ═══════════════════════════════════════════════════════════════════════════
-- 1math + 1chinese · база (Supabase проекта 1English, таблицы с префиксом lp_)
-- Запускать можно повторно: ничего не удаляет и не дублирует.
--
-- Ученик входит по номеру телефона без кода (так задуманы обе платформы),
-- поэтому у ученика нет аккаунта в auth. Пробный вход: первый заход без номера
-- заводит гостя (ключ «g:<uuid>» из браузера), прогресс гостя пишется в базу сразу;
-- номер он оставляет позже, lp_claim переносит прогресс гостя на номер. Браузер ученика не читает и не пишет
-- таблицы напрямую: только функции lp_* с проверкой номера и размера данных.
-- Персонал (админ 1English из en_admins или куратор из lp_staff) входит в
-- дашборд номером и шестизначным кодом через Supabase Auth, как в 1English.
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.lp_students (
  id         uuid primary key default gen_random_uuid(),
  app        text not null check (app in ('math', 'chinese')),
  phone      text check (phone ~ '^7[0-9]{10}$'),
  guest      uuid unique,                -- ключ пробного входа; остаётся после того, как гость оставил номер
  src        jsonb check (pg_column_size(src) <= 2000),   -- первый источник: ref, utm_*, сайт-реферер
  claimed_at timestamptz,                -- когда гость оставил номер
  name       text check (length(name) <= 40),
  level      text check (length(level) <= 20),
  lang       text check (lang in ('kk', 'ru')),
  prefs      jsonb not null default '{}'::jsonb check (pg_column_size(prefs) <= 4000),
  created_at timestamptz not null default now(),
  seen_at    timestamptz not null default now(),
  unique (app, phone)
);

-- База, созданная до пробного входа, догоняет таблицу выше.
alter table public.lp_students alter column phone drop not null;
alter table public.lp_students add column if not exists guest uuid unique;
alter table public.lp_students add column if not exists src jsonb check (pg_column_size(src) <= 2000);
alter table public.lp_students add column if not exists claimed_at timestamptz;
do $$ begin
  alter table public.lp_students add constraint lp_students_who check (phone is not null or guest is not null);
exception when duplicate_object then null; end $$;

create table if not exists public.lp_progress (
  student_id  uuid not null references public.lp_students on delete cascade,
  lesson      text not null check (lesson ~ '^[a-z][0-9]{1,2}$'),
  step        text not null check (step ~ '^[a-z]{2,8}$'),
  right_count int check (right_count >= 0),
  total_count int check (total_count >= 0),
  done_at     timestamptz not null default now(),
  primary key (student_id, lesson, step)
);

-- Апталық қорытынды тест / итоговый тест недели: одна строка на ученика и точку.
create table if not exists public.lp_works (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.lp_students on delete cascade,
  point        text not null check (point ~ '^[a-z][0-9]{1,2}$'),
  status       text not null default 'submitted' check (status in ('submitted', 'returned', 'accepted')),
  answers      jsonb check (pg_column_size(answers) <= 8000),
  right_count  int check (right_count >= 0),
  total_count  int check (total_count >= 0),
  tries        int not null default 1,
  comment      text check (length(comment) <= 1000),
  prev_comment text check (length(prev_comment) <= 1000),
  reviewed_by  uuid references auth.users on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at  timestamptz,
  unique (student_id, point)
);
create index if not exists lp_works_queue_idx on public.lp_works (status, submitted_at);

create table if not exists public.lp_staff (
  user_id uuid not null references auth.users on delete cascade,
  app     text not null check (app in ('math', 'chinese')),
  phone   text,
  name    text,
  primary key (user_id, app)
);

alter table public.lp_students enable row level security;
alter table public.lp_progress enable row level security;
alter table public.lp_works    enable row level security;
alter table public.lp_staff    enable row level security;
revoke all on public.lp_students, public.lp_progress, public.lp_works, public.lp_staff from anon, authenticated;

-- ── ученик ──────────────────────────────────────────────────────────────────
create or replace function public.lp_norm_phone(p text) returns text language sql immutable as $$
  select case
    when d ~ '^7[0-9]{10}$' then d
    when d ~ '^8[0-9]{10}$' then '7' || substr(d, 2)
    when d ~ '^[0-9]{10}$'  then '7' || d
  end from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') d) x;
$$;

-- Ключ гостя «g:<uuid>» → uuid, иначе null.
create or replace function public.lp_guest(p text) returns uuid language sql immutable as $$
  select case when p ~* '^g:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then substr(p, 3)::uuid end;
$$;

-- p_phone во всех функциях ученика — его ключ: номер или «g:<uuid>» гостя.
create or replace function public.lp_me(p_app text, p_phone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid; g uuid := public.lp_guest(p_phone); ph text := public.lp_norm_phone(p_phone);
begin
  if p_app not in ('math', 'chinese') or (g is null and ph is null) then raise exception 'bad phone'; end if;
  if g is not null then select id into v from lp_students where app = p_app and guest = g;
  else select id into v from lp_students where app = p_app and phone = ph; end if;
  return v;
end $$;

-- Вход: заводит ученика (или гостя) при первом входе, возвращает профиль, прогресс и работы.
-- p_src — первый источник перехода, пишется только при заведении.
drop function if exists public.lp_enter(text, text);
create or replace function public.lp_enter(p_app text, p_phone text, p_src jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid; g uuid := public.lp_guest(p_phone);
        ph text := case when g is null then public.lp_norm_phone(p_phone) end;
        vsrc jsonb := case when jsonb_typeof(p_src) = 'object' and pg_column_size(p_src) <= 2000 then p_src end;
begin
  if p_app not in ('math', 'chinese') or (g is null and ph is null) then raise exception 'bad phone'; end if;
  if g is not null then
    insert into lp_students (app, guest, src) values (p_app, g, vsrc)
      on conflict (guest) do update set seen_at = now()
    returning id into v;
  else
    insert into lp_students (app, phone, src) values (p_app, ph, vsrc)
      on conflict (app, phone) do update set seen_at = now()
    returning id into v;
  end if;
  return jsonb_build_object(
    'profile', (select to_jsonb(s) - 'id' - 'app' from lp_students s where s.id = v),
    'progress', coalesce((select jsonb_agg(jsonb_build_object('lesson', lesson, 'step', step,
                  'right', right_count, 'total', total_count)) from lp_progress where student_id = v), '[]'::jsonb),
    'works', coalesce((select jsonb_agg(jsonb_build_object('point', point, 'status', status, 'right', right_count,
                  'total', total_count, 'tries', tries, 'comment', comment, 'answers', answers,
                  'submitted_at', submitted_at, 'reviewed_at', reviewed_at)) from lp_works where student_id = v), '[]'::jsonb));
end $$;

create or replace function public.lp_save_profile(p_app text, p_phone text, p_name text, p_level text,
                                                   p_lang text, p_prefs jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := public.lp_me(p_app, p_phone);
begin
  if v is null then raise exception 'no student'; end if;
  update lp_students set name = left(nullif(trim(p_name), ''), 40), level = left(p_level, 20),
         lang = case when p_lang in ('kk', 'ru') then p_lang else lang end,
         prefs = coalesce(p_prefs, prefs), seen_at = now()
   where id = v;
end $$;

create or replace function public.lp_save_step(p_app text, p_phone text, p_lesson text, p_step text,
                                                p_right int, p_total int) returns void
language plpgsql security definer set search_path = public as $$
declare v uuid := public.lp_me(p_app, p_phone);
begin
  if v is null then raise exception 'no student'; end if;
  insert into lp_progress as p (student_id, lesson, step, right_count, total_count)
  values (v, p_lesson, p_step, p_right, p_total)
  on conflict (student_id, lesson, step) do update
     set right_count = greatest(coalesce(p.right_count, 0), coalesce(excluded.right_count, 0)),
         total_count = coalesce(excluded.total_count, p.total_count), done_at = now();
  update lp_students set seen_at = now() where id = v;
end $$;

-- Сдать тест недели. Сданную и принятую работу не переписать; возвращённую — можно.
create or replace function public.lp_work_submit(p_app text, p_phone text, p_point text, p_answers jsonb,
                                                  p_right int, p_total int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v uuid := public.lp_me(p_app, p_phone); r lp_works;
begin
  if v is null then raise exception 'no student'; end if;
  insert into lp_works as w (student_id, point, answers, right_count, total_count)
  values (v, p_point, p_answers, p_right, p_total)
  on conflict (student_id, point) do update
     set status = 'submitted', answers = excluded.answers, right_count = excluded.right_count,
         total_count = excluded.total_count, tries = w.tries + 1,
         prev_comment = coalesce(w.comment, w.prev_comment), comment = null,
         submitted_at = now(), reviewed_at = null, reviewed_by = null
   where w.status = 'returned'
  returning * into r;
  if r.id is null then raise exception 'already submitted'; end if;
  return jsonb_build_object('point', r.point, 'status', r.status, 'tries', r.tries);
end $$;

-- Гость оставил номер. Номер новый — гость становится учеником с этим номером. Номер уже есть
-- (учился раньше) — прогресс гостя переносится к нему, лучший результат остаётся, гость удаляется.
-- Повторный вызов безопасен: возвращает то же, что lp_enter по номеру.
create or replace function public.lp_claim(p_app text, p_guest text, p_phone text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g uuid := public.lp_guest(p_guest); ph text := public.lp_norm_phone(p_phone);
        gid uuid; pid uuid; gsrc jsonb;
begin
  if g is null or ph is null or p_app not in ('math', 'chinese') then raise exception 'bad phone'; end if;
  select id into gid from lp_students where app = p_app and guest = g and phone is null;
  select id into pid from lp_students where app = p_app and phone = ph;
  if gid is not null and pid is null then
    update lp_students set phone = ph, claimed_at = now(), seen_at = now() where id = gid;
  elsif gid is not null then
    insert into lp_progress as p (student_id, lesson, step, right_count, total_count, done_at)
      select pid, lesson, step, right_count, total_count, done_at from lp_progress where student_id = gid
      on conflict (student_id, lesson, step) do update
         set right_count = greatest(coalesce(p.right_count, 0), coalesce(excluded.right_count, 0)),
             total_count = coalesce(excluded.total_count, p.total_count);
    insert into lp_works (student_id, point, status, answers, right_count, total_count, tries, submitted_at)
      select pid, point, status, answers, right_count, total_count, tries, submitted_at from lp_works where student_id = gid
      on conflict (student_id, point) do nothing;
    delete from lp_students where id = gid returning src into gsrc;
    update lp_students set src = coalesce(src, gsrc), guest = coalesce(guest, g),
           claimed_at = coalesce(claimed_at, now()), seen_at = now() where id = pid;
  end if;
  return public.lp_enter(p_app, ph, null);
end $$;

create or replace function public.lp_delete_me(p_app text, p_phone text) returns void
language sql security definer set search_path = public as $$
  delete from lp_students where id = public.lp_me(p_app, p_phone);
$$;

-- ── персонал ────────────────────────────────────────────────────────────────
create or replace function public.lp_is_staff(p_app text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.en_is_admin()
         or exists (select 1 from lp_staff where user_id = auth.uid() and app = p_app));
$$;

-- Всё для дашборда одним вызовом: ученики, их шаги и тесты недели.
create or replace function public.lp_overview(p_app text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.lp_is_staff(p_app) then raise exception 'нет доступа'; end if;
  return jsonb_build_object(
    'me', (select coalesce((select name from lp_staff where user_id = auth.uid() and app = p_app), '')),
    'admin', public.en_is_admin(),
    'students', coalesce((select jsonb_agg(jsonb_build_object(
        'id', s.id, 'phone', s.phone, 'name', s.name, 'level', s.level, 'lang', s.lang,
        'trial', s.guest is not null, 'src', s.src, 'claimed_at', s.claimed_at,
        'created_at', s.created_at, 'seen_at', s.seen_at,
        'steps', coalesce((select jsonb_agg(jsonb_build_object('lesson', p.lesson, 'step', p.step,
                   'right', p.right_count, 'total', p.total_count, 'at', p.done_at))
                   from lp_progress p where p.student_id = s.id), '[]'::jsonb)
      ) order by s.seen_at desc) from lp_students s where s.app = p_app), '[]'::jsonb),
    'works', coalesce((select jsonb_agg(jsonb_build_object(
        'id', w.id, 'student_id', w.student_id, 'point', w.point, 'status', w.status, 'answers', w.answers,
        'right', w.right_count, 'total', w.total_count, 'tries', w.tries, 'comment', w.comment,
        'prev_comment', w.prev_comment, 'submitted_at', w.submitted_at, 'reviewed_at', w.reviewed_at
      ) order by w.submitted_at desc) from lp_works w join lp_students s on s.id = w.student_id
         where s.app = p_app), '[]'::jsonb));
end $$;

create or replace function public.lp_work_review(p_id uuid, p_status text, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare a text;
begin
  select s.app into a from lp_works w join lp_students s on s.id = w.student_id where w.id = p_id;
  if a is null or not public.lp_is_staff(a) then raise exception 'нет доступа'; end if;
  if p_status not in ('accepted', 'returned') then raise exception 'неизвестный статус'; end if;
  if p_status = 'returned' and coalesce(trim(p_comment), '') = '' then raise exception 'нужен комментарий'; end if;
  update lp_works set status = p_status, comment = nullif(trim(p_comment), ''),
         reviewed_by = auth.uid(), reviewed_at = now() where id = p_id;
end $$;

-- Завести куратора платформы: select lp_add_staff('+7 701 123 45 67', '481902', 'math', 'Айгерім');
-- Если у номера уже есть вход в 1English (учитель, админ), код не меняется.
create or replace function public.lp_add_staff(p_phone text, p_code text, p_app text, p_name text default null)
returns text language plpgsql security definer set search_path = public, auth, extensions as $$
declare ph text := public.lp_norm_phone(p_phone); v uuid; em text;
begin
  if auth.role() in ('anon', 'authenticated') and not public.en_is_admin() then return 'Только для админа'; end if;
  if ph is null then return 'Не похоже на номер'; end if;
  if p_app not in ('math', 'chinese') then return 'Платформа: math или chinese'; end if;
  em := ph || '@1eng.kz';
  select id into v from auth.users where email = em;
  if v is null then
    if p_code is null or p_code !~ '^[0-9]{6}$' then return 'Код — ровно шесть цифр'; end if;
    v := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v, 'authenticated', 'authenticated', em,
      extensions.crypt(p_code, extensions.gen_salt('bf', 10)), now(), '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), v, v::text,
      jsonb_build_object('sub', v::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  end if;
  insert into lp_staff (user_id, app, phone, name) values (v, p_app, ph, nullif(p_name, ''))
    on conflict (user_id, app) do update set name = coalesce(excluded.name, lp_staff.name);
  return 'Готово: ' || ph || ' — куратор ' || p_app;
end $$;

revoke execute on function public.lp_me(text, text) from public, anon, authenticated;
revoke execute on function public.lp_add_staff(text, text, text, text) from public, anon;
grant execute on function public.lp_enter(text, text, jsonb) to anon, authenticated;
grant execute on function public.lp_claim(text, text, text) to anon, authenticated;
grant execute on function public.lp_save_profile(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.lp_save_step(text, text, text, text, int, int) to anon, authenticated;
grant execute on function public.lp_work_submit(text, text, text, jsonb, int, int) to anon, authenticated;
grant execute on function public.lp_delete_me(text, text) to anon, authenticated;
grant execute on function public.lp_is_staff(text) to authenticated;
grant execute on function public.lp_overview(text) to authenticated;
grant execute on function public.lp_work_review(uuid, text, text) to authenticated;
grant execute on function public.lp_add_staff(text, text, text, text) to authenticated;
