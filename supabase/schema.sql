-- Eventora database. Run once in the Supabase SQL editor, then run seed.sql.
--
-- Security model: Row Level Security on every table. Visitors can only read published
-- content. Anything involving money or stock goes through the functions below, which
-- compute prices on the server.

------------------------------------------------------------------ tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  city text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.events (
  id text primary key default gen_random_uuid()::text,
  title text not null check (title <> ''),
  artist text not null default '',
  category text not null check (category in ('concert', 'festival', 'classical', 'theatre', 'sport', 'conference')),
  city text not null,
  venue text not null,
  address text not null default '',
  starts_at timestamptz not null,
  image text not null default '',
  image_credit text not null default '',
  description text not null default '',
  featured boolean not null default false,
  status text not null default 'published' check (status in ('published', 'draft'))
);

create table public.ticket_tiers (
  id text primary key default gen_random_uuid()::text,
  event_id text not null references public.events (id) on delete cascade,
  position int not null default 0,
  name text not null,
  perks text not null default '',
  price bigint not null check (price >= 0),
  capacity int not null check (capacity >= 0),
  -- Seat numbers (1..capacity) that are already sold.
  taken_seats int[] not null default '{}',
  sold int generated always as (cardinality(taken_seats)) stored,
  check (cardinality(taken_seats) <= capacity)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id text not null,
  event_title text not null,
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null,
  lines jsonb not null,
  subtotal bigint not null,
  fee bigint not null,
  total bigint not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  payment_ref text not null default '',
  created_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id text not null,
  event_title text not null,
  artist text not null,
  holder_name text not null,
  venue text not null,
  city text not null,
  starts_at timestamptz not null,
  image text not null,
  tier_name text not null,
  gate int not null,
  row_no int not null,
  seat int not null,
  status text not null default 'valid' check (status in ('valid', 'used', 'void'))
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null default '',
  status text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table public.surveys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  booking_id uuid not null unique references public.bookings (id) on delete cascade,
  satisfaction int not null check (satisfaction between 1 and 5),
  ease int not null check (ease between 1 and 5),
  recommend int not null check (recommend between 0 and 10),
  comment text not null default '',
  created_at timestamptz not null default now()
);

------------------------------------------------------------------ helpers

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and not blocked)
$$;

create function public.require_active_user() returns public.profiles
language plpgsql stable security definer set search_path = public as $$
declare p profiles;
begin
  select * into p from profiles where id = auth.uid();
  if p.id is null then raise exception 'برای ادامه ابتدا وارد حساب خود شوید.'; end if;
  if p.blocked then raise exception 'این حساب مسدود شده است.'; end if;
  return p;
end $$;

create function public.require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'این بخش فقط برای مدیر در دسترس است.'; end if;
end $$;

create function public.random_code(prefix text) returns text
language sql volatile as $$
  select prefix || '-' || substr(h, 1, 4) || '-' || substr(h, 5, 4)
  from (select upper(replace(gen_random_uuid()::text, '-', '')) as h) x
$$;

------------------------------------------------------------------ triggers

-- Every new account gets a profile. The role is never taken from the signup data.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, phone, city)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    coalesce(new.raw_user_meta_data ->> 'city', '')
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Only an admin may change roles or block accounts, and never their own.
-- (auth.uid() is null in the SQL editor, which is how the first admin is created.)
create function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null
     and (new.role <> old.role or new.blocked <> old.blocked or new.email <> old.email) then
    if not is_admin() or old.id = auth.uid() then
      raise exception 'تغییر این فیلد مجاز نیست.';
    end if;
  end if;
  return new;
end $$;

create trigger protect_profile before update on public.profiles
for each row execute function public.protect_profile();

create function public.protect_sold_event() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from bookings where event_id = old.id and status = 'paid') then
    raise exception 'این رویداد فروش دارد. ابتدا رزروها را لغو کنید یا آن را پیش‌نویس کنید.';
  end if;
  return old;
end $$;

create trigger protect_sold_event before delete on public.events
for each row execute function public.protect_sold_event();

------------------------------------------------------------------ row level security

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.ticket_tiers enable row level security;
alter table public.bookings enable row level security;
alter table public.tickets enable row level security;
alter table public.reviews enable row level security;
alter table public.surveys enable row level security;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;

create policy "read own profile" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "update own profile" on public.profiles for update using (id = auth.uid() or public.is_admin());

create policy "read events" on public.events for select using (status = 'published' or public.is_admin());
create policy "admin writes events" on public.events for all using (public.is_admin()) with check (public.is_admin());

create policy "read tiers" on public.ticket_tiers for select using (
  exists (select 1 from public.events e where e.id = event_id)
);
create policy "admin writes tiers" on public.ticket_tiers for all using (public.is_admin()) with check (public.is_admin());

-- No insert/update policies for users: bookings and tickets are created by functions only.
create policy "read own bookings" on public.bookings for select using (user_id = auth.uid() or public.is_admin());
create policy "read own tickets" on public.tickets for select using (user_id = auth.uid() or public.is_admin());
create policy "admin updates tickets" on public.tickets for update using (public.is_admin());

create policy "read reviews" on public.reviews for select
  using (status = 'visible' or user_id = auth.uid() or public.is_admin());
create policy "admin updates reviews" on public.reviews for update using (public.is_admin());
create policy "admin deletes reviews" on public.reviews for delete using (public.is_admin());

create policy "read own surveys" on public.surveys for select using (user_id = auth.uid() or public.is_admin());

------------------------------------------------------------------ booking and payment

-- True when every seat exists in the section, is listed once, and is still free.
create function public.seats_are_free(t public.ticket_tiers, seats int[]) returns boolean
language sql immutable as $$
  select (select count(distinct s) from unnest(seats) s) = cardinality(seats)
     and not exists (select 1 from unnest(seats) s where s is null or s < 1 or s > t.capacity)
     and not (t.taken_seats && seats)
$$;

-- p_selection looks like {"<tier id>": [seat numbers]}.
create function public.create_booking(p_event_id text, p_selection jsonb) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  me profiles := require_active_user();
  ev events;
  tier ticket_tiers;
  item record;
  seats int[];
  qty int;
  total_count int := 0;
  v_subtotal bigint := 0;
  v_fee bigint;
  v_lines jsonb := '[]';
  result bookings;
begin
  select * into ev from events where id = p_event_id and status = 'published';
  if ev.id is null then raise exception 'فروش این رویداد فعال نیست.'; end if;

  for item in select key, value from jsonb_each(p_selection) loop
    seats := array(select x::int from jsonb_array_elements_text(item.value) x order by 1);
    qty := cardinality(seats);
    continue when qty = 0;
    select * into tier from ticket_tiers where id = item.key and event_id = ev.id;
    if tier.id is null then raise exception 'نوع بلیت انتخاب‌شده وجود ندارد.'; end if;
    if not seats_are_free(tier, seats) then raise exception 'صندلی انتخاب‌شده دیگر در دسترس نیست. دوباره انتخاب کنید.'; end if;
    total_count := total_count + qty;
    v_subtotal := v_subtotal + tier.price * qty;
    v_lines := v_lines || jsonb_build_object('tierId', tier.id, 'tierName', tier.name, 'unitPrice', tier.price, 'quantity', qty, 'seats', to_jsonb(seats));
  end loop;

  if total_count = 0 then raise exception 'حداقل یک صندلی انتخاب کنید.'; end if;
  if total_count > 8 then raise exception 'در هر سفارش حداکثر ۸ بلیت قابل خرید است.'; end if;
  v_fee := round(v_subtotal * 0.05);

  insert into bookings (code, user_id, event_id, event_title, buyer_name, buyer_email, buyer_phone, lines, subtotal, fee, total)
  values (random_code('ORD'), me.id, ev.id, ev.title, me.full_name, me.email, me.phone, v_lines, v_subtotal, v_fee, v_subtotal + v_fee)
  returning * into result;
  return result;
end $$;

-- SIMULATED PAYMENT. The buyer reports success or failure.
-- For a real gateway: verify the payment on your server, call this with the service-role key,
-- and run:  revoke execute on function public.pay_booking from authenticated, anon, public;
-- (also replace the auth.uid() ownership check with the verified booking id).
create function public.pay_booking(p_booking_id uuid, p_success boolean) returns public.bookings
language plpgsql security definer set search_path = public as $$
declare
  me profiles := require_active_user();
  b bookings;
  ev events;
  tier ticket_tiers;
  line jsonb;
  seats int[];
  n int;
begin
  select * into b from bookings where id = p_booking_id and user_id = me.id for update;
  if b.id is null then raise exception 'رزرو پیدا نشد.'; end if;
  if b.status = 'paid' then raise exception 'این رزرو قبلاً پرداخت شده است.'; end if;
  if b.status = 'cancelled' then raise exception 'این رزرو لغو شده است.'; end if;

  if not p_success then
    update bookings set status = 'failed' where id = b.id returning * into b;
    return b;
  end if;

  select * into ev from events where id = b.event_id;
  if ev.id is null then raise exception 'رویداد پیدا نشد.'; end if;

  for line in select * from jsonb_array_elements(b.lines) loop
    -- Row lock: two buyers cannot take the same seat.
    select * into tier from ticket_tiers where id = line ->> 'tierId' for update;
    seats := array(select x::int from jsonb_array_elements_text(line -> 'seats') x);
    if tier.id is null or not seats_are_free(tier, seats) then
      raise exception 'این صندلی همین حالا فروخته شد. صندلی دیگری انتخاب کنید.';
    end if;
    foreach n in array seats loop
      insert into tickets (code, booking_id, user_id, event_id, event_title, artist, holder_name, venue, city, starts_at, image, tier_name, gate, row_no, seat)
      values (random_code('EVT'), b.id, me.id, ev.id, ev.title, ev.artist, b.buyer_name, ev.venue, ev.city, ev.starts_at, ev.image,
              tier.name, (tier.position % 8) + 1, (n - 1) / 12 + 1, (n - 1) % 12 + 1);
    end loop;
    update ticket_tiers set taken_seats = taken_seats || seats where id = tier.id;
  end loop;

  update bookings set status = 'paid', payment_ref = random_code('SIM') where id = b.id returning * into b;
  return b;
end $$;

-- Internal: give paid seats back and void the tickets.
create function public.release_booking(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; line jsonb;
begin
  select * into b from bookings where id = p_id for update;
  if b.id is null or b.status <> 'paid' then return; end if;
  for line in select * from jsonb_array_elements(b.lines) loop
    update ticket_tiers
    set taken_seats = array(
      select s from unnest(taken_seats) s
      where s not in (select x::int from jsonb_array_elements_text(line -> 'seats') x)
    )
    where id = line ->> 'tierId';
  end loop;
  update tickets set status = 'void' where booking_id = b.id;
end $$;
revoke execute on function public.release_booking(uuid) from public, anon, authenticated;

create function public.admin_cancel_booking(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  perform release_booking(p_id);
  update bookings set status = 'cancelled' where id = p_id;
end $$;

create function public.admin_delete_booking(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  perform release_booking(p_id);
  delete from bookings where id = p_id;
end $$;

create function public.admin_delete_user(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform require_admin();
  if p_id = auth.uid() then raise exception 'نمی‌توانید حساب خودتان را تغییر دهید.'; end if;
  perform release_booking(id) from bookings where user_id = p_id;
  delete from auth.users where id = p_id;
  -- profiles cascade from auth.users; this also covers setups without the cascade.
  delete from profiles where id = p_id;
end $$;

------------------------------------------------------------------ events, tickets, reviews

-- Saves an event and its ticket tiers in one transaction.
create function public.save_event(p jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_id text := coalesce(nullif(p ->> 'id', ''), gen_random_uuid()::text);
  t jsonb;
  i int := 0;
  keep text[] := '{}';
  v_tier text;
  is_new boolean := coalesce(p ->> 'id', '') = '';
begin
  perform require_admin();
  if jsonb_array_length(coalesce(p -> 'tiers', '[]')) = 0 then raise exception 'حداقل یک نوع بلیت تعریف کنید.'; end if;

  insert into events (id, title, artist, category, city, venue, address, starts_at, image, image_credit, description, featured, status)
  values (v_id, p ->> 'title', p ->> 'artist', p ->> 'category', p ->> 'city', p ->> 'venue', p ->> 'address',
          (p ->> 'startsAt')::timestamptz, p ->> 'image', p ->> 'imageCredit', p ->> 'description',
          (p ->> 'featured')::boolean, p ->> 'status')
  on conflict (id) do update set
    title = excluded.title, artist = excluded.artist, category = excluded.category, city = excluded.city,
    venue = excluded.venue, address = excluded.address, starts_at = excluded.starts_at, image = excluded.image,
    image_credit = excluded.image_credit, description = excluded.description, featured = excluded.featured,
    status = excluded.status;

  for t in select * from jsonb_array_elements(p -> 'tiers') loop
    v_tier := case when is_new or coalesce(t ->> 'id', '') = '' then gen_random_uuid()::text else t ->> 'id' end;
    keep := keep || v_tier;
    insert into ticket_tiers (id, event_id, position, name, perks, price, capacity)
    values (v_tier, v_id, i, t ->> 'name', coalesce(t ->> 'perks', ''), (t ->> 'price')::bigint, (t ->> 'capacity')::int)
    on conflict (id) do update set
      position = excluded.position, name = excluded.name, perks = excluded.perks,
      price = excluded.price, capacity = excluded.capacity
    where ticket_tiers.event_id = v_id;
    i := i + 1;
  end loop;

  if exists (select 1 from ticket_tiers tt, unnest(tt.taken_seats) s where tt.event_id = v_id and s > tt.capacity) then
    raise exception 'صندلی‌های فروخته‌شده نباید حذف شوند.';
  end if;
  if exists (select 1 from ticket_tiers where event_id = v_id and not (id = any (keep)) and sold > 0) then
    raise exception 'نوع بلیتی که فروش داشته قابل حذف نیست.';
  end if;
  delete from ticket_tiers where event_id = v_id and not (id = any (keep));
  return v_id;
end $$;

create function public.verify_ticket(p_code text)
returns table (code text, event_title text, holder_name text, venue text, city text, starts_at timestamptz, tier_name text, status text)
language sql stable security definer set search_path = public as $$
  select t.code, t.event_title, t.holder_name, t.venue, t.city, t.starts_at, t.tier_name, t.status
  from tickets t where t.code = upper(trim(p_code))
$$;

create function public.add_review(p_event_id text, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = public as $$
declare me profiles := require_active_user();
begin
  insert into reviews (event_id, user_id, user_name, rating, comment)
  values (p_event_id, me.id, me.full_name, p_rating, left(trim(p_comment), 600))
  on conflict (event_id, user_id) do update
    set rating = excluded.rating, comment = excluded.comment, created_at = now();
end $$;

create function public.submit_survey(p_booking_id uuid, p_satisfaction int, p_ease int, p_recommend int, p_comment text)
returns void
language plpgsql security definer set search_path = public as $$
declare me profiles := require_active_user();
begin
  if not exists (select 1 from bookings where id = p_booking_id and user_id = me.id) then
    raise exception 'رزرو پیدا نشد.';
  end if;
  insert into surveys (user_id, booking_id, satisfaction, ease, recommend, comment)
  values (me.id, p_booking_id, p_satisfaction, p_ease, p_recommend, left(p_comment, 600))
  on conflict (booking_id) do update
    set satisfaction = excluded.satisfaction, ease = excluded.ease,
        recommend = excluded.recommend, comment = excluded.comment, created_at = now();
end $$;
