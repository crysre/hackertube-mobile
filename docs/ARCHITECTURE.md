# Architecture

Expo Router renders native screens. TanStack Query owns remote state. Later phases keep likes, saves and viewing history in device SQLite. Only the public service URL belongs in the client environment.

The mobile client calls a Hono Worker over HTTPS. The Worker uses Prisma's JavaScript query engine and Neon adapter for database access. Prisma migrations run from an operator workstation. The health endpoint checks Worker liveness without waking PostgreSQL.

PostgreSQL owns the catalogue. Preserve original scores and source IDs, index common sort orders, generate a full-text search column and store existing vectors with pgvector. Keep unknown enrichment fields nullable. Dataset releases are identified by a digest of the extracted publisher files.

Sources: [publisher](https://hackertube.org/about), [Expo SDK](https://docs.expo.dev/versions/latest/), [NativeWind installation](https://www.nativewind.dev/docs/getting-started/installation), [Prisma Neon adapter](https://www.prisma.io/docs/orm/v6/overview/databases/neon).

## Phase 1 decisions

Use the Expo SDK 54 native module matrix, NativeWind 4 and Tailwind 3. Check the resolved graph with expo install --check. The two native bundles use Hermes. Reassess the SDK before a public release because build-tool dependencies have outstanding advisories.

For Phase 2, scope the Neon adapter client to the request lifecycle and release it after database work. Worker instances cannot share active request I/O. Keep health independent of database credentials and compute. The current mobile client exercises the HTTP contract before catalogue work begins.

A GIN index covers a stored search vector with title, primary topic and summary weights. The catalogue score and publication-date indexes each include the video ID as a deterministic tie-breaker. Vectors use 384 dimensions from the source file. Defer approximate-nearest-neighbour indexes until a query workload justifies them.
