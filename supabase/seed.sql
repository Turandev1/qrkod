-- LOCAL DEVELOPMENT ONLY. Loaded by `pnpm db:reset`; never run against production.
-- Every account below has the password: qrservis-local-123
--
--   superadmin@example.test   super_admin
--   admin@example.test        admin
--   dispatcher@example.test   dispatcher
--   +994500000001             technician 1
--   +994500000002             technician 2
--   inactive@example.test     dispatcher, deactivated

-- Auth users. GoTrue cannot read NULL in the token columns, hence the empty strings.
with account (id, email) as (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'superadmin@example.test'),
  ('a0000000-0000-4000-8000-000000000002', 'admin@example.test'),
  ('a0000000-0000-4000-8000-000000000003', 'dispatcher@example.test'),
  ('a0000000-0000-4000-8000-000000000004', '994500000001@phone.qrservis.local'),
  ('a0000000-0000-4000-8000-000000000005', '994500000002@phone.qrservis.local'),
  ('a0000000-0000-4000-8000-000000000006', 'inactive@example.test')
), new_user as (
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new,
    email_change_token_current, phone_change, phone_change_token, reauthentication_token
  )
  select
    '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', email,
    extensions.crypt('qrservis-local-123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', '', '', '', '', ''
  from account
  returning id, email
)
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select
  id::text, id,
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true, 'phone_verified', false),
  'email', now(), now()
from new_user;

insert into public.profiles (id, full_name, phone, role_id, is_active)
select v.id::uuid, v.full_name, v.phone, r.id, v.is_active
from (values
  ('a0000000-0000-4000-8000-000000000001', 'Super Admin', null, 'super_admin', true),
  ('a0000000-0000-4000-8000-000000000002', 'Aynur Admin', null, 'admin', true),
  ('a0000000-0000-4000-8000-000000000003', 'Dilarə Dispetçer', null, 'dispatcher', true),
  ('a0000000-0000-4000-8000-000000000004', 'Tural Texnik', '+994500000001', 'technician', true),
  ('a0000000-0000-4000-8000-000000000005', 'Rəşad Texnik', '+994500000002', 'technician', true),
  ('a0000000-0000-4000-8000-000000000006', 'Deaktiv Dispetçer', null, 'dispatcher', false)
) as v (id, full_name, phone, role_key, is_active)
join public.roles r on r.key = v.role_key;

insert into public.customers (id, name, address, phone, lat, lng) values
  ('c0000000-0000-4000-8000-000000000001', 'Nərimanov Market', 'Bakı, Təbriz küç. 15', '+994125550001', 40.4093, 49.8671),
  ('c0000000-0000-4000-8000-000000000002', 'Yasamal Mini Market', 'Bakı, Şərifzadə küç. 42', '+994125550002', 40.3890, 49.8090),
  ('c0000000-0000-4000-8000-000000000003', 'Sumqayıt Ərzaq', 'Sumqayıt, Sülh küç. 7', '+994185550003', null, null);

-- code (AZ-000001 ... AZ-000005) and qr_token come from the column defaults.
insert into public.equipment (id, model, serial_number, customer_id, owner_company_id)
select v.id::uuid, v.model, v.serial_number, v.customer_id::uuid, o.id
from (values
  (1, 'e0000000-0000-4000-8000-000000000001', 'Frigorex FV 400', 'FX-1001', 'c0000000-0000-4000-8000-000000000001'),
  (2, 'e0000000-0000-4000-8000-000000000002', 'Frigorex FV 650', 'FX-1002', 'c0000000-0000-4000-8000-000000000001'),
  (3, 'e0000000-0000-4000-8000-000000000003', 'Ugur USS 374', 'UG-2001', 'c0000000-0000-4000-8000-000000000002'),
  (4, 'e0000000-0000-4000-8000-000000000004', 'Ugur USS 440', 'UG-2002', 'c0000000-0000-4000-8000-000000000002'),
  (5, 'e0000000-0000-4000-8000-000000000005', 'Klimasan D 372', 'KL-3001', 'c0000000-0000-4000-8000-000000000003')
) as v (position, id, model, serial_number, customer_id)
cross join public.owner_companies o
order by v.position;

-- Oldest first, so ticket numbers follow time (1001 ... 1007).
--   id ..01 closed (tech 2), ..02 cancelled, ..03 closed (tech 1), ..04 in_repair (tech 2),
--   ..05 assigned (tech 1), ..06 accepted (unassigned), ..07 new (unassigned)
insert into public.tickets (
  id, equipment_id, customer_id, fault_type, description, contact_phone, status,
  technician_id, work_done, created_at, accepted_at, assigned_at, completed_at,
  closed_at, cancelled_at, updated_at
) values
  ('b0000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000001', 'not_cooling', 'Soyuducu isti qalır', '+994501110001', 'closed',
   'a0000000-0000-4000-8000-000000000005', 'Freon dolduruldu',
   now() - interval '10 days', now() - interval '10 days' + interval '15 minutes',
   now() - interval '10 days' + interval '30 minutes', now() - interval '10 days' + interval '4 hours',
   now() - interval '10 days' + interval '5 hours', null, now() - interval '10 days' + interval '5 hours'),
  ('b0000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000001', 'other', null, '+994501110001', 'cancelled',
   null, null,
   now() - interval '7 days', null, null, null,
   null, now() - interval '7 days' + interval '20 minutes', now() - interval '7 days' + interval '20 minutes'),
  ('b0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000005',
   'c0000000-0000-4000-8000-000000000003', 'door', 'Qapı tam bağlanmır', '+994501110003', 'closed',
   'a0000000-0000-4000-8000-000000000004', 'Qapı rezini dəyişdirildi',
   now() - interval '5 days', now() - interval '5 days' + interval '10 minutes',
   now() - interval '5 days' + interval '25 minutes', now() - interval '5 days' + interval '1 day',
   now() - interval '5 days' + interval '26 hours', null, now() - interval '5 days' + interval '26 hours'),
  ('b0000000-0000-4000-8000-000000000004', 'e0000000-0000-4000-8000-000000000003',
   'c0000000-0000-4000-8000-000000000002', 'compressor', 'Kompressor işə düşmür', '+994501110002', 'in_repair',
   'a0000000-0000-4000-8000-000000000005', null,
   now() - interval '1 day', now() - interval '23 hours', now() - interval '22 hours', null,
   null, null, now() - interval '2 hours'),
  ('b0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000002',
   'c0000000-0000-4000-8000-000000000001', 'leaking', 'Altından su axır', '+994501110001', 'assigned',
   'a0000000-0000-4000-8000-000000000004', null,
   now() - interval '5 hours', now() - interval '4 hours', now() - interval '3 hours', null,
   null, null, now() - interval '3 hours'),
  ('b0000000-0000-4000-8000-000000000006', 'e0000000-0000-4000-8000-000000000004',
   'c0000000-0000-4000-8000-000000000002', 'lighting', 'İşıq yanmır', '+994501110002', 'accepted',
   null, null,
   now() - interval '2 hours', now() - interval '1 hour', null, null,
   null, null, now() - interval '1 hour'),
  ('b0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000001', 'not_cooling', 'Yenə soyutmur', '+994501110001', 'new',
   null, null,
   now() - interval '20 minutes', null, null, null,
   null, null, now() - interval '20 minutes');

-- History derived from the ticket timestamps. Actor is null for the public request.
insert into public.ticket_events (ticket_id, event, old_status, new_status, actor_id, note, created_at)
select t.id, e.event, e.old_status::public.ticket_status, e.new_status::public.ticket_status,
  e.actor_id, e.note, e.at
from public.tickets t
cross join lateral (
  select 'a0000000-0000-4000-8000-000000000003'::uuid as dispatcher
) d
cross join lateral (values
  ('ticket.created', null, 'new', null::uuid, null::text, t.created_at),
  ('ticket.status_changed', 'new', 'accepted', d.dispatcher, null, t.accepted_at),
  ('ticket.assigned', 'accepted', 'assigned', d.dispatcher, null, t.assigned_at),
  ('ticket.status_changed', 'assigned', 'on_the_way', t.technician_id, null,
    case when t.status in ('in_repair', 'closed') then t.assigned_at + interval '20 minutes' end),
  ('ticket.status_changed', 'on_the_way', 'in_repair', t.technician_id, null,
    case when t.status in ('in_repair', 'closed') then t.assigned_at + interval '50 minutes' end),
  ('ticket.status_changed', 'in_repair', 'awaiting_confirmation', t.technician_id, null, t.completed_at),
  ('ticket.closed', 'awaiting_confirmation', 'closed', d.dispatcher, null, t.closed_at),
  ('ticket.status_changed', 'new', 'cancelled', d.dispatcher, 'Təkrar müraciət', t.cancelled_at)
) as e (event, old_status, new_status, actor_id, note, at)
where e.at is not null;

-- Database rows only: there are no files behind these paths yet.
insert into public.attachments (ticket_id, path, kind) values
  ('b0000000-0000-4000-8000-000000000005', 'tickets/b0000000-0000-4000-8000-000000000005/photo-1.jpg', 'photo'),
  ('b0000000-0000-4000-8000-000000000004', 'tickets/b0000000-0000-4000-8000-000000000004/video-1.mp4', 'video');

insert into public.outbox (event, channel, payload)
select 'ticket.created', 'telegram', jsonb_build_object('ticket_id', id, 'number', number)
from public.tickets
where id = 'b0000000-0000-4000-8000-000000000007';
