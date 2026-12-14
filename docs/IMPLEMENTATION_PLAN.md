# Implementation plan

1. Establish the pnpm workspace, shared runtime contracts, native Expo launch screen, Hono health route, Prisma models and initial SQL migration. Check dependency resolution, schema, lint, types, tests and bundling.
2. Import validated records in batches, build catalogue queries, versioned endpoints, caching and rate limits.
3. Deliver native navigation, accessible catalogue screens, discovery and search.
4. Integrate the official player, SQLite library, offline cache and explainable local ranking.
5. Exercise failure paths, review security and costs, verify builds and document deployment.

Each phase ends with verification, a commit and explicit approval before the next phase.

## Phase 1 verification

Inspected the original archive and its licence. Implemented shared Zod contracts, a native service connection and retry screen, Worker liveness and structured errors, validated Neon bindings, all nine requested models and a baseline migration. The migration applied to disposable PGlite with pgvector, and a synthetic video matched a full-text query.

Local workerd returned HTTP 200 for /health. Wrangler packaged the Worker without deployment. Expo generated iOS and Android Hermes bundles. Native device execution and live Neon connectivity remain unverified.

Dependency audit after compatible patch updates reported 25 high and 9 moderate findings. Remaining advisories involve deepmerge-ts, decode-uri-component, image-size, minimatch, glob and tar. Review the SDK and CLI dependency chains before distribution. Cross-major transitive overrides need independent compatibility testing.

Phase 2 requires explicit approval.

Final gate: all three workspaces passed strict TypeScript checks, ESLint passed, all 11 Vitest tests passed, and Expo's native dependency check passed.
