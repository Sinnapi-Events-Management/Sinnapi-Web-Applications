# supabase/tests

Plain SQL assertion scripts. Each file raises on the first thing that is not true and
prints nothing otherwise, so a run either ends in `ALL ASSERTIONS PASSED` or stops on the
line that failed.

There is no test toolchain in this repo and these do not add one. They are run with `psql`
against a throwaway Postgres that has the whole migration chain applied — which is also the
only way to verify a migration here, because `supabase start` cannot apply the chain from
scratch (`20260618000013_storage.sql` inserts into `storage.buckets`, and the storage
container creates that schema _after_ the CLI runs migrations).

## Why SQL and not a TypeScript harness

The bugs these catch are plpgsql bugs, and plpgsql bodies are **not resolved at CREATE
time**. A migration that applies perfectly cleanly can still contain a wrong `drop function`
signature, a `RETURNS TABLE` output name shadowing a table column, or a body referring to a
column that does not exist. The only thing that surfaces any of it is calling the function.
So the tests call the functions.

## Running them

```sh
# 1. a raw Postgres with the Supabase schemas, roles and auth.uid() already in it
docker run -d --name sinnapi-test -e POSTGRES_PASSWORD=postgres -p 55432:5432 \
  public.ecr.aws/supabase/postgres:17.6.1.166

# 2. shim what the storage/auth runtime containers would otherwise create
docker exec -i sinnapi-test psql -U supabase_admin -d postgres <<'SQL'
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key, name text, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[],
  created_at timestamptz default now(), updated_at timestamptz default now(),
  owner uuid, avif_autodetection boolean default false);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
  name text, owner uuid, metadata jsonb,
  created_at timestamptz default now(), updated_at timestamptz default now(),
  last_accessed_at timestamptz default now(), path_tokens text[], version text);
alter table auth.users add column if not exists email_confirmed_at timestamptz;
-- 20261023000001 calls storage.filename(), which the storage service normally provides
create or replace function storage.filename(name text) returns text language sql immutable as
  $$ select (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)] $$;
SQL

# 3. apply every migration in order, stopping on the first error
for f in supabase/migrations/*.sql; do
  docker exec -i sinnapi-test psql -v ON_ERROR_STOP=1 -q -U supabase_admin -d postgres < "$f" \
    || { echo "FAILED: $f"; break; }
done

# 4. run a test
docker exec -i sinnapi-test psql -v ON_ERROR_STOP=1 -U supabase_admin \
  -d postgres < supabase/tests/0904_payment_attribution.test.sql
```

Connect as **`supabase_admin`**, not `postgres` — `postgres` lacks rights on the `storage`
schema. Note that `supabase_admin` is a superuser and therefore bypasses RLS entirely, so a
test run as it proves nothing about policies; impersonate with
`set local request.jwt.claim.sub = '<uuid>'` (which is what `auth.uid()` reads) and
`set local role authenticated` when the policy is the thing under test.

### Known pre-existing blocker

`20260815000003_messaging_unread_and_notify.sql` fails with `cannot change return type of
existing function` on `mark_conversation_read(uuid)` — it needs a `drop function` before its
`create or replace`. Unrelated to anything these tests cover; work around it during a run with

```sh
docker exec -i sinnapi-test psql -U supabase_admin -d postgres \
  -c 'drop function if exists public.mark_conversation_read(uuid);'
```

immediately before applying that file.

## Files

| File                                | Proves                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0904_payment_attribution.test.sql` | An IPN-driven payment transition lands as `actor_kind = 'psp_webhook'`, not `'system'`; a client checkout lands as `'user'`; the reconciliation sweep is distinguishable from both; and a signed-in caller cannot forge any of it.                                                                                                                                                                                                                                                 |
| `0904_payment_trace.test.sql`       | One correlation id returns the complete life of a transaction, in order, across all seven tables.                                                                                                                                                                                                                                                                                                                                                                                  |
| `1105_financial_documents.test.sql` | Vendor invoices and receipts: the totals formula (UGX and USD rounding, tax both ways), the issued-document lock, partial payments and voids, double-submit safety, cross-vendor and client isolation under RLS, booking invoices following their escrow, random numbers, and the email cap.                                                                                                                                                                                       |
| `1210_posts.test.sql`               | Posts phase 1: clean posts publish and contact details/links/scam phrases/new accounts/video are held (prices are not mistaken for phones), likes/comments/reposts counters, one-level replies, follows (business and person separate) and the Following tab, blocks both ways, posting restrictions and daily limits, media ownership/size/length checked against the stored object, the edit window and re-check, suspended vendors going quiet, RLS reads and no direct writes. |
| `1210_posts_moderation.test.sql`    | Posts phase 2: own posts cannot be reported, one report per person, moderators alerted at the first report, still visible at 4 and hidden at 5 with a second alert, the review queue and its permission gate, re-publish resets the count and blocks repeat reporters, removal needs a reason the author sees, every decision audited, comment reports, posting restrictions need `posts.restrict` and replace one another, and new scam phrases take effect without a deploy.     |
| `1210_posts_notifications.test.sql` | Posts phase 7: likes, reposts, follows and comments group into one unread row (the same person counts once, a read row starts a new one), business news goes to the owner in the vendor portal, replies reach the parent's author, held/approved/removed notices reach the author with the reason, Sinnapi posts and blocked pairs stay silent, no email ever, and with WhatsApp switched on a comment burst sends exactly one message.                                            |
| `1210_posts_hardening.test.sql`     | Posts phase 8 (security review): media on a live post cannot be deleted or swapped by its owner, sizes come from storage metadata only, alt text is content-checked, moderation columns are closed to direct reads, the two-account block check is internal, reports from new accounts alert admins but never hide, suspended accounts cannot like/follow/report, and blocks cover who someone follows.                                                                            |
