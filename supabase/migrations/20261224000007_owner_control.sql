-- =====================================================================
-- Owner control & automation (Dec 2026)
--   • One OWNER account, tied to an email address. It becomes admin by itself once that
--     email is verified, cannot be demoted or suspended, and is the only account that
--     can appoint/remove admins or change platform settings.
--   • Admins can create and edit gigs for freelancers, and record payments by hand.
--   • Gigs that pass the required checks can go live automatically.
--   • Manual payments are verified automatically when the TID *and* amount match a
--     receipt the admin entered from the real bank / wallet statement.
-- Requires Supabase → Authentication → Email → "Confirm email" to stay ON: without it
-- anybody could register with the owner's address.
-- =====================================================================

-- ---------- Owner ----------
create table public.platform_owner (
  id    boolean primary key default true check (id),   -- at most one row
  email text not null
);
alter table public.platform_owner enable row level security;   -- no policies: never readable from the website
revoke all on public.platform_owner from anon, authenticated;

create or replace function public._is_owner_id(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from auth.users u join platform_owner o on lower(o.email) = lower(u.email)
                 where u.id = p_user and u.email_confirmed_at is not null);
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() and public._is_owner_id(auth.uid());
$$;

create or replace function public._require_owner() returns uuid
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Only the owner account can do this'; end if;
  return auth.uid();
end $$;

create or replace function public._promote_owner(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public._is_owner_id(p_user) then return; end if;
  perform public._trust(true);
  update profiles set role = 'admin', status = 'active', profile_completed = true where id = p_user;
  perform public._trust(false);
end $$;

-- Runs after on_auth_user_created (triggers fire in name order), so the profile already exists
create or replace function public.auth_owner_sync() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public._promote_owner(new.id);
  return new;
end $$;
create trigger on_auth_user_owner after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.auth_owner_sync();

-- Change the owner later (SQL Editor only):  select public.set_owner_email('new@email.com');
create or replace function public.set_owner_email(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email'; end if;
  insert into platform_owner (id, email) values (true, lower(trim(p_email))) on conflict (id) do update set email = excluded.email;
  for u in select id from auth.users where lower(email) = lower(trim(p_email)) loop perform public._promote_owner(u); end loop;
end $$;

revoke execute on function public._is_owner_id(uuid), public._require_owner(), public._promote_owner(uuid),
  public.auth_owner_sync(), public.set_owner_email(text) from public, anon, authenticated;

select public.set_owner_email('azhaanashar@gmail.com');

-- ---------- Admin accounts & settings: owner only ----------
create or replace function public.admin_set_role(p_user uuid, p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_admin(); cur public.user_role;
begin
  if p_user = uid then raise exception 'You cannot change your own role'; end if;
  if public._is_owner_id(p_user) then raise exception 'The owner account cannot be changed'; end if;
  select role into cur from profiles where id = p_user;
  if (p_role = 'admin' or cur = 'admin') and not public.is_owner() then raise exception 'Only the owner can add or remove admins'; end if;
  perform public._trust(true);
  update profiles set role = p_role where id = p_user;
  perform public._audit('user.role', 'profile', p_user::text, jsonb_build_object('role', p_role));
  perform public._trust(false);
end $$;

create or replace function public.admin_set_user_status(p_user uuid, p_status public.account_status, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_admin();
begin
  if p_user = uid then raise exception 'You cannot change your own status'; end if;
  if public._is_owner_id(p_user) then raise exception 'The owner account cannot be changed'; end if;
  if exists (select 1 from profiles where id = p_user and role = 'admin') and not public.is_owner() then
    raise exception 'Only the owner can suspend an admin';
  end if;
  perform public._trust(true);
  update profiles set status = p_status where id = p_user;
  if p_status = 'suspended' then update gigs set status = 'unpublished' where freelancer_id = p_user and status = 'published'; end if;
  perform public._audit('user.' || p_status, 'profile', p_user::text, jsonb_build_object('reason', p_reason));
  perform public._trust(false);
end $$;

create or replace function public.admin_set_setting(p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_owner();
begin
  if p_key in ('commission_rate', 'client_service_fee_rate', 'late_compensation_rate') and ((p_value #>> '{}')::numeric < 0 or (p_value #>> '{}')::numeric > 0.5) then
    raise exception 'Rate must be between 0 and 50%%';
  end if;
  if p_key = 'client_fee_free_threshold' and (p_value #>> '{}')::numeric < 0 then raise exception 'Threshold cannot be negative'; end if;
  if p_key = 'level_commission' and exists (select 1 from jsonb_each_text(p_value) e where e.value::numeric < 0 or e.value::numeric > 0.5) then
    raise exception 'Commission must be between 0 and 50%%';
  end if;
  insert into platform_settings (key, value, updated_by, updated_at) values (p_key, p_value, uid, now())
  on conflict (key) do update set value = excluded.value, updated_by = uid, updated_at = now();
  perform public._trust(true);
  perform public._audit('setting.update', 'setting', p_key, jsonb_build_object('value', p_value));
  perform public._trust(false);
end $$;

insert into public.platform_settings (key, value) values
  ('auto_approve_gigs', 'true'),      -- gigs that pass the required checks go live without waiting
  ('auto_verify_payments', 'true')    -- TID + amount found in the admin's receipts → payment approved
on conflict (key) do nothing;

-- ---------- Admins can add and edit gigs for freelancers ----------
create policy gigs_admin_insert on public.gigs for insert to authenticated with check (
  public.is_admin() and exists (select 1 from public.profiles p where p.id = freelancer_id and p.role = 'freelancer' and p.status = 'active'));
create policy gigs_admin_update on public.gigs for update to authenticated using (public.is_admin()) with check (
  exists (select 1 from public.profiles p where p.id = freelancer_id and p.role = 'freelancer'));
create policy gigs_admin_delete on public.gigs for delete to authenticated using (
  public.is_admin() and not exists (select 1 from public.orders o where o.gig_id = gigs.id and o.status not in ('completed', 'cancelled', 'refunded')));
create policy packages_admin_write on public.gig_packages for all to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.gigs_admin_audit() returns trigger
language plpgsql security definer set search_path = public as $$
declare g gigs := case when tg_op = 'DELETE' then old else new end;
begin
  -- direct edits only; approve / reject write their own log line
  if public.is_trusted_context() then return null; end if;
  if public.is_admin() then
    perform public._audit('gig.' || lower(tg_op), 'gig', g.id::text, jsonb_build_object('title', g.title, 'freelancer_id', g.freelancer_id));
  end if;
  return null;
end $$;
create trigger gigs_admin_audit after insert or update or delete on public.gigs for each row execute function public.gigs_admin_audit();

-- ---------- Automatic gig approval ----------
create or replace function public._has_contact_details(p_text text) returns boolean
language sql immutable as $$
  select coalesce(p_text, '') ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'            -- email
      or coalesce(p_text, '') ~* '(https?://|www\.|wa\.me|whats\s*app)'             -- links / WhatsApp
      or coalesce(p_text, '') ~ '(\+?92|0)[\s().-]*3([\s().-]*[0-9]){9}';           -- Pakistani mobile number
$$;

-- Same required checks as the checklist in the gig editor (src/lib/gigQuality.ts)
create or replace function public._gig_passes_auto_checks(p_gig uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select g.cover_url is not null and g.category_id is not null
     and char_length(trim(g.title)) between 25 and 90 and trim(g.title) ~* '^i will '
     and char_length(g.description) >= 120
     and not public._has_contact_details(concat_ws(E'\n', g.title, g.description, g.requirements, g.faqs::text, g.extras::text, array_to_string(g.tags, ' ')))
     and exists (select 1 from gig_packages p where p.gig_id = g.id and p.tier = 'basic')
     and not exists (select 1 from gig_packages p where p.gig_id = g.id
                     and public._has_contact_details(concat_ws(E'\n', p.name, p.description, array_to_string(p.features, ' '))))
  from gigs g where g.id = p_gig;
$$;

create or replace function public.publish_gig(p_gig_id uuid) returns public.gig_status
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_active(); g gigs; new_status public.gig_status; auto boolean := false;
begin
  select * into g from gigs where id = p_gig_id for update;
  if not found or g.freelancer_id <> uid then raise exception 'Gig not found'; end if;
  if not exists (select 1 from profiles where id = uid and role = 'freelancer') then raise exception 'Only freelancers can publish gigs'; end if;
  if g.category_id is null then raise exception 'Choose a category'; end if;
  if char_length(g.description) < 120 then raise exception 'Description must be at least 120 characters'; end if;
  if g.cover_url is null then raise exception 'Add a cover image'; end if;
  if not exists (select 1 from gig_packages where gig_id = g.id and tier = 'basic') then raise exception 'Add at least a Basic package'; end if;
  if public.setting_bool('gig_moderation', true) then
    -- A gig an admin rejected or took down always goes back to a person
    auto := public.setting_bool('auto_approve_gigs', false) and g.rejection_reason is null and public._gig_passes_auto_checks(g.id);
    new_status := case when auto then 'published' else 'pending_review' end;
  else
    new_status := 'published';
  end if;
  perform public._trust(true);
  -- keep rejection_reason while it waits, so unpublish + publish cannot skip the review
  update gigs set status = new_status, rejection_reason = case when new_status = 'published' then null else rejection_reason end,
    published_at = case when new_status = 'published' then coalesce(published_at, now()) else published_at end
  where id = g.id;
  if new_status = 'pending_review' then
    perform public._notify_admins('gig_review', 'Gig awaiting review', g.title, '/admin/gigs');
  elsif auto then
    perform public._notify_admins('gig_review', 'Gig approved automatically', g.title, '/gigs/' || g.id);
    insert into audit_logs (action, entity, entity_id, details) values ('gig.auto_approve', 'gig', g.id::text, jsonb_build_object('title', g.title));
  end if;
  perform public._trust(false);
  return new_status;
end $$;

-- ---------- Receipts from the real statement + automatic payment matching ----------
create or replace function public._norm_ref(p text) returns text
language sql immutable as $$ select upper(regexp_replace(coalesce(p, ''), '[^A-Za-z0-9]', '', 'g')); $$;

create table public.payment_receipts (
  id         uuid primary key default gen_random_uuid(),
  channel    text not null check (channel in ('bank', 'jazzcash', 'easypaisa', 'raast')),
  reference  text not null check (char_length(reference) <= 80),
  ref_norm   text generated always as (public._norm_ref(reference)) stored,
  amount     numeric(12,2) not null check (amount > 0),
  payment_id uuid unique references public.payments(id) on delete set null,   -- each receipt pays for one order only
  added_by   uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (channel, ref_norm)
);
alter table public.payment_receipts enable row level security;
create policy receipts_admin_read on public.payment_receipts for select to authenticated using (public.is_admin());

-- However a manual payment is approved, its receipt is used up
create or replace function public.payments_use_receipt() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.method = 'bank_transfer' then
    update payment_receipts set payment_id = new.id
    where channel = new.channel and ref_norm = public._norm_ref(new.payer_reference) and payment_id is null;
  end if;
  return null;
end $$;
create trigger payments_use_receipt after update of status on public.payments
  for each row when (new.status = 'paid' and old.status is distinct from 'paid') execute function public.payments_use_receipt();

create or replace function public._match_payment(p_payment uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare p payments; r payment_receipts;
begin
  if not public.setting_bool('auto_verify_payments', false) then return false; end if;
  select * into p from payments where id = p_payment;
  if not found or p.status <> 'awaiting_verification' or p.method <> 'bank_transfer' or char_length(public._norm_ref(p.payer_reference)) < 6 then return false; end if;
  select * into r from payment_receipts
  where channel = p.channel and ref_norm = public._norm_ref(p.payer_reference) and amount = p.amount and payment_id is null for update;
  if not found then return false; end if;
  -- Already used for another order (e.g. typed with different dashes): leave it for a person
  if exists (select 1 from payments x where x.id <> p.id and x.channel = p.channel and x.status in ('paid', 'refund_pending', 'refunded')
             and public._norm_ref(x.payer_reference) = r.ref_norm) then return false; end if;
  begin
    perform public._confirm_payment(p.id, null, null);
  exception when others then
    return false;   -- e.g. the order was cancelled meanwhile: stays in the "To verify" list
  end;
  insert into audit_logs (action, entity, entity_id, details)
  values ('payment.auto_verify', 'payment', p.id::text, jsonb_build_object('order_id', p.order_id, 'amount', p.amount, 'receipt_id', r.id));
  return true;
end $$;

create or replace function public.submit_bank_transfer(p_order uuid, p_payer_name text, p_payer_reference text, p_proof_path text, p_channel text default 'bank') returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_active(); o orders; pay uuid; ch jsonb;
begin
  if p_channel not in ('bank', 'jazzcash', 'easypaisa', 'raast') then raise exception 'Choose a Pakistani payment method'; end if;
  select value -> p_channel into ch from platform_settings where key = 'payment_channels';
  if p_channel <> 'bank' and coalesce((ch ->> 'enabled')::boolean, false) is not true then
    raise exception '% is not available right now — choose another method', initcap(p_channel);
  end if;

  select * into o from orders where id = p_order for update;
  if not found or o.client_id <> uid then raise exception 'Order not found'; end if;
  if o.currency <> 'PKR' then raise exception 'Only PKR payments are accepted'; end if;
  if o.status <> 'pending_payment' or o.payment_status not in ('unpaid', 'rejected') then raise exception 'Payment already submitted for this order'; end if;
  if char_length(coalesce(p_payer_reference, '')) < 4 then raise exception 'Enter the transaction ID (TID) from your receipt'; end if;
  if p_proof_path is null or split_part(p_proof_path, '/', 1) <> p_order::text or split_part(p_proof_path, '/', 2) <> uid::text then
    raise exception 'Upload a screenshot of the payment receipt';
  end if;

  perform public._trust(true);
  insert into payments (order_id, client_id, amount, currency, method, channel, status, payer_name, payer_reference, proof_path)
  values (o.id, uid, o.total_amount, 'PKR', 'bank_transfer', p_channel, 'awaiting_verification', p_payer_name, trim(p_payer_reference), p_proof_path)
  returning id into pay;
  update orders set payment_status = 'awaiting_verification' where id = o.id;
  perform public._order_event(o.id, uid, initcap(p_channel) || ' payment submitted — awaiting verification', o.status, o.status, p_payer_reference);
  if public._match_payment(pay) then
    perform public._notify_admins('payment_review', 'Payment verified automatically',
      o.order_number || ' · PKR ' || o.total_amount || ' via ' || initcap(p_channel), '/admin/orders/' || o.id);
  else
    perform public._notify_admins('payment_review', 'Payment awaiting verification',
      o.order_number || ' · PKR ' || o.total_amount || ' via ' || initcap(p_channel), '/admin/payments');
  end if;
  perform public._trust(false);
  return pay;
exception when unique_violation then
  raise exception 'This transaction ID was already submitted';
end $$;

-- p_rows: [{"reference": "TID", "amount": 1500}, …] copied from the statement
create or replace function public.admin_add_receipts(p_channel text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_admin(); r record; pid uuid; added int := 0; total int := 0; matched int := 0; n int;
begin
  if p_channel not in ('bank', 'jazzcash', 'easypaisa', 'raast') then raise exception 'Choose a payment method'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) not between 1 and 500 then raise exception 'Add between 1 and 500 receipts at a time'; end if;
  for r in select trim(e ->> 'reference') reference, (e ->> 'amount')::numeric amount from jsonb_array_elements(p_rows) e loop
    total := total + 1;
    if char_length(public._norm_ref(r.reference)) < 6 then raise exception 'Transaction ID “%” is too short', r.reference; end if;
    if r.amount is null or r.amount <= 0 then raise exception 'Enter the amount for %', r.reference; end if;
    insert into payment_receipts (channel, reference, amount, added_by) values (p_channel, r.reference, r.amount, uid) on conflict (channel, ref_norm) do nothing;
    get diagnostics n = row_count; added := added + n;
  end loop;
  perform public._audit('receipts.add', 'payment', null, jsonb_build_object('channel', p_channel, 'added', added));
  for pid in select id from payments where status = 'awaiting_verification' and method = 'bank_transfer' and channel = p_channel order by created_at loop
    if public._match_payment(pid) then matched := matched + 1; end if;
  end loop;
  return jsonb_build_object('added', added, 'duplicates', total - added, 'matched', matched);
end $$;

create or replace function public.admin_delete_receipt(p_receipt uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r payment_receipts;
begin
  perform public._require_admin();
  delete from payment_receipts where id = p_receipt and payment_id is null returning * into r;
  if r.id is null then raise exception 'This receipt is already used for an order'; end if;
  perform public._audit('receipts.delete', 'payment', null, jsonb_build_object('channel', r.channel, 'reference', r.reference, 'amount', r.amount));
end $$;

-- Client paid directly (WhatsApp, branch, cash deposit): the admin records it against the order
create or replace function public.admin_record_payment(p_order_number text, p_channel text, p_reference text, p_payer_name text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := public._require_admin(); o orders; pay uuid;
begin
  if p_channel not in ('bank', 'jazzcash', 'easypaisa', 'raast') then raise exception 'Choose a payment method'; end if;
  if char_length(trim(coalesce(p_reference, ''))) < 4 then raise exception 'Enter the transaction ID from your statement'; end if;
  select * into o from orders where order_number = upper(trim(p_order_number)) for update;
  if not found then raise exception 'Order not found'; end if;
  if o.payment_status = 'awaiting_verification' then raise exception 'The client already submitted this payment — approve it under “To verify”'; end if;
  if o.status <> 'pending_payment' or o.payment_status not in ('unpaid', 'rejected') then raise exception 'This order is not waiting for a payment'; end if;
  if exists (select 1 from payments where channel = p_channel and status <> 'rejected' and public._norm_ref(payer_reference) = public._norm_ref(p_reference)) then
    raise exception 'This transaction ID is already used for another order';
  end if;
  insert into payments (order_id, client_id, amount, currency, method, channel, status, payer_name, payer_reference)
  values (o.id, o.client_id, o.total_amount, 'PKR', 'bank_transfer', p_channel, 'awaiting_verification', nullif(trim(p_payer_name), ''), trim(p_reference))
  returning id into pay;
  perform public._confirm_payment(pay, uid, null);
  perform public._audit('payment.record', 'payment', pay::text, jsonb_build_object('order_id', o.id, 'amount', o.total_amount, 'reference', p_reference));
  return o.id;
exception when unique_violation then
  raise exception 'This transaction ID is already used for another order';
end $$;

revoke execute on function public._match_payment(uuid), public._gig_passes_auto_checks(uuid),
  public.payments_use_receipt(), public.gigs_admin_audit() from public, anon, authenticated;
