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

Phase 1 approved. The Expo Go LAN connectivity correction was committed separately.

Final gate: all three workspaces passed strict TypeScript checks, ESLint passed, all 11 Vitest tests passed, and Expo's native dependency check passed.

## Phase 2 verification

Implemented the snapshot importer and all eleven catalogue endpoints. The Worker uses bounded, parameterised PostgreSQL queries, filter-scoped keyset pagination, request-scoped Neon clients, a Cloudflare rate limit and an edge cache for deterministic public reads. Recommendation feeds use the original score and require a positive recommender count. Related results preserve source graph weights.

All 37 tests passed with the official export enabled, including 6,454 videos, 39,834 mention pairs and 6,454 vectors imported into disposable PGlite with pgvector. The suite verified duplicate handling, rollback, replacement, repeated imports, full-text search, cache hits, rate limits, input failures, cursor ties and null publication dates. The full-export API check compared results with source scores, explanations and comment URLs. ESLint and strict TypeScript checks passed across the workspace.

Wrangler dry-run packaged the Worker and recognised the rate-limit binding. Local workerd returned 200 for health and 400 for invalid catalogue requests. Live Neon connectivity, production edge cache behaviour and deployed latency remain unverified. Mobile catalogue navigation awaits Phase 3 approval.

## Phase 3 verification

The mobile client uses shared response schemas, cancellable requests, bounded retries and cursor-based TanStack Query pages. Home provides virtualised recommendations, category filters and pull-to-refresh. Explore exposes collections, paged taxonomy and random discovery. Search supports debouncing, filters, sorting and eight device-local recent submitted terms. Video details display the source explanation, score, discussion links, original comments and related videos.

Phase 3 includes an external YouTube link. The Library tab exposes service status and reserves the library experience for Phase 4. Embedded playback, library persistence, personalised ranking and durable offline feeds await approval.

Verification covered the full publisher export integration suite, mobile transport tests and rendered screen states with mocked native primitives. An attached Android phone opened the Fieldnotes splash screen in Expo Go. The USB connection ended before the catalogue walkthrough could be verified. iOS verification was limited to bundle export.

Final gate: 44 tests passed (37 API and 7 mobile). Workspace lint, strict TypeScript checks, Expo dependency validation and both Android and iOS bundle exports passed.

## Phase 4 verification

Three milestones implemented local library and bounded catalogue caching, explainable on-device ranking, and the official embedded player. Expo SQLite stores saved and liked items, last-played history, preferred topics and theme. Home retains the original source score while ranking each candidate page locally. The WebView uses the installed application ID for the HTML base URL and iframe origin, and records confirmed play events.

The test suite covers independent library mutations, history ordering and clearing, offline rehydration, ranking signals and diversity, native player component lifecycle with a mocked WebView, error codes and referrer construction. The full-export backend integration remains part of the phase gate. No Android device was attached for Phase 4 playback testing. Live player identity acceptance, fullscreen, audio and platform-specific restrictions require manual checks on Android and iOS.

Phase 5 requires explicit approval.

Final gate: 58 tests passed (37 backend and 21 mobile), including the full original export. Workspace lint, strict TypeScript checks, Expo native dependency validation and both platform bundle exports passed.

## Phase 5 verification

Delivered a credential-free LAN preview using the original 6,454-video snapshot, in-app privacy and attribution, bundled core mobile library licence notices, Android APK and store build profiles, and release configuration validation. Health checks honour the configured edge limiter. Request logs record the route template, status and timing. Home memoises ranked pages between data or preference changes.

The full workspace audit returned zero known vulnerabilities after dependency updates and SDK compatibility patches. All 59 tests passed with the publisher release enabled. ESLint, strict TypeScript, Expo dependency validation, both native bundle exports, and the Wrangler dry run passed. The preview profile rejected a local HTTP origin and accepted a public HTTPS origin in Expo configuration checks.

A local EXPLAIN ANALYZE run over the published snapshot used the score and video-topic indexes for the first 20 feed items (8.19 ms). A linear algebra search took 12.075 ms in that same PGlite check. These are development observations; hosted latency and capacity require measurements on the deployed service.

The LAN endpoint returned a scored recommendation and the Expo manifest’s Android bundle returned HTTP 200. A public cloud deployment, signed installable builds, store submissions and live Android/iOS playback acceptance remain unverified. This was the fifth and final implementation phase.
