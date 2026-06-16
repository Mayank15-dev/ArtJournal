# ArtJournal

Turn short morning pages and poetry into mood-driven typographic phone wallpapers.

- **Pages** → on-device heuristics (mood, punctuation, capitalization, vocabulary, sentence variety).
- **Poetry** → optional cloud SMILE analysis (Structure, Meaning, Imagery, Language, Effect) via Claude.
- **Wallpaper** → rendered client-side from the analysis, exported to Photos / shared.

## Monorepo layout (Turborepo + pnpm)

```
apps/
  mobile      Expo (React Native) app — iOS + Android. Expo Router, Clerk, TanStack Query.
  api-web     Next.js (App Router) on Vercel — API + future web client.
packages/
  shared      Framework-free core reused by both: types, Drizzle schema,
              on-device analysis, SMILE schema, wallpaper token mapper.
```

The web door stays open: all business logic lives in `packages/shared`; a future
`apps/web` reuses the same Clerk auth, the same `/api/*`, and the same logic.

## Stack

- **Mobile**: Expo SDK 53, React 19, Expo Router, `@clerk/clerk-expo`, TanStack Query, Skia (wallpaper, Phase 4).
- **Backend**: Next.js 15 route handlers on Vercel, Neon Postgres + Drizzle ORM, Clerk, Vercel Blob.
- **Analysis**: on-device TS heuristics (always) + Claude via Vercel AI Gateway (opt-in, structured output).

## Develop

```bash
pnpm install
pnpm dev          # turbo: runs api-web (:3000) + expo together
pnpm typecheck    # all workspaces
pnpm test         # shared analysis + token tests (vitest)
```

Per app:

```bash
pnpm --filter @artjournal/mobile dev    # expo start
pnpm --filter @artjournal/api-web dev   # next dev
```

Copy `.env.example` → `.env` in each app (`apps/mobile`, `apps/api-web`) and fill in
Clerk, Neon, AI Gateway, Blob, and the entry-encryption key.

## Notes / gotchas

- **Single React version**: mobile + web share one hoisted `node_modules`, so React is
  pinned to 19.0.0 and `@types/react` to one version via root `pnpm.overrides`.
- **Clerk native peers**: `@clerk/clerk-expo` lazily `import()`s `expo-apple-authentication`
  (and `expo-web-browser` for OAuth). They must be installed or the production Metro
  export serializer fails with `Chunk containing module not found`. Both are installed.
- **Security**: entry bodies are encrypted at rest; all DB access goes through the
  user-scoped data layer in `apps/api-web/src/lib/data.ts` (never `db` directly).
