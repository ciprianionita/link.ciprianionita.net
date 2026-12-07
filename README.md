# link.ciprianionita.net

Personal URL shortener built with **Next.js 16 (App Router)**, hosted on **Vercel**, storing links in **Upstash Redis**.

- `https://link.ciprianionita.net/{slug}` → 307 redirect to the target URL
- `/admin` — GitHub-authenticated dashboard (Auth.js v5) to create, edit and delete links and view click stats

> Work in progress.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Upstash Redis · Auth.js v5 · Zod · Vitest

## Local development

```bash
npm install
cp .env.example .env.local   # or: vercel env pull .env.local
npm run dev
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
