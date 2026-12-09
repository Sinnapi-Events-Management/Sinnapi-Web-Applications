-- =====================================================================
-- contact_enquiries
--
-- The public website's contact form (sinnapi.com/contact). Until now its
-- submit was a 900ms timer that sent nothing, so every lead was dropped.
--
-- Written ONLY by the `contact-enquiry` Edge Function (service role), after
-- it has redeemed a Turnstile token and validated the fields. The function
-- then emails the team inbox (SUPPORT_MESSAGES_INBOX, Reply-To = visitor) and
-- sends the visitor a receipt. The row exists so that:
--   * a lead survives an email outage (email_sent stays false — findable);
--   * the function can rate-limit by address (see ix_contact_enquiries_email).
--
-- No RLS policies on purpose: anon/authenticated can neither read nor write.
-- Staff read it through the service role / SQL until an admin screen exists.
-- =====================================================================

create table if not exists public.contact_enquiries (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 120),
  email         text not null check (char_length(email) between 3 and 254),
  phone         text check (phone is null or char_length(phone) <= 32),
  inquiry_type  text not null check (char_length(inquiry_type) <= 60),
  message       text not null check (char_length(message) between 10 and 5000),
  source_page   text check (source_page is null or char_length(source_page) <= 300),
  user_agent    text check (user_agent is null or char_length(user_agent) <= 400),
  email_sent    boolean not null default false,
  created_at    timestamptz not null default now()
);

comment on table public.contact_enquiries is
  'Public website contact-form leads. Written only by the contact-enquiry Edge Function (service role). See migration 20261202000002.';

create index if not exists ix_contact_enquiries_email
  on public.contact_enquiries (lower(email), created_at desc);

create index if not exists ix_contact_enquiries_created
  on public.contact_enquiries (created_at desc);

alter table public.contact_enquiries enable row level security;

revoke all on table public.contact_enquiries from public, anon, authenticated;
grant select, insert, update on table public.contact_enquiries to service_role;
