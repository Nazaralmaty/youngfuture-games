-- ═══════════════════════════════════════════════════════════════════════════
-- 1Chinese (взрослая версия) · таблицы в той же базе Supabase, что и 1English
-- НЕ ПРИМЕНЁН. Только для просмотра. Запускать можно повторно: файл ничего
-- не удаляет и не трогает таблицы en_*.
--
-- КАК УСТРОЕНО.
--   Вход общий с 1English: тот же auth.users, тот же технический адрес
--   <номер>@1eng.kz и тот же шестизначный код. Один номер — один аккаунт на
--   все курсы, поэтому второй язык можно продать человеку без новой
--   регистрации.
--   Данные курса раздельные: zh_students, zh_progress, zh_works и остальные.
--   Доступ тоже раздельный: в китайский пускают только номера из zh_allowed,
--   в английский по-прежнему только из en_allowed. Купил один курс — второй
--   закрыт, пока номер не добавят во второй список.
--   Админы общие: en_admins и en_is_admin() используются как есть.
--
-- ОТЛИЧИЯ ОТ 1English.
--   * zh_allowed строгий: пустой список НЕ пускает всех (в en_allowed пустой
--     список пускал всех — для платного курса так нельзя).
--   * zh_delete_me стирает только китайские строки. Аккаунт в auth.users
--     остаётся, иначе ученик потерял бы и английский.
--   * Кураторы сделаны проще, чем кабинет учителя 1English: куратор и список
--     его учеников по номеру, без ставок и расписания.
--
-- ЗАВЕСТИ УЧЕНИКА (из SQL Editor или из будущего дашборда):
--   select public.zh_add_student('+7 701 123 45 67', '481902', 'Айгерім');
--   Если номер уже есть в 1English, код не меняется: человек входит старым.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Профиль ученика ─────────────────────────────────────────────────────
create table if not exists public.zh_students (
  id         uuid primary key references auth.users on delete cascade,
  phone      text not null check (phone ~ '^[0-9]{0,20}$'),
  name       text check (length(name) <= 40),
  birth      date,
  gender     text check (gender in ('m','f')),
  level      text check (level in ('a-hsk1','b-hsk2','c-hsk3','d-hsk4')),
  lang       text not null default 'ru'     check (lang  in ('ru','kk')),
  theme      text not null default 'system' check (theme in ('system','light','dark')),
  consent_at timestamptz,
  consent_v  text,
  news_seen  text check (length(news_seen) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.zh_students is '1Chinese: профиль ученика';


-- ── 2. Прогресс по шагам урока ─────────────────────────────────────────────
create table if not exists public.zh_progress (
  student_id  uuid not null references public.zh_students on delete cascade,
  lesson      text not null check (lesson ~ '^[abcd]([1-9]|1[0-4])$'),
  step        text not null check (step in ('read','prac','text','task','words')),
  right_count int check (right_count >= 0),
  total_count int check (total_count >= 0),
  updated_at  timestamptz not null default now(),
  primary key (student_id, lesson, step)
);
create index if not exists zh_progress_student_idx on public.zh_progress (student_id, updated_at desc);

-- updated_at и номер цифрами: функции общие с 1English (en_touch, en_norm_phone)
drop trigger if exists zh_students_touch on public.zh_students;
create trigger zh_students_touch before update on public.zh_students
  for each row execute function public.en_touch();
drop trigger if exists zh_progress_touch on public.zh_progress;
create trigger zh_progress_touch before update on public.zh_progress
  for each row execute function public.en_touch();
drop trigger if exists zh_students_phone on public.zh_students;
create trigger zh_students_phone before insert or update on public.zh_students
  for each row execute function public.en_norm_phone();


-- ── 3. Кого пускать в китайский ────────────────────────────────────────────
create table if not exists public.zh_allowed (
  phone      text primary key check (phone ~ '^[0-9]{11}$'),
  note       text check (length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.zh_allowed enable row level security;
drop policy if exists zh_allowed_admin on public.zh_allowed;
create policy zh_allowed_admin on public.zh_allowed
  for all using (public.en_is_admin()) with check (public.en_is_admin());

-- Строгая проверка: номера нет в списке — нет доступа, даже если список пуст.
create or replace function public.zh_phone_ok()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.zh_allowed a
     where a.phone = split_part((select email from auth.users where id = auth.uid()), '@', 1));
$$;
create or replace function public.zh_am_i_allowed()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select public.zh_phone_ok();
$$;
revoke execute on function public.zh_phone_ok()     from public, anon;
revoke execute on function public.zh_am_i_allowed() from public, anon;
grant  execute on function public.zh_phone_ok()     to authenticated;
grant  execute on function public.zh_am_i_allowed() to authenticated;


-- ── 4. Правила доступа к профилю и прогрессу ───────────────────────────────
alter table public.zh_students enable row level security;
alter table public.zh_progress enable row level security;

drop policy if exists zh_students_read   on public.zh_students;
drop policy if exists zh_students_write  on public.zh_students;
drop policy if exists zh_students_update on public.zh_students;
drop policy if exists zh_students_delete on public.zh_students;
create policy zh_students_read   on public.zh_students for select using (auth.uid() = id or public.en_is_admin());
create policy zh_students_write  on public.zh_students for insert with check (auth.uid() = id and public.zh_phone_ok());
create policy zh_students_update on public.zh_students for update using (auth.uid() = id) with check (auth.uid() = id);
create policy zh_students_delete on public.zh_students for delete using (auth.uid() = id);

drop policy if exists zh_progress_read   on public.zh_progress;
drop policy if exists zh_progress_write  on public.zh_progress;
drop policy if exists zh_progress_update on public.zh_progress;
drop policy if exists zh_progress_delete on public.zh_progress;
create policy zh_progress_read   on public.zh_progress for select using (auth.uid() = student_id or public.en_is_admin());
create policy zh_progress_write  on public.zh_progress for insert with check (auth.uid() = student_id and public.zh_phone_ok());
create policy zh_progress_update on public.zh_progress for update using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy zh_progress_delete on public.zh_progress for delete using (auth.uid() = student_id);


-- ── 5. Ошибки и игры ───────────────────────────────────────────────────────
create table if not exists public.zh_errors (
  id         bigint generated always as identity primary key,
  student_id uuid references auth.users on delete set null,
  message    text not null check (length(message) <= 500),
  source     text check (length(source) <= 200),
  agent      text check (length(agent) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists zh_errors_time_idx on public.zh_errors (created_at desc);
alter table public.zh_errors enable row level security;
drop policy if exists zh_errors_write on public.zh_errors;
drop policy if exists zh_errors_read  on public.zh_errors;
create policy zh_errors_write on public.zh_errors for insert with check (auth.uid() = student_id);
create policy zh_errors_read  on public.zh_errors for select using (public.en_is_admin());

-- Игр в первой версии нет, таблица заведена заранее, чтобы клиент не падал.
create table if not exists public.zh_games (
  id          bigint generated always as identity primary key,
  student_id  uuid not null references public.zh_students on delete cascade,
  game        text not null check (length(game) <= 40),
  right_count int check (right_count >= 0),
  wrong_count int check (wrong_count >= 0),
  created_at  timestamptz not null default now()
);
create index if not exists zh_games_student_idx on public.zh_games (student_id, created_at desc);
alter table public.zh_games enable row level security;
drop policy if exists zh_games_write  on public.zh_games;
drop policy if exists zh_games_read   on public.zh_games;
drop policy if exists zh_games_delete on public.zh_games;
create policy zh_games_write  on public.zh_games for insert with check (auth.uid() = student_id and public.zh_phone_ok());
create policy zh_games_read   on public.zh_games for select using (auth.uid() = student_id or public.en_is_admin());
create policy zh_games_delete on public.zh_games for delete using (auth.uid() = student_id);


-- ── 6. Кураторы ────────────────────────────────────────────────────────────
-- Куратор — аккаунт, который проверяет тесты, диктанты и эссе своих учеников.
-- Связь с учеником по номеру: карточку можно завести до первого входа.
create table if not exists public.zh_curators (
  id         uuid primary key references auth.users on delete cascade,
  name       text check (length(name) <= 60),
  phone      text check (phone ~ '^[0-9]{0,20}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.zh_curator_students (
  id         uuid primary key default gen_random_uuid(),
  curator_id uuid not null references public.zh_curators on delete cascade,
  phone      text not null check (phone ~ '^[0-9]{11}$'),
  name       text check (length(name) <= 60),
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  unique (curator_id, phone)
);
alter table public.zh_curators         enable row level security;
alter table public.zh_curator_students enable row level security;
drop policy if exists zh_curators_read on public.zh_curators;
drop policy if exists zh_curators_admin on public.zh_curators;
drop policy if exists zh_curator_students_all on public.zh_curator_students;
create policy zh_curators_read  on public.zh_curators for select using (auth.uid() = id or public.en_is_admin());
create policy zh_curators_admin on public.zh_curators for all using (public.en_is_admin()) with check (public.en_is_admin());
create policy zh_curator_students_all on public.zh_curator_students
  for all using (curator_id = auth.uid() or public.en_is_admin())
          with check (curator_id = auth.uid() or public.en_is_admin());

create or replace function public.zh_is_curator_of(p_student uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.en_is_admin() or exists (
    select 1 from zh_students s join zh_curator_students c on c.phone = s.phone
     where s.id = p_student and c.curator_id = auth.uid() and not c.archived);
$$;


-- ── 7. Контроль: тесты, диктанты, эссе ─────────────────────────────────────
-- Как en_works: писать в таблицу напрямую нельзя никому, только через функции.
create table if not exists public.zh_works (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references auth.users on delete cascade,
  kind         text not null check (kind in ('test','dict','essay')),
  lesson       text not null check (lesson ~ '^[abcd]([1-9]|1[0-4])$'),
  status       text not null default 'submitted' check (status in ('submitted','returned','accepted')),
  answers      jsonb check (pg_column_size(answers) <= 8000),
  body         text check (length(body) <= 6000),
  right_count  int check (right_count >= 0),
  total_count  int check (total_count >= 0),
  tries        int not null default 1,
  comment      text check (length(comment) <= 1000),
  prev_comment text check (length(prev_comment) <= 1000),
  reviewed_by  uuid references auth.users on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at  timestamptz,
  unique (student_id, kind, lesson),
  check (kind = 'essay' or lesson ~ '^[abcd](3|6|9|12|14)$')
);
create index if not exists zh_works_queue_idx on public.zh_works (status, submitted_at);

alter table public.zh_works enable row level security;
drop policy if exists zh_works_read on public.zh_works;
create policy zh_works_read on public.zh_works
  for select using (student_id = auth.uid() or public.zh_is_curator_of(student_id));
revoke insert, update, delete on public.zh_works from anon, authenticated;
grant  select on public.zh_works to authenticated;

create or replace function public.zh_work_submit(
  p_kind text, p_lesson text, p_answers jsonb, p_body text, p_right int, p_total int)
returns public.zh_works language plpgsql security definer set search_path = public as $$
declare r public.zh_works;
begin
  if auth.uid() is null or not exists (select 1 from zh_students where id = auth.uid())
     or not public.zh_phone_ok() then
    raise exception 'нет доступа';
  end if;
  insert into zh_works as w (student_id, kind, lesson, answers, body, right_count, total_count)
  values (auth.uid(), p_kind, p_lesson, p_answers, p_body, p_right, p_total)
  on conflict (student_id, kind, lesson) do update
     set status = 'submitted', answers = excluded.answers, body = excluded.body,
         right_count = excluded.right_count, total_count = excluded.total_count,
         tries = w.tries + 1, prev_comment = coalesce(w.comment, w.prev_comment), comment = null,
         submitted_at = now(), reviewed_at = null, reviewed_by = null
   where w.status = 'returned'
  returning * into r;
  if r.id is null then raise exception 'работа уже у куратора'; end if;
  return r;
end $$;

create or replace function public.zh_work_review(p_id uuid, p_status text, p_comment text)
returns public.zh_works language plpgsql security definer set search_path = public as $$
declare r public.zh_works;
begin
  if p_status is null or p_status not in ('accepted','returned') then raise exception 'неизвестный статус'; end if;
  if p_status = 'returned' and coalesce(trim(p_comment), '') = '' then raise exception 'нужен комментарий'; end if;
  update zh_works set status = p_status, comment = nullif(trim(p_comment), ''),
         reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_id and student_id <> auth.uid() and public.zh_is_curator_of(student_id)
  returning * into r;
  if r.id is null then raise exception 'нет доступа'; end if;
  return r;
end $$;

revoke execute on function public.zh_is_curator_of(uuid) from public, anon;
revoke execute on function public.zh_work_submit(text,text,jsonb,text,int,int) from public, anon;
revoke execute on function public.zh_work_review(uuid,text,text) from public, anon;
grant  execute on function public.zh_is_curator_of(uuid) to authenticated;
grant  execute on function public.zh_work_submit(text,text,jsonb,text,int,int) to authenticated;
grant  execute on function public.zh_work_review(uuid,text,text) to authenticated;


-- ── 8. «Удалить мои данные» в китайском ────────────────────────────────────
-- Только китайские строки. Аккаунт остаётся: он же вход в 1English.
create or replace function public.zh_delete_me()
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid := auth.uid();
begin
  if v_id is null then return 'Не вошли'; end if;
  delete from public.zh_works    where student_id = v_id;
  delete from public.zh_games    where student_id = v_id;
  delete from public.zh_progress where student_id = v_id;
  delete from public.zh_students where id = v_id;
  return 'Удалено';
end $$;
revoke execute on function public.zh_delete_me() from public, anon;
grant  execute on function public.zh_delete_me() to authenticated;


-- ── 9. Завести ученика китайского ──────────────────────────────────────────
-- Номер уже есть (ученик 1English) — код не трогаем, добавляем доступ.
-- Номера нет — заводим аккаунт так же, как en_add_student.
create or replace function public.zh_add_student(
  p_phone text, p_code text, p_name text default null, p_level text default null)
returns text language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  v_digits text;
  v_id     uuid;
  v_email  text;
begin
  if auth.role() in ('anon', 'authenticated') and not public.en_is_admin() then
    return 'Только для аккаунта из en_admins';
  end if;
  v_digits := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
  if length(v_digits) = 10 then v_digits := '7' || v_digits; end if;
  if length(v_digits) = 11 and left(v_digits, 1) = '8' then v_digits := '7' || substring(v_digits from 2); end if;
  if length(v_digits) <> 11 then return 'Не похоже на номер: ' || coalesce(p_phone, ''); end if;
  v_email := v_digits || '@1eng.kz';

  select id into v_id from auth.users where email = v_email;
  if v_id is not null then
    insert into public.zh_students (id, phone, name, level)
      values (v_id, v_digits, nullif(p_name, ''), nullif(p_level, ''))
      on conflict (id) do nothing;
    insert into public.zh_allowed (phone, note) values (v_digits, nullif(p_name, ''))
      on conflict do nothing;
    return 'Готово: ' || v_digits || ' входит в китайский тем же кодом, что и раньше';
  end if;

  if p_code is null or p_code !~ '^[0-9]{6}$' then return 'Код — ровно шесть цифр'; end if;
  v_id := gen_random_uuid();
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_email, extensions.crypt(p_code, extensions.gen_salt('bf', 10)), now(),
    '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  );
  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );
  insert into public.zh_students (id, phone, name, level)
    values (v_id, v_digits, nullif(p_name, ''), nullif(p_level, ''));
  insert into public.zh_allowed (phone, note) values (v_digits, nullif(p_name, ''))
    on conflict do nothing;
  return 'Готово: ' || v_digits || ' входит с кодом ' || p_code;
end $$;
revoke execute on function public.zh_add_student(text, text, text, text) from public, anon;
grant  execute on function public.zh_add_student(text, text, text, text) to authenticated;


-- ── 10. Проверка ───────────────────────────────────────────────────────────
-- После Run: восемь строк, у всех rls_on = true.
select tablename, rowsecurity as rls_on
  from pg_tables
 where schemaname = 'public' and tablename like 'zh\_%'
 order by tablename;
