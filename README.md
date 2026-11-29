# Sinnapi — Monorepo

Event marketplace platform. Yarn workspaces + Turborepo.

## Apps

| App            | Package                  | Stack                  | Dev URL               |
| -------------- | ------------------------ | ---------------------- | --------------------- |
| Public website | `@sinnapi/web-public`    | Next.js (SSG/ISR, SEO) | http://localhost:3000 |
| Client portal  | `@sinnapi/client-portal` | Vite React SPA         | http://localhost:3001 |
| Vendor portal  | `@sinnapi/vendor-portal` | Vite React SPA         | http://localhost:3002 |
| Admin portal   | `@sinnapi/admin-portal`  | Vite React SPA         | http://localhost:3003 |

Backend is Supabase (`supabase/` — migrations + edge functions).

## Quick start

```bash
nvm use            # Node 20 (see .nvmrc)
yarn install       # installs every workspace from the root
yarn setup:env     # creates apps/*/.env.local from each .env.example (fill in your Supabase keys)
yarn dev:all       # 🚀 runs ALL apps at once (Turborepo, prefixed output)
```

Open the four URLs above. Stop everything with `Ctrl+C or Control C on Mac`.

## Common commands (run from the repo root)

| Command                                        | What it does                                       |
| ---------------------------------------------- | -------------------------------------------------- |
| `yarn dev:all`                                 | Start **all** apps in parallel                     |
| `yarn dev:web`                                 | Public site only                                   |
| `yarn dev:client` / `dev:vendor` / `dev:admin` | A single portal                                    |
| `yarn dev:portals`                             | The three SPA portals (no public site)             |
| `yarn build`                                   | Build everything (cached by Turborepo)             |
| `yarn lint` / `yarn typecheck`                 | Lint / type-check every app (cached)               |
| `yarn clean`                                   | Remove build artifacts (`dist`, `.next`, `.turbo`) |
| `yarn clean:deps`                              | Remove all `node_modules`                          |

### Supabase helpers (require the Supabase CLI)

| Command                | What it does                             |
| ---------------------- | ---------------------------------------- |
| `yarn db:push`         | Apply migrations to the linked project   |
| `yarn db:reset`        | Reset the local DB and re-run migrations |
| `yarn functions:serve` | Serve edge functions locally             |

## How `dev:all` works

`turbo run dev` runs each workspace's `dev` script as a parallel, persistent task and
streams their logs with a per-app prefix. Ports are fixed (3000–3003) so there are no
collisions. Each app is still runnable on its own (`cd apps/<app> && yarn dev`).

## Notes

- Public site uses `NEXT_PUBLIC_*` env vars; the SPAs use `VITE_*` (see each app's `.env.example`).
- Point the public site's `NEXT_VENDORS_PORTAL_URL` at the client portal, and add each
  SPA's `/auth/callback` to Supabase Auth → URL Configuration.
- Shared code (theme, Supabase client, UI atoms) is currently duplicated per app and is
  the natural next step to extract into `packages/*` (already in the workspace globs).

"SQLSTATE[21S01]: Insert value list does not match column list: 1136 Column count doesn't match value count at row 1 INSERT INTO sales_agent_commision ( `agent_id`,`agent_name`,`contract_id`,`client_id`,`client_name`,`computer_number`,`principal_amount`,`commision_percentage`,`commision_amount`,`disbursement_date`,`disbursement_datestamp`, `time_inserted`, `inserted_by`, `time_last_modified`, `last_modified_by`, `is_deleted`, `guid` ) VALUES ( '0', 44, '14', 'MUSINGUZI SAMUEL RWANYAKIBUNGO', 'CH7991373525', 10700000, 10, 856000, '2026-07-14', 1783987200000, 1787045362, '1', 1787045362, '1', 0, '6a8425f233fb0-1351' )"
]
