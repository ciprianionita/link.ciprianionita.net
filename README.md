# link.ciprianionita.net

A small, fast personal URL shortener with a private click-stats dashboard — Next.js 16 on Vercel, Upstash Redis for storage. **Live: <https://link.ciprianionita.net>**

## Features

- `https://link.ciprianionita.net/{slug}` → **307** redirect to the target, served from a Route Handler in `fra1`.
- Custom slugs or auto-generated 6-character slugs (readable alphabet, no `0/o/1/l`).
- Click statistics per link — total, last 30 days, top countries, top referrers — recorded **after** the response is sent.
- Link previews and crawlers (Slackbot, WhatsApp, Telegram, …) are redirected but not counted.
- Private `/admin` dashboard: create, edit and delete links, copy short URLs, view stats. Single admin, signed in with GitHub.
- `/` redirects to a configurable `FALLBACK_URL`; `robots.txt` disallows everything.

The admin UI strings and validation messages are in Romanian (it is a personal tool); code, comments and docs are in English.

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 16.5 (App Router, `cacheComponents`), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| Storage | Upstash Redis via `@upstash/redis` (Vercel Marketplace) |
| Auth | Auth.js v5 (`next-auth@beta`), GitHub OAuth, JWT sessions |
| Validation / IDs | zod 4, nanoid |
| Tests | Vitest 5 with an in-memory Redis test double |
| Hosting | Vercel (functions in `fra1`), DNS on Cloudflare |

## Architecture

```mermaid
flowchart LR
  V[Visitor] -->|GET /slug| RH["Route handler<br/>app/[slug]/route.ts<br/>(Vercel fra1)"]
  RH -->|HGET link:slug| R[(Upstash Redis)]
  RH -->|307 + no-store| V
  RH -. "after()" .-> S["recordClickFromHeaders<br/>(skips bots)"]
  S -->|INCR / HINCRBY| R

  A[Admin] --> P["proxy.ts<br/>optimistic /admin guard"]
  P --> G["requireAdmin()"]
  G --> SA["Server Components +<br/>Server Actions"]
  SA --> R
```

- **`app/[slug]/route.ts`** validates the slug (invalid/reserved slugs → 404 without touching Redis), looks the target up, and returns a 307 with `Cache-Control: private, no-store`. The click is recorded in `after()`, so the visitor never waits for the stats writes.
- **`app/route.ts`** redirects `/` to `FALLBACK_URL`; it calls `connection()` so the env var is read per request, not frozen at build time.
- **`proxy.ts`** is an optimistic guard for `/admin/*`: no valid admin session → redirect to `/login`.
- **`lib/auth-guard.ts`** — `requireAdmin()` is called at the top of every admin page and every Server Action, because the proxy does not protect Server Actions invoked directly.
- **`app/admin/*`** — Server Components for the list and per-link stats; Server Actions with `useActionState` for create/update/delete, followed by `revalidatePath`.
- **`lib/*`** — all domain logic (`links`, `stats`, `redirect`, `slug`, `url`, `admin-ops`, `auth-allow`) is pure TypeScript that depends only on a narrow `RedisClient` interface (`lib/redis.ts`), which is what makes it testable.

### Redis data model

| Key | Type | Contents |
|---|---|---|
| `link:{slug}` | hash | `url`, `createdAt`, `updatedAt` (ISO strings). Created atomically: `HSETNX url` claims the slug, then the other fields are set |
| `links` | sorted set | member = slug, score = creation time (ms); powers the newest-first list |
| `clicks:{slug}` | string (counter) | total clicks, `INCR` |
| `stats:{slug}:day` | hash | `YYYY-MM-DD` (UTC) → count |
| `stats:{slug}:country` | hash | ISO country code from `x-vercel-ip-country` (`XX` if unknown) → count |
| `stats:{slug}:ref` | hash | referrer hostname (`direct` if none or same-site) → count |

Deleting a link removes the `link:`, `clicks:` and all three `stats:` keys plus its entry in `links`.

## Security notes

- **Single admin.** Only the GitHub login in `ADMIN_GITHUB_LOGIN` can sign in (case-insensitive exact match, checked in the Auth.js `signIn` callback). A missing or empty env var denies everyone.
- **Defense in depth.** Three layers: the `signIn` callback, the proxy guard on `/admin/*`, and `requireAdmin()` in every admin page and Server Action. The proxy is deliberately treated as an optimization, not the security boundary.
- **http/https-only targets.** `validateTargetUrl` parses with `URL`, rejects any other scheme (`javascript:`, `data:`, `file:` …), requires a dotted hostname, and caps length at 2048. Scheme-less input gets `https://`.
- **Self-loop prevention.** A target whose hostname is the short domain itself is rejected, so a link can't redirect back into the shortener.
- **Reserved slugs.** `admin`, `api`, `login`, `_next`, `favicon.ico`, `robots.txt`, `sitemap.xml` can't be claimed, and slugs must match `^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$`.
- **307, not 308.** A 308 is permanent and browsers cache it indefinitely, which would make editing or deleting a link ineffective for anyone who already followed it (and would also hide later clicks from the stats). 307 plus `private, no-store` keeps every hit going through the server.

## Testing

Domain logic lives in pure modules under `lib/` and talks to Redis through a small `RedisClient` interface. Tests use `tests/helpers/fake-redis.ts`, an in-memory implementation of exactly those commands, so they run in ~150 ms with no network and no credentials. They cover slug and URL validation, link create/list/update/delete (including slug collisions), redirect resolution and bot filtering, stats aggregation, admin form operations and the admin allow-check.

An actual `npm test` run: **7 test files, 71 tests, all passing.** The route handlers, proxy and Server Actions are thin wrappers around these functions and are not unit-tested directly.

## Local development

```bash
git clone https://github.com/ciprianionita/link.ciprianionita.net.git
cd link.ciprianionita.net
npm install
cp .env.example .env.local     # then fill it in (see below)
npm run dev                    # http://localhost:3000
```

Environment variables (see `.env.example`):

| Variable | Purpose |
|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis, as injected by the Vercel integration. `UPSTASH_REDIS_REST_URL` / `_TOKEN` also work and take precedence |
| `AUTH_SECRET` | Auth.js secret (`npx auth secret`) |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app credentials |
| `ADMIN_GITHUB_LOGIN` | The only GitHub login allowed into `/admin` |
| `NEXT_PUBLIC_SHORT_DOMAIN` | Short domain (self-loop check, referrer classification) |
| `FALLBACK_URL` | Target for `/` |

If the project is linked to Vercel, `vercel env pull .env.local` fetches the Redis variables (and the rest) for you.

**GitHub OAuth app for localhost:** GitHub → Settings → Developer settings → OAuth Apps → New. Homepage URL `http://localhost:3000`, authorization callback URL `http://localhost:3000/api/auth/callback/github`. Put the client ID/secret in `.env.local` and set `ADMIN_GITHUB_LOGIN` to your own login. Use a separate OAuth app for production.

## Deployment

1. Import the repo in Vercel; pushes to `main` deploy automatically. `vercel.json` pins functions to `fra1`.
2. Add the **Upstash Redis** integration from the Vercel Marketplace; it provisions the database and injects `KV_REST_API_*` into the project.
3. Set `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_LOGIN`, `NEXT_PUBLIC_SHORT_DOMAIN`, `FALLBACK_URL` in the Vercel project, with a production GitHub OAuth app whose callback is `https://<short-domain>/api/auth/callback/github`.
4. Add the domain in Vercel, then in Cloudflare create `CNAME link → cname.vercel-dns.com` with the proxy **off (DNS only)**, so Vercel terminates TLS.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build (set `AUTH_TRUST_HOST=true` locally) |
| `npm test` | Run the Vitest suite once |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

## What I learned

Coming from classic WordPress development, these Next.js 16 specifics were the ones that actually mattered here:

- **`proxy.ts` replaces `middleware.ts`.** Same idea (a matcher-scoped function in front of routes), new name and file. I use it only as an optimistic redirect for `/admin/*`; since it doesn't cover Server Actions called directly, authorization is re-checked in `requireAdmin()` everywhere.
- **`cacheComponents` makes dynamic data explicit.** With it enabled, anything that depends on the request or the clock must be opted in: `app/route.ts` and `app/admin/[slug]/page.tsx` call `connection()` so env vars and the current date aren't frozen at build time, and pages that read the session sit inside `<Suspense>` boundaries so the static shell can still render.
- **`after()` for work that shouldn't block the response.** The redirect returns immediately and click counters are written afterwards. The request headers are captured first, since the request is gone by the time the callback runs.
- **Generated typing helpers.** `RouteContext<"/[slug]">` is a global type generated from the file tree at build/dev time, so `ctx.params` is typed (and async) without hand-written interfaces. Page props get the same treatment.
- **Keep framework code thin.** Putting the logic behind a tiny `RedisClient` interface made nearly everything testable without mocking Next.js or Redis.
