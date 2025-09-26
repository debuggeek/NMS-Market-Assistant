# Repository Guidelines

## Project Structure & Module Organization

Frontend features live in `src/client` with UI primitives in `src/components`,
hooks in `src/hooks`, and Zustand stores under `src/store`. The Express API sits
in `src/server` (routes, services, repositories, and Drizzle database helpers in
`db/`). Shared contracts and utilities live in `src/shared`, `src/types`, and
`src/utils`. Feature screens reside in `src/pages`, while `main.tsx` bootstraps
the app. Tests mirror these layers inside
`tests/{unit|integration|e2e|accessibility|performance}` with fixtures in
`tests/fixtures`. Build artifacts land in `dist/` and SQLite assets ship from
`data/`.

## Build, Test, and Development Commands

- `npm run full-stack:dev` launches Vite and the API together for realistic
  local flows.
- `npm run dev` or `npm run server:dev` start the client or server
  independently; use `npm run preview` or `npm run server:start` to verify
  production builds.
- `npm run build` and `npm run server:build` create deployable bundles; run them
  before packaging or releasing.
- `npm run db:migrate`, `npm run db:seed`, and `npm run db:reset` keep the
  Drizzle schema and fixtures aligned.

## Coding Style & Naming Conventions

We code in TypeScript with React 18 functions and Tailwind utilities. Keep
two-space indentation, camelCase for variables and functions, PascalCase for
React components and exported types, and kebab-case for generic filenames.
Prefer composable hooks/selectors over prop drilling. Run `npm run lint`
(ESLint + testing-library rules) and `npm run format` (Prettier) before commits;
lint-staged rechecks staged files.

## Testing Guidelines

Vitest powers all suites. Place focused specs in `tests/unit`, cross-module
flows in `tests/integration`, and user journeys in `tests/e2e` (Playwright
harness). Accessibility and performance checks live in their respective folders
and execute via `npm run test:ci`. Use `npm test` for quick feedback and
`npm run test:coverage` to guard regressions. Name files `<feature>.test.ts` and
import shared setup from `tests/setup.ts`.

## Commit & Pull Request Guidelines

Commits follow the existing imperative, Title Case style (e.g.,
`Fix SystemsTable React errors`). Keep messages scoped to one change and stay
under ~70 characters. Pull requests must summarize behavior changes, list the
verification commands you ran, and link issues or tasks. Include screenshots for
visible UI shifts and call out migrations or new environment variables
explicitly.

## Security & Configuration Tips

Copy secrets from `.env.example` and keep real credentials out of git. Rate
limiting, Helmet, and other hardening live in `src/server/middleware`; document
any adjustments. When altering Drizzle migrations, verify forward and backward
compatibility and explain the rollout plan in the PR.
