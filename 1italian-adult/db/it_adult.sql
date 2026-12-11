-- ═══════════════════════════════════════════════════════════════════════════
-- 1Italian (взрослая версия, итальянский A1). НЕ ПРИМЕНЁН: применять только после согласия владельца · таблицы в той же базе Supabase, что и 1English
-- НЕ ПРИМЕНЁН. Только для просмотра. Запускать можно повторно: файл ничего
-- не удаляет и не трогает таблицы en_*.
--
-- КАК УСТРОЕНО.
--   Вход общий с 1English: тот же auth.users, тот же технический адрес
--   <номер>@1eng.kz и тот же шестизначный код. Один номер — один аккаунт на
--   все курсы, поэтому второй язык можно продать человеку без новой
--   регистрации.
--   Данные курса раздельные: it_students, it_progress, it_allowed, it_errors.
--   Доступ тоже раздельный: в этот курс пускают только номера из it_allowed,
--   в английский по-прежнему только из en_allowed. Купил один курс — второй
--   закрыт, пока номер не добавят во второй список.
--   Админы общие: en_admins и en_is_admin() используются как есть.
--
-- ОТЛИЧИЯ ОТ 1English.
--   * it_allowed строгий: пустой список НЕ пускает всех (в en_allowed пустой
--     список пускал всех — для платного курса так нельзя).
--   * it_delete_me стирает только строки этого курса. Аккаунт в auth.users
--     остаётся, иначе ученик потерял бы и английский.
--   * Кураторов и ручной проверки работ нет. После уроков 3, 6, 9 и 12 —
--     автоматическая проверка, её результат лежит в it_progress (step 'check').
--   * Опыт и серия дней (как в приложениях-тренажёрах) лежат в профиле:
--     xp — всего, days — {"ГГГГ-ММ-ДД": опыт за день} за последние 60 дней.
--
-- ЗАВЕСТИ УЧЕНИКА (из SQL Editor или из dashboard.html):
--   select public.it_add_student('+7 701 123 45 67', '481902', 'Айгерім');
--   Если номер уже есть в 1English, код не меняется: человек входит старым.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Профиль ученика ─────────────────────────────────────────────────────
create table if not exists public.it_students (
  id         uuid primary key references auth.users on delete cascade,
  phone      text not null check (phone ~ '^[0-9]{0,20}$'),
  name       text check (length(name) <= 40),
  birth      date,
  gender     text check (gender in ('m','f')),
  level      text check (level in ('a-start','b-base')),
  lang       text not null default 'ru'     check (lang  in ('ru','kk')),
  theme      text not null default 'system' check (theme in ('system','light','dark')),
  consent_at timestamptz,
  consent_v  text,
  news_seen  text check (length(news_seen) <= 40),
  xp         int not null default 0 check (xp >= 0),
  days       jsonb not null default '{}'::jsonb check (pg_column_size(days) <= 4000),
  srs        jsonb not null default '{}'::jsonb check (pg_column_size(srs) <= 60000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.it_students is '1Italian: профиль ученика';
-- если таблица уже была заведена прошлой версией файла
alter table public.it_students add column if not exists xp   int   not null default 0;
alter table public.it_students add column if not exists days jsonb not null default '{}'::jsonb;
alter table public.it_students add column if not exists srs  jsonb not null default '{}'::jsonb;


-- ── 2. Прогресс по шагам урока ─────────────────────────────────────────────
create table if not exists public.it_progress (
  student_id  uuid not null references public.it_students on delete cascade,
  lesson      text not null check (lesson ~ '^[abcd]([1-9]|1[0-2])$'),
  -- read: объяснение, words: слова, write: иероглифы, task: практика,
  -- text: диалог, check: проверка раздела (только уроки 3, 6, 9, 12)
  step        text not null check (step in ('read','words','write','task','text','check')),
  right_count int check (right_count >= 0),
  total_count int check (total_count >= 0),
  updated_at  timestamptz not null default now(),
  primary key (student_id, lesson, step),
  check (step <> 'check' or lesson ~ '^[abcd](3|6|9|12)$')
);
create index if not exists it_progress_student_idx on public.it_progress (student_id, updated_at desc);

-- updated_at и номер цифрами: функции общие с 1English (en_touch, en_norm_phone)
drop trigger if exists it_students_touch on public.it_students;
create trigger it_students_touch before update on public.it_students
  for each row execute function public.en_touch();
drop trigger if exists it_progress_touch on public.it_progress;
create trigger it_progress_touch before update on public.it_progress
  for each row execute function public.en_touch();
drop trigger if exists it_students_phone on public.it_students;
create trigger it_students_phone before insert or update on public.it_students
  for each row execute function public.en_norm_phone();


-- ── 3. Кого пускать в курс ────────────────────────────────────────────
create table if not exists public.it_allowed (
  phone      text primary key check (phone ~ '^[0-9]{11}$'),
  note       text check (length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.it_allowed enable row level security;
drop policy if exists it_allowed_admin on public.it_allowed;
create policy it_allowed_admin on public.it_allowed
  for all using (public.en_is_admin()) with check (public.en_is_admin());

-- Строгая проверка: номера нет в списке — нет доступа, даже если список пуст.
create or replace function public.it_phone_ok()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1 from public.it_allowed a
     where a.phone = split_part((select email from auth.users where id = auth.uid()), '@', 1));
$$;
create or replace function public.it_am_i_allowed()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select public.it_phone_ok();
$$;
revoke execute on function public.it_phone_ok()     from public, anon;
revoke execute on function public.it_am_i_allowed() from public, anon;
grant  execute on function public.it_phone_ok()     to authenticated;
grant  execute on function public.it_am_i_allowed() to authenticated;


-- ── 4. Правила доступа к профилю и прогрессу ───────────────────────────────
alter table public.it_students enable row level security;
alter table public.it_progress enable row level security;

drop policy if exists it_students_read   on public.it_students;
drop policy if exists it_students_write  on public.it_students;
drop policy if exists it_students_update on public.it_students;
drop policy if exists it_students_delete on public.it_students;
create policy it_students_read   on public.it_students for select using (auth.uid() = id or public.en_is_admin());
create policy it_students_write  on public.it_students for insert with check (auth.uid() = id and public.it_phone_ok());
create policy it_students_update on public.it_students for update using (auth.uid() = id) with check (auth.uid() = id);
create policy it_students_delete on public.it_students for delete using (auth.uid() = id);

drop policy if exists it_progress_read   on public.it_progress;
drop policy if exists it_progress_write  on public.it_progress;
drop policy if exists it_progress_update on public.it_progress;
drop policy if exists it_progress_delete on public.it_progress;
create policy it_progress_read   on public.it_progress for select using (auth.uid() = student_id or public.en_is_admin());
create policy it_progress_write  on public.it_progress for insert with check (auth.uid() = student_id and public.it_phone_ok());
create policy it_progress_update on public.it_progress for update using (auth.uid() = student_id) with check (auth.uid() = student_id);
create policy it_progress_delete on public.it_progress for delete using (auth.uid() = student_id);


-- ── 5. Журнал ошибок ───────────────────────────────────────────────────────
create table if not exists public.it_errors (
  id         bigint generated always as identity primary key,
  student_id uuid references auth.users on delete set null,
  message    text not null check (length(message) <= 500),
  source     text check (length(source) <= 200),
  agent      text check (length(agent) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists it_errors_time_idx on public.it_errors (created_at desc);
alter table public.it_errors enable row level security;
drop policy if exists it_errors_write on public.it_errors;
drop policy if exists it_errors_read  on public.it_errors;
create policy it_errors_write on public.it_errors for insert with check (auth.uid() = student_id);
create policy it_errors_read  on public.it_errors for select using (public.en_is_admin());


-- ── 6. «Удалить мои данные» в этом курсе ────────────────────────────────────
-- Только строки этого курса. Аккаунт остаётся: он же вход в 1English.
create or replace function public.it_delete_me()
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid := auth.uid();
begin
  if v_id is null then return 'Не вошли'; end if;
  delete from public.it_progress where student_id = v_id;
  delete from public.it_students where id = v_id;
  return 'Удалено';
end $$;
revoke execute on function public.it_delete_me() from public, anon;
grant  execute on function public.it_delete_me() to authenticated;


-- ── 7. Завести ученика курса ──────────────────────────────────────────
-- Номер уже есть (ученик 1English) — код не трогаем, добавляем доступ.
-- Номера нет — заводим аккаунт так же, как en_add_student.
create or replace function public.it_add_student(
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
    insert into public.it_students (id, phone, name, level)
      values (v_id, v_digits, nullif(p_name, ''), nullif(p_level, ''))
      on conflict (id) do nothing;
    insert into public.it_allowed (phone, note) values (v_digits, nullif(p_name, ''))
      on conflict do nothing;
    return 'Готово: ' || v_digits || ' входит в 1Italian тем же кодом, что и раньше';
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
  insert into public.it_students (id, phone, name, level)
    values (v_id, v_digits, nullif(p_name, ''), nullif(p_level, ''));
  insert into public.it_allowed (phone, note) values (v_digits, nullif(p_name, ''))
    on conflict do nothing;
  return 'Готово: ' || v_digits || ' входит с кодом ' || p_code;
end $$;
revoke execute on function public.it_add_student(text, text, text, text) from public, anon;
grant  execute on function public.it_add_student(text, text, text, text) to authenticated;


-- ── 8. Проверка ───────────────────────────────────────────────────────────
-- После Run: четыре строки (it_allowed, it_errors, it_progress, it_students), у всех rls_on = true.
select tablename, rowsecurity as rls_on
  from pg_tables
 where schemaname = 'public' and tablename like 'zh\_%'
 order by tablename;
