-- The OWNER account (full control) is tied to one email address.
-- Migration 20261224000007 already set it. You only need to:
--   1. Keep Authentication → Email → "Confirm email" ON (important — see README §4.6).
--   2. Register on the website with the owner email and verify it.
--      The account becomes the owner/admin by itself.
--
-- To use a different owner email, run this here in the SQL Editor (never possible from the website):
--   select public.set_owner_email('new-owner@example.com');
-- The previous owner stays a normal admin; the new owner can remove them in Admin → Users.
--
-- Staff admins: the owner promotes them in Admin → Users.

select p.full_name, p.role, u.email, u.email_confirmed_at is not null as email_verified, lower(u.email) = lower(o.email) as is_owner
from public.profiles p join auth.users u on u.id = p.id cross join public.platform_owner o
where p.role = 'admin' or lower(u.email) = lower(o.email);
