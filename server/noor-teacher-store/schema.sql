-- =====================================================================
-- دفتر نور — النسخة السحابية لبيانات المعلم (2.9.28)
-- جدولان فقط. كل سطر يخصّ معلمًا واحدًا، مفتاحه معرّف دفتر المعلم الموقّع
-- الذي تتحقق منه دالة الترخيص أصلًا. لا يُقرأ ولا يُكتب إلا من الدالة.
-- نفّذ هذا الملف مرة واحدة في: Supabase → SQL Editor → New query → Run
-- =====================================================================

create table if not exists public.noor_teacher_store (
  subject     text primary key,                  -- معرّف دفتر المعلم (موقّع داخل التصريح)
  noor_uid    text,                              -- معرّف حساب نور (للمرجع فقط)
  revision    integer not null default 0,
  payload     jsonb not null default '{}'::jsonb, -- {اسم المفتاح: قيمته}
  bytes       integer not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.noor_book_store (
  book_key    text primary key,                  -- رابط ملف الكتاب أو اسمه
  subject     text not null,                     -- من كتبه: هو وحده يستطيع تحديثه
  pages       integer not null default 0,
  payload     jsonb not null default '[]'::jsonb, -- فهرس الصفحات (مقتطف لكل صفحة)
  bytes       integer not null default 0,
  updated_at  timestamptz not null default now()
);

alter table public.noor_teacher_store enable row level security;
alter table public.noor_book_store    enable row level security;
-- لا سياسات: لا أحد يقرأ أو يكتب إلا بمفتاح الخدمة داخل الدالة.
revoke all on public.noor_teacher_store from anon, authenticated;
revoke all on public.noor_book_store    from anon, authenticated;

-- ---------------------------------------------------------------------
-- حدود الحجم: دفعة واحدة 512 كيلوبايت، والسجل كله 2 ميغابايت، و600 مفتاح.
-- ---------------------------------------------------------------------

-- دمج دفعة في سجل المعلم، ذرّيًا، مع رفع رقم الإصدار.
create or replace function public.noor_store_merge(
  p_subject text, p_patch jsonb, p_noor_uid text default null)
returns table(revision integer, bytes integer)
language plpgsql security definer set search_path = public as $$
declare
  max_bytes constant integer := 2*1024*1024;
  max_keys  constant integer := 600;
  merged jsonb; size integer; rev integer; keys integer;
begin
  if p_subject is null or length(p_subject) < 3 then raise exception 'bad_subject'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'bad_patch'; end if;
  if pg_column_size(p_patch) > 512*1024 then raise exception 'patch_too_large'; end if;

  insert into public.noor_teacher_store(subject, noor_uid)
  values (p_subject, p_noor_uid)
  on conflict (subject) do nothing;

  select coalesce(s.payload,'{}'::jsonb) || p_patch into merged
    from public.noor_teacher_store s where s.subject = p_subject for update;

  -- القيمة null في الدفعة تعني: احذف هذا المفتاح.
  select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) into merged
    from jsonb_each(merged) where value is not null and value <> 'null'::jsonb;

  select count(*) into keys from jsonb_object_keys(merged);
  if keys > max_keys then raise exception 'too_many_keys'; end if;

  size := pg_column_size(merged);
  if size > max_bytes then raise exception 'record_too_large'; end if;

  update public.noor_teacher_store s
     set payload = merged, bytes = size, revision = s.revision + 1,
         updated_at = now(), noor_uid = coalesce(p_noor_uid, s.noor_uid)
   where s.subject = p_subject
   returning s.revision into rev;

  return query select rev, size;
end $$;

create or replace function public.noor_store_get(p_subject text)
returns table(revision integer, payload jsonb, bytes integer, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select s.revision, s.payload, s.bytes, s.updated_at
    from public.noor_teacher_store s where s.subject = p_subject;
$$;

-- فهرس كتاب: أول من يكتبه يملكه، وغيره يقرأ فقط (لا يمكن أن يفسده معلم آخر).
create or replace function public.noor_book_put(
  p_book_key text, p_subject text, p_pages integer, p_payload jsonb)
returns table(bytes integer)
language plpgsql security definer set search_path = public as $$
declare size integer; owner text;
begin
  if p_book_key is null or length(p_book_key) < 4 then raise exception 'bad_book'; end if;
  if pg_column_size(p_payload) > 512*1024 then raise exception 'book_too_large'; end if;
  select b.subject into owner from public.noor_book_store b where b.book_key = p_book_key;
  if owner is not null and owner <> p_subject then raise exception 'book_owned'; end if;
  size := pg_column_size(p_payload);
  insert into public.noor_book_store(book_key, subject, pages, payload, bytes, updated_at)
  values (p_book_key, p_subject, coalesce(p_pages,0), p_payload, size, now())
  on conflict (book_key) do update
     set pages = excluded.pages, payload = excluded.payload,
         bytes = excluded.bytes, updated_at = now();
  -- 2.9.31: every table reference above is aliased, because a RETURNS TABLE out-parameter
  -- (revision, bytes, pages, payload) collides with the column of the same name and
  -- Postgres then refuses the whole function with 42702 ambiguous column reference.
  return query select size;
end $$;

create or replace function public.noor_book_get(p_book_key text)
returns table(pages integer, payload jsonb, bytes integer, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select b.pages, b.payload, b.bytes, b.updated_at
    from public.noor_book_store b where b.book_key = p_book_key;
$$;

revoke all on function public.noor_store_merge(text,jsonb,text)  from anon, authenticated;
revoke all on function public.noor_store_get(text)               from anon, authenticated;
revoke all on function public.noor_book_put(text,text,integer,jsonb) from anon, authenticated;
revoke all on function public.noor_book_get(text)                from anon, authenticated;
