-- =====================================================================
--  يا مال العز | قلوبنا معكم — مخطط قاعدة البيانات (Supabase / PostgreSQL)
--  شغّل هذا الملف كاملًا مرة واحدة من: Supabase → SQL Editor → New query
--  الملف آمن لإعادة التشغيل (idempotent) ولا يحذف بيانات موجودة.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1) الجداول
-- ---------------------------------------------------------------------

-- إعدادات الحملة (عامة للقراءة؛ لا تضع فيها أي أسرار)
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- المشاركات/المشاركون (خاص — لا سياسات قراءة عامة)
create table if not exists public.participants (
  id           uuid primary key default gen_random_uuid(),
  token_hash   text not null,
  name         text not null check (char_length(name) between 2 and 80),
  role         text not null check (role in ('student','family','staff')),
  stage        text,
  class_name   text,
  consent_show boolean not null default false,
  created_at   timestamptz not null default now()
);

-- سجل المشاركات المحتسبة في الخريطة (خاص)
create table if not exists public.participations (
  id            uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  kind          text not null check (kind in ('challenge','letter','drawing')),
  ref_id        uuid,
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  counted       boolean not null default false,
  name_approved boolean not null default false,
  tile_idx      int,
  created_at    timestamptz not null default now(),
  approved_at   timestamptz
);
-- يمنع احتساب المشاركة نفسها أكثر من مرة
create unique index if not exists participations_unique_once
  on public.participations (participant_id, kind, (coalesce(ref_id, '00000000-0000-0000-0000-000000000000'::uuid)));

-- قطع خريطة العز (عامة: لا تحتوي إلا ما يجوز نشره بعد الاعتماد)
create table if not exists public.tiles (
  idx            int primary key,
  lit            boolean not null default false,
  public_name    text,
  public_message text,
  lit_at         timestamptz
);

-- أسئلة التحدي (خاصة — تُقدَّم عبر الخادم بدون الإجابات)
create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('mcq','tf','match','order')),
  category    text not null default 'general',
  prompt      text not null,
  payload     jsonb not null,
  explanation text not null default '',
  source      text not null default '',
  verified    boolean not null default false,
  active      boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  constraint questions_active_needs_verification check (not active or (verified and char_length(source) > 0))
);

create table if not exists public.challenge_results (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  score          int not null,
  total          int not null,
  answers        jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now()
);

-- رسائل الوفاء (خاصة) + جدار الوفاء (عام: المعتمد فقط)
create table if not exists public.letters (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  author_name    text not null,
  body           text not null check (char_length(body) between 5 and 1000),
  show_name      boolean not null default false,
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);
create table if not exists public.wall_letters (
  id          uuid primary key,
  body        text not null,
  public_name text,
  created_at  timestamptz not null default now()
);

-- الرسومات (خاصة) + المعرض العام (المعتمد فقط)
create table if not exists public.drawings (
  id             uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  author_name    text not null,
  class_label    text,
  title          text not null check (char_length(title) between 2 and 100),
  description    text,
  storage_path   text not null,
  mime           text not null,
  uploaded       boolean not null default false,
  show_name      boolean not null default false,
  status         text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz
);
create table if not exists public.wall_drawings (
  id          uuid primary key,
  title       text not null,
  description text,
  public_name text,
  class_label text,
  image_path  text not null,
  created_at  timestamptz not null default now()
);

-- معرض الاعتزاز: صور/فيديو/شواهد مبادرات يضيفها المسؤول
create table if not exists public.gallery_items (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('image','video','initiative')),
  title        text not null,
  caption      text,
  media_path   text,
  external_url text,
  sort_order   int not null default 0,
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);

create table if not exists public.admins (
  email text primary key
);

create table if not exists public.certificates (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  serial         text not null,
  issued_by      text not null default 'self',
  issued_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2) الإعدادات الافتراضية
-- ---------------------------------------------------------------------
insert into public.settings (key, value) values
  ('tile_count',           '150'::jsonb),
  ('target',               '150'::jsonb),
  ('per_kind_limit',       '1'::jsonb),
  ('challenge_count',      '10'::jsonb),
  ('auto_count_challenge', 'true'::jsonb),
  ('campaign_name',        '"يا مال العز | قلوبنا معكم"'::jsonb),
  ('program_name',         '"برنامج اعتزاز"'::jsonb),
  ('school_name',          '"معهد الرياض النموذجي المتوسط"'::jsonb),
  ('supervisors',          '"عزيزة الشهري – غادة العتيبي"'::jsonb),
  ('site_url',             '""'::jsonb),
  ('certificates_self',    'true'::jsonb),
  ('letters_open',         'true'::jsonb),
  ('drawings_open',        'true'::jsonb),
  ('live_letter_seconds',  '10'::jsonb)
on conflict (key) do nothing;

insert into public.tiles (idx)
select g from generate_series(0, 149) g
where not exists (select 1 from public.tiles);

-- ---------------------------------------------------------------------
-- 3) الدوال (تُنفَّذ من الخادم فقط بمفتاح service_role)
-- ---------------------------------------------------------------------

create or replace function public.register_participant(
  p_name text, p_role text, p_stage text, p_class text, p_consent boolean, p_token_hash text
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  insert into participants (name, role, stage, class_name, consent_show, token_hash)
  values (trim(p_name), p_role, nullif(trim(coalesce(p_stage,'')),''), nullif(trim(coalesce(p_class,'')),''), coalesce(p_consent,false), p_token_hash)
  returning id into v_id;
  return v_id;
end $$;

-- يحدّث بيانات الموافقة على العرض
create or replace function public.update_consent(p_participant uuid, p_consent boolean)
returns void language sql security definer set search_path = public as $$
  update participants set consent_show = p_consent where id = p_participant;
$$;

-- تحديث نص/اسم القطعة المضاءة تبعًا لحالة الاعتماد
create or replace function public._refresh_tile(p_part uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pt record; v_name text; v_msg text;
begin
  select pp.*, pa.name as pname, pa.consent_show as pconsent into pt
    from participations pp join participants pa on pa.id = pp.participant_id where pp.id = p_part;
  if not found or pt.tile_idx is null then return; end if;
  v_name := null; v_msg := null;
  if pt.name_approved then
    if pt.kind = 'letter' then
      select case when l.show_name then pt.pname end, case when l.show_name then l.body end
        into v_name, v_msg from letters l where l.id = pt.ref_id and l.status = 'approved';
    elsif pt.kind = 'drawing' then
      select case when d.show_name then pt.pname end into v_name from drawings d where d.id = pt.ref_id and d.status = 'approved';
    else
      v_name := case when pt.pconsent then pt.pname end;
    end if;
  end if;
  update tiles set public_name = v_name, public_message = v_msg where idx = pt.tile_idx;
end $$;

-- اعتماد/إلغاء اعتماد مشاركة (يضيء قطعة أو يطفئها)
create or replace function public.set_participation(p_id uuid, p_approve boolean, p_name_ok boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare pt participations%rowtype; v_limit int; v_cnt int; v_idx int; v_counted boolean; v_next uuid;
begin
  select * into pt from participations where id = p_id for update;
  if not found then return jsonb_build_object('ok', false); end if;
  select coalesce((select (value)::text::int from settings where key = 'per_kind_limit'), 1) into v_limit;

  if p_approve then
    if pt.status <> 'approved' then
      select count(*) into v_cnt from participations
        where participant_id = pt.participant_id and kind = pt.kind and status = 'approved' and counted;
      v_counted := v_cnt < v_limit;
      update participations set status = 'approved', counted = v_counted, approved_at = now() where id = p_id;
      if v_counted then
        select idx into v_idx from tiles where not lit order by random() limit 1 for update skip locked;
        if v_idx is not null then
          update tiles set lit = true, lit_at = now() where idx = v_idx;
          update participations set tile_idx = v_idx where id = p_id;
        end if;
      end if;
    end if;
    update participations set name_approved = coalesce(p_name_ok, false) where id = p_id;
    perform _refresh_tile(p_id);
  else
    if pt.tile_idx is not null then
      update tiles set lit = false, public_name = null, public_message = null, lit_at = null where idx = pt.tile_idx;
    end if;
    update participations
      set status = case when pt.status = 'rejected' then 'rejected' else 'pending' end,
          counted = false, name_approved = false, tile_idx = null, approved_at = null
      where id = p_id;
    -- إن وُجدت مشاركة معتمدة لنفس النوع غير محتسبة بسبب الحد، تُحتسب الآن
    if pt.counted then
      select id into v_next from participations
        where participant_id = pt.participant_id and kind = pt.kind and status = 'approved' and not counted and id <> p_id
        order by approved_at limit 1;
      if v_next is not null then
        select idx into v_idx from tiles where not lit order by random() limit 1 for update skip locked;
        update participations set counted = true, tile_idx = v_idx where id = v_next;
        if v_idx is not null then update tiles set lit = true, lit_at = now() where idx = v_idx; end if;
        perform _refresh_tile(v_next);
      end if;
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- إنهاء التحدي: تُسجَّل النتيجة، وتُحتسب مشاركة واحدة فقط لكل مشاركة
create or replace function public.finish_challenge(p_participant uuid, p_score int, p_total int, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_part uuid; v_first boolean := false; v_auto boolean; v_tile int;
begin
  insert into challenge_results (participant_id, score, total, answers) values (p_participant, p_score, p_total, coalesce(p_answers,'[]'::jsonb));
  select id into v_part from participations where participant_id = p_participant and kind = 'challenge';
  if v_part is null then
    v_first := true;
    insert into participations (participant_id, kind) values (p_participant, 'challenge') returning id into v_part;
    select coalesce((select (value)::text::boolean from settings where key = 'auto_count_challenge'), true) into v_auto;
    if v_auto then perform set_participation(v_part, true, false); end if;
  end if;
  select tile_idx into v_tile from participations where id = v_part;
  return jsonb_build_object('first', v_first, 'tile_idx', v_tile,
    'status', (select status from participations where id = v_part));
end $$;

create or replace function public.submit_letter(p_participant uuid, p_body text, p_show boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_name text;
begin
  select name into v_name from participants where id = p_participant;
  if v_name is null then raise exception 'participant not found'; end if;
  insert into letters (participant_id, author_name, body, show_name) values (p_participant, v_name, trim(p_body), coalesce(p_show,false)) returning id into v_id;
  insert into participations (participant_id, kind, ref_id) values (p_participant, 'letter', v_id);
  return v_id;
end $$;

create or replace function public.review_letter(p_id uuid, p_decision text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l letters%rowtype; v_part uuid;
begin
  select * into l from letters where id = p_id for update;
  if not found then return jsonb_build_object('ok', false); end if;
  select id into v_part from participations where kind = 'letter' and ref_id = p_id;
  if p_decision = 'approve' then
    update letters set status = 'approved', reviewed_at = now() where id = p_id;
    insert into wall_letters (id, body, public_name, created_at)
      values (l.id, l.body, case when l.show_name then l.author_name end, now())
      on conflict (id) do update set body = excluded.body, public_name = excluded.public_name;
    perform set_participation(v_part, true, l.show_name);
  else
    update letters set status = case when p_decision = 'reject' then 'rejected' else 'pending' end, reviewed_at = now() where id = p_id;
    delete from wall_letters where id = p_id;
    perform set_participation(v_part, false, false);
    if p_decision = 'reject' then update participations set status = 'rejected' where id = v_part; end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- إنشاء سجل رسمة (قبل رفع الملف)
create or replace function public.begin_drawing(p_participant uuid, p_title text, p_desc text, p_show boolean, p_mime text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid(); v_name text; v_class text; v_ext text; v_path text;
begin
  select name, class_name into v_name, v_class from participants where id = p_participant;
  if v_name is null then raise exception 'participant not found'; end if;
  v_ext := case p_mime when 'image/png' then 'png' when 'image/webp' then 'webp' else 'jpg' end;
  v_path := p_participant::text || '/' || v_id::text || '.' || v_ext;
  insert into drawings (id, participant_id, author_name, class_label, title, description, storage_path, mime, show_name)
    values (v_id, p_participant, v_name, v_class, trim(p_title), nullif(trim(coalesce(p_desc,'')),''), v_path, p_mime, coalesce(p_show,false));
  return jsonb_build_object('id', v_id, 'path', v_path);
end $$;

create or replace function public.complete_drawing(p_id uuid, p_participant uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update drawings set uploaded = true where id = p_id and participant_id = p_participant;
  if not found then return jsonb_build_object('ok', false); end if;
  insert into participations (participant_id, kind, ref_id) values (p_participant, 'drawing', p_id) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.review_drawing(p_id uuid, p_decision text, p_public_path text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d drawings%rowtype; v_part uuid;
begin
  select * into d from drawings where id = p_id for update;
  if not found then return jsonb_build_object('ok', false); end if;
  select id into v_part from participations where kind = 'drawing' and ref_id = p_id;
  if p_decision = 'approve' then
    update drawings set status = 'approved', reviewed_at = now() where id = p_id;
    insert into wall_drawings (id, title, description, public_name, class_label, image_path, created_at)
      values (d.id, d.title, d.description, case when d.show_name then d.author_name end,
              case when d.show_name then d.class_label end, p_public_path, now())
      on conflict (id) do update set title = excluded.title, description = excluded.description,
        public_name = excluded.public_name, class_label = excluded.class_label, image_path = excluded.image_path;
    if v_part is not null then perform set_participation(v_part, true, d.show_name); end if;
  else
    update drawings set status = case when p_decision = 'reject' then 'rejected' else 'pending' end, reviewed_at = now() where id = p_id;
    delete from wall_drawings where id = p_id;
    if v_part is not null then
      perform set_participation(v_part, false, false);
      if p_decision = 'reject' then update participations set status = 'rejected' where id = v_part; end if;
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- اعتماد/سحب عرض اسم صاحبة مشاركة التحدي على القطعة
create or replace function public.set_name_approval(p_participation uuid, p_ok boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update participations set name_approved = p_ok where id = p_participation and status = 'approved';
  perform _refresh_tile(p_participation);
  return jsonb_build_object('ok', true);
end $$;

-- تغيير عدد القطع (لا يُطفئ قطعًا مضاءة؛ تُنقل القطع المضاءة إلى مواضع شاغرة)
create or replace function public.set_tile_count(p_n int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cur int; moved record; v_free int; v_lit_over int; v_free_low int;
begin
  if p_n < 20 or p_n > 600 then raise exception 'tile_count must be between 20 and 600'; end if;
  select count(*) into cur from tiles;
  if p_n > cur then
    insert into tiles (idx) select g from generate_series(cur, p_n - 1) g;
  elsif p_n < cur then
    select count(*) into v_lit_over from tiles where idx >= p_n and lit;
    select count(*) into v_free_low from tiles where idx < p_n and not lit;
    if v_lit_over > v_free_low then raise exception 'عدد القطع المضاءة أكبر من العدد الجديد'; end if;
    for moved in select * from tiles where idx >= p_n and lit order by idx loop
      select idx into v_free from tiles where idx < p_n and not lit order by random() limit 1;
      update tiles set lit = true, public_name = moved.public_name, public_message = moved.public_message, lit_at = moved.lit_at where idx = v_free;
      update participations set tile_idx = v_free where tile_idx = moved.idx;
    end loop;
    delete from tiles where idx >= p_n;
  end if;
  insert into settings (key, value) values ('tile_count', to_jsonb(p_n))
    on conflict (key) do update set value = excluded.value, updated_at = now();
  return jsonb_build_object('ok', true, 'tiles', p_n);
end $$;

create or replace function public.issue_certificate(p_participant uuid, p_by text)
returns text language plpgsql security definer set search_path = public as $$
declare v_serial text;
begin
  select serial into v_serial from certificates where participant_id = p_participant;
  if v_serial is null then
    v_serial := 'YME-' || to_char(now(), 'YYMM') || '-' || upper(substr(replace(p_participant::text, '-', ''), 1, 6));
    insert into certificates (participant_id, serial, issued_by) values (p_participant, v_serial, p_by);
  end if;
  return v_serial;
end $$;

-- الحالة العامة للمنصة: الإعدادات + العدادات + القطع المضاءة
create or replace function public.public_state() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'settings',   (select coalesce(jsonb_object_agg(key, value), '{}'::jsonb) from settings),
    'counts',     jsonb_build_object(
                    'participants', (select count(*) from participants),
                    'counted',      (select count(*) from participations where status = 'approved' and counted),
                    'letters',      (select count(*) from wall_letters),
                    'drawings',     (select count(*) from wall_drawings)),
    'tile_total', (select count(*) from tiles),
    'tiles',      (select coalesce(jsonb_agg(jsonb_build_object('i', idx, 'n', public_name, 'm', public_message, 't', lit_at) order by idx), '[]'::jsonb) from tiles where lit)
  );
$$;

-- حالة مشاركة بعينها (للوسام والشهادة)
create or replace function public.participant_status(p_participant uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'participations', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'status', status, 'counted', counted, 'at', created_at)), '[]'::jsonb) from participations where participant_id = p_participant),
    'best_score',     (select max(score) from challenge_results where participant_id = p_participant),
    'best_total',     (select total from challenge_results where participant_id = p_participant order by score desc, created_at limit 1),
    'certificate',    (select serial from certificates where participant_id = p_participant)
  );
$$;

-- ملخص لوحة الإدارة
create or replace function public.admin_overview() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'participants', (select count(*) from participants),
    'counted',      (select count(*) from participations where status = 'approved' and counted),
    'by_role',      (select coalesce(jsonb_object_agg(role, c), '{}'::jsonb) from (select role, count(*) c from participants group by role) r),
    'by_group',     (select coalesce(jsonb_agg(jsonb_build_object('role', role, 'stage', stage, 'class', class_name, 'participants', n, 'counted', k) order by stage nulls last, class_name nulls last), '[]'::jsonb)
                       from (select pa.role, pa.stage, pa.class_name, count(distinct pa.id) n,
                                    count(pp.id) filter (where pp.status = 'approved' and pp.counted) k
                             from participants pa left join participations pp on pp.participant_id = pa.id
                             group by pa.role, pa.stage, pa.class_name) g),
    'letters',      (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb) from (select status, count(*) c from letters group by status) s),
    'drawings',     (select coalesce(jsonb_object_agg(status, c), '{}'::jsonb) from (select status, count(*) c from drawings where uploaded group by status) s),
    'challenge',    jsonb_build_object(
                      'attempts',   (select count(*) from challenge_results),
                      'completers', (select count(distinct participant_id) from challenge_results),
                      'avg_pct',    (select round(avg(score::numeric / nullif(total,0) * 100), 1) from challenge_results),
                      'by_question',(select coalesce(jsonb_agg(jsonb_build_object('q', q, 'attempts', n, 'correct', ok) order by n desc), '[]'::jsonb)
                                      from (select a->>'q' q, count(*) n, count(*) filter (where (a->>'ok')::boolean) ok
                                            from challenge_results r, jsonb_array_elements(r.answers) a group by a->>'q') x)),
    'certificates', (select count(*) from certificates)
  );
$$;

-- قائمة المشاركين للإدارة
create or replace function public.admin_participants() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(row_to_json(t) order by t.created_at desc), '[]'::jsonb) from (
    select pa.id, pa.name, pa.role, pa.stage, pa.class_name, pa.consent_show, pa.created_at,
      (select count(*) from participations pp where pp.participant_id = pa.id and pp.status = 'approved' and pp.counted) as counted,
      (select max(score) from challenge_results r where r.participant_id = pa.id) as best_score,
      (select total from challenge_results r where r.participant_id = pa.id order by score desc limit 1) as best_total,
      (select pp.id from participations pp where pp.participant_id = pa.id and pp.kind = 'challenge' limit 1) as challenge_part,
      (select pp.name_approved from participations pp where pp.participant_id = pa.id and pp.kind = 'challenge' limit 1) as challenge_name_ok,
      (select serial from certificates c where c.participant_id = pa.id) as certificate
    from participants pa
  ) t;
$$;

-- ---------------------------------------------------------------------
-- 4) الأمان: RLS + الصلاحيات
-- ---------------------------------------------------------------------
alter table public.settings          enable row level security;
alter table public.participants      enable row level security;
alter table public.participations    enable row level security;
alter table public.tiles             enable row level security;
alter table public.questions         enable row level security;
alter table public.challenge_results enable row level security;
alter table public.letters           enable row level security;
alter table public.wall_letters      enable row level security;
alter table public.drawings          enable row level security;
alter table public.wall_drawings     enable row level security;
alter table public.gallery_items     enable row level security;
alter table public.admins            enable row level security;
alter table public.certificates      enable row level security;

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings for select using (true);
drop policy if exists "public read tiles" on public.tiles;
create policy "public read tiles" on public.tiles for select using (true);
drop policy if exists "public read wall_letters" on public.wall_letters;
create policy "public read wall_letters" on public.wall_letters for select using (true);
drop policy if exists "public read wall_drawings" on public.wall_drawings;
create policy "public read wall_drawings" on public.wall_drawings for select using (true);
drop policy if exists "public read gallery" on public.gallery_items;
create policy "public read gallery" on public.gallery_items for select using (published);

-- كل ما عدا الجداول العامة مغلق تمامًا أمام المفتاح العام (anon) والمستخدمين المسجلين
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke all on all functions in schema public from public, anon, authenticated;
    grant usage on schema public to anon, authenticated;
    grant select on public.settings, public.tiles, public.wall_letters, public.wall_drawings, public.gallery_items to anon, authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on all tables in schema public to service_role;
    grant execute on all functions in schema public to service_role;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 5) التحديث المباشر (Realtime) — الجداول العامة فقط
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['tiles','settings','wall_letters','wall_drawings','gallery_items'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 6) التخزين (Storage): submissions خاص، published عام
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit)
      values ('submissions', 'submissions', false, 12582912)
      on conflict (id) do update set public = false;
    insert into storage.buckets (id, name, public, file_size_limit)
      values ('published', 'published', true, 52428800)
      on conflict (id) do update set public = true;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 7) حذف مشاركة بالكامل (حماية الخصوصية): يزيل بياناتها وما نُشر منها
-- ---------------------------------------------------------------------
create or replace function public.delete_participant(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_paths jsonb; v_ids uuid[];
begin
  update tiles set lit = false, public_name = null, public_message = null, lit_at = null
    where idx in (select tile_idx from participations where participant_id = p_id and tile_idx is not null);
  delete from wall_letters  where id in (select id from letters  where participant_id = p_id);
  delete from wall_drawings where id in (select id from drawings where participant_id = p_id);
  select coalesce(jsonb_agg(storage_path), '[]'::jsonb) into v_paths from drawings where participant_id = p_id;
  select coalesce(array_agg(id), '{}') into v_ids from drawings where participant_id = p_id;
  delete from participants where id = p_id;
  return jsonb_build_object('ok', true, 'paths', v_paths, 'ids', to_jsonb(v_ids));
end $$;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on all functions in schema public from public, anon, authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on all functions in schema public to service_role;
  end if;
end $$;
