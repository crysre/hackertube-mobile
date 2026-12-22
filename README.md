# Fieldnotes

An unofficial native mobile reader for community-recommended YouTube videos. The [Android release](https://github.com/crysre/hackertube-mobile/releases/latest) includes the searchable catalogue, recommendations and Hacker News comments. You can browse on first launch in airplane mode. Video playback, uncached thumbnails and external links require internet access.

If you installed the debug-signed LAN preview, uninstall it before installing the release. Android removes the preview's local library and preferences during uninstall.

```mermaid
flowchart LR
  Mobile[Expo iOS / Android] -->|Default| Snapshot[On-device catalogue]
  Mobile -->|Optional HTTPS endpoint| API[Hono on Workers]
  API -->|Prisma Neon adapter| DB[(PostgreSQL + pgvector)]
```

## Develop with the LAN preview

With dependencies installed and the publisher archive extracted at `data/hackertube-data`, run one command from the repository root:

```powershell
pnpm.cmd phone
```

On the same trusted Wi-Fi, open the printed address in an Expo Go client compatible with SDK 54. Keep the PC and command running. This development preview imports the real catalogue into temporary PGlite and serves it through the app’s Hono routes on port 8788. Metro serves the app on port 8082. The phone keeps its library across preview restarts. If the computer has several active adapters, set `$env:FIELDNOTES_LAN_HOST` to its Wi-Fi IPv4 address before starting. The preview works without Neon or Cloudflare credentials. For a fresh checkout, use the install commands below and the archive extraction steps under Data and operations.

## Run locally in PowerShell

Use Node 22 LTS (22.19 or later) and pnpm 10.32.1. Run commands from the repository root. For a fresh checkout:

```powershell
npm.cmd install --global pnpm@10.32.1
pnpm.cmd install --frozen-lockfile
Copy-Item apps/api/.env.example apps/api/.env
pnpm.cmd --filter @field/api generate
pnpm.cmd --filter @field/api dev --ip 0.0.0.0
```

From another terminal, run `Invoke-RestMethod http://localhost:8787/health`. Expect status `ok` and version `1`. Unknown paths return HTTP 404 and an error code. Liveness works without Neon credentials.

```powershell
Copy-Item apps/mobile/.env.example apps/mobile/.env
pnpm.cmd --filter @field/mobile start
```

In LAN development, Expo Go replaces localhost in the configured API URL with the Metro host. Connect the phone and computer to the same Wi-Fi. For a remote API, set EXPO_PUBLIC_API_URL to its HTTPS address. Allow local connections through Windows Firewall on the private network. Use an SDK 54 compatible Expo Go or development build. On Windows, press `a` with an Android emulator running. Native iOS Simulator builds require macOS and Xcode.

Open Home to browse the imported catalogue. Library shows the Worker connection status. A successful health check confirms that the Worker is reachable. Catalogue screens also require its database binding and an imported release.

## Database

Create a Neon project and an empty development branch. Set DATABASE_URL in apps/api/.env to that branch’s direct PostgreSQL URI with TLS. Apply the migration with a role allowed to create the vector extension.

```powershell
pnpm.cmd --filter @field/api exec prisma migrate deploy
pnpm.cmd --filter @field/api exec prisma migrate status
```

For local Worker database bindings, copy apps/api/.env to apps/api/.dev.vars. Use Wrangler secrets for deployed workers. Keep database URLs out of EXPO_PUBLIC_* variables. Restart Wrangler after changing local bindings.

## Verification and builds

```powershell
pnpm.cmd --filter @field/api exec prisma validate
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd --filter @field/api exec wrangler deploy --dry-run
pnpm.cmd --filter @field/mobile exec expo export --platform android
pnpm.cmd --filter @field/mobile exec expo export --platform ios
pnpm.cmd audit --prod
```

For a local Android debug build, install Android Studio, Android SDK and JDK 17, start an emulator, then run `pnpm.cmd --filter @field/mobile exec expo run:android`. For an intentional Worker deployment, sign in using `pnpm.cmd --filter @field/api exec wrangler login`, set the database secret with `pnpm.cmd --filter @field/api exec wrangler secret put DATABASE_URL`, then run `pnpm.cmd --filter @field/api exec wrangler deploy`. Use the resulting HTTPS endpoint as the mobile API URL.

## Data and operations

Download and inspect the original archive. Run validation without credentials, then publish to your configured Neon development branch after applying the migration.

```powershell
New-Item -ItemType Directory -Force data
Invoke-WebRequest https://hackertube.org/download/hackertube-data.zip -OutFile data/export.zip
Expand-Archive data/export.zip -DestinationPath data
Get-Content data/hackertube-data/DATA.md
$dataset = (Resolve-Path data/hackertube-data).Path
pnpm.cmd --filter @field/api import:dataset $dataset --validate
pnpm.cmd --filter @field/api import:dataset $dataset
```

The architecture uses one Worker and one database. Track request volume, Worker CPU, database compute hours, storage and transfer as traffic grows. Consult current [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) and [Neon plans](https://neon.com/pricing) before deployment. There is no paid AI dependency.

See the [dataset inspection and attribution](docs/DATASET.md), [architecture](docs/ARCHITECTURE.md) and [phase plan](docs/IMPLEMENTATION_PLAN.md). No user account is required. Home, Explore, Search and video details are available. Library, personalised Home ordering and the embedded YouTube player are available.

Checked 14 December 2026: Workers Free allows 100,000 requests/day and 10 ms CPU/request. Neon Free includes 100 CU-hours per project/month. Sustained cache misses, CPU overruns or database usage approaching these quotas are upgrade signals. DAU alone does not predict cost.

Phase 5 resolved the earlier dependency findings. The final workspace audit reported zero known vulnerabilities. Re-run `pnpm.cmd audit` before publishing a new build. The pinned SDK 54 compatibility patches adapt query-string to its updated decoder and Metro to the updated image-size API.

## Catalogue API

All catalogue routes start with `/api/v1`. List responses contain `data` and `nextCursor`. Pass the opaque cursor back with the same route and filters. A null cursor marks the last page. Page size defaults to 20 and accepts integers from 1 to 50. Cursors follow a live catalogue and an import between requests can change ordering.

| GET route                                     | Contents                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- |
| /feed                                         | Videos with at least one recommender, highest original score first                        |
| /videos                                       | All catalogue videos, including those discussed without recommendations                   |
| /videos/:id                                   | Video metadata, original explanation, statistics, topics and categories under data        |
| /videos/:id/related                           | Co-recommended videos, ranked by shared recommender count                                 |
| /videos/:id/mentions                          | Labelled comments and original Hacker News links, highest comment ID first                |
| /categories and /topics                       | Taxonomy pages. A topic ID is its exact name                                              |
| /categories/:id/videos and /topics/:id/videos | Videos within a category or topic. URL-encode IDs                                         |
| /search?q=...                                 | English PostgreSQL full-text search across title, topic and summary, ranked by text match |
| /discover                                     | A random eligible video in a list of zero or one items                                    |

Video lists accept `category`, `topic`, `minDuration` and `maxDuration` in seconds. Add `q` for up to 128 characters of search text. Choose `sort=score` or `sort=published` for descending order with video ID as the tie-breaker. Missing publication dates sort last. Duration filters exclude videos with unknown durations, which includes the original unenriched release. Related and mention endpoints accept pagination only. Discover accepts filters and omits sorting and pagination.

Example requests after starting the Worker with a populated Neon branch:

```powershell
$base = 'http://localhost:8787/api/v1'
$page = Invoke-RestMethod "$base/feed?limit=3"
$page.data | Select-Object title,score,recommendationCount
Invoke-RestMethod "$base/feed?limit=3&cursor=$($page.nextCursor)"
Invoke-RestMethod "$base/search?q=linear%20algebra"
Invoke-RestMethod "$base/videos/$($page.data[0].id)/mentions"
```

Invalid input returns 400, missing resources return 404, and rate-limited requests return 429 with Retry-After. Database failures return a generic 500. The Cloudflare binding allows 120 catalogue requests per minute per client IP at each edge location. Choose an unused rate limiter namespace for your account. Public catalogue pages cache for up to five minutes at the edge and one minute on clients. Keyword search and random discovery use no-store. Health checks do not open database connections. [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

To exercise the entire original release without Neon credentials, set the following variable after extracting the archive. The integration suite creates a disposable PostgreSQL-compatible PGlite database with pgvector, applies the migration, imports the catalogue and queries the API.

```powershell
$env:FIELDNOTES_TEST_DATA = (Resolve-Path data/hackertube-data).Path
pnpm.cmd test
Remove-Item Env:FIELDNOTES_TEST_DATA
```

## Test the mobile catalogue manually

Start the populated API and Expo development server using the PowerShell instructions above. Open the project in a compatible Expo Go client.

1. On Home, change category, scroll through the feed and pull down to refresh. Cards show a duration when the source supplies one.
2. In Explore, open a collection, a category and a topic. Tap **Surprise me** to open a randomly selected video.
3. Search for **linear algebra**, submit the query with the keyboard, and change the sort and duration filters. The unenriched export has unknown durations, so bounded duration searches can return an empty list. Clear the input to see recent submitted searches. These eight most recent terms stay on the device.
4. Open a video. Check its source score and explanation, expand the HN discussion and open a related video. **Share** opens the system share sheet. **Open in YouTube** delegates playback to the external app or browser.
5. Stop the API and refresh a loaded list. Previously loaded cards should remain visible with a retry action. Restart the service and retry.

## Test the local library and player

1. Open an available video and tap **Save** and **Like**. Reopen Library after restarting the app. Check both shelves and remove one selection independently.
2. In Library → Preferences, choose topics and a theme. Open Home and look for topic explanations on matching recommendations. New users see the publisher’s score order. Home reorders within each server page, so scrolling continues from the original cursor.
3. Tap a feed thumbnail. Playback should start when YouTube is ready. If the device blocks autoplay, tap the official play control. Expand **Description** for comments, related videos and the external YouTube link. Try fullscreen, navigate back and background the app. Open Library → Recently watched. Opening details, loading the iframe and following the external YouTube link do not count as confirmed playback.
4. Try a restricted video and use **Open in YouTube**. The player requires internet. Availability, account restrictions and embedding permissions are controlled by YouTube.
5. Load a feed and a detail page, stop the API, then restart the mobile app while keeping Metro reachable for Expo Go. Previously loaded catalogue pages should appear. A native build with its bundle installed can be tested in airplane mode. Clear catalogue cache and watch history independently from Library.

The original feed score stays visible in video details. Home combines it with preferred topics, the latest 100 entries per library shelf, previously loaded related-video associations, viewing history and channel/topic diversity. These signals stay in local SQLite or the device query cache. Ranking weights are in apps/mobile/features/ranking.ts.

In remote mode the device keeps up to 32 recent catalogue/detail query snapshots for seven days, with up to three pages per query and a per-entry size cap. Saved and liked video records persist separately. Offline reading includes text and metadata. Thumbnail availability depends on the native image cache.

The WebView hosts the official YouTube iframe. Its local HTML base URL and iframe origin identify the installed native app, including the Expo Go host when testing there. Playback controls, advertising and restrictions remain with YouTube. Fullscreen and referrer acceptance require real-device verification for each release build. [YouTube client identification requirements](https://developers.google.com/youtube/terms/required-minimum-functionality) · [YouTube iframe events and error codes](https://developers.google.com/youtube/iframe_api_reference)

## Build a standalone release

Install dependencies and extract the publisher archive as described above. Leave `EXPO_PUBLIC_API_URL` unset, including in mobile environment files. Run these commands from the repository root.

```powershell
pnpm.cmd --filter @field/api bundle:catalogue
pnpm.cmd --filter @field/mobile test
pnpm.cmd --filter @field/mobile exec expo export --platform android
```

The generator validates the export and writes `apps/mobile/assets/catalogue.cjs`. Regenerate it to update the snapshot before a native build. The generated file is ignored by Git and must be present on the build machine. The publisher omits durations and publication dates, so this mode hides duration filters and newest-first sorting.

For an APK, run Expo prebuild for Android, then use Android Studio's **Generate Signed Bundle / APK** with the release keystore. Keep that key for future updates. Test a fresh installation in airplane mode by opening Home, searching for “linear algebra”, reading comments and using Surprise me. Reconnect to check YouTube playback.

## Build with a hosted catalogue

For use away from the preview computer, provision the Neon branch, apply the migration, import the export, set the Worker secret and deploy as described above. Check the deployed HTTPS feed URL before building. A populated response from /api/v1/feed?limit=1 verifies catalogue access in addition to Worker liveness.

From apps/mobile, configure the EAS project for your Expo account. Supply the actual Worker URL for each environment you intend to build. The mobile client receives only this public URL.

```powershell
Set-Location apps/mobile
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest init
$api = Read-Host 'Deployed HTTPS API origin'
npx.cmd eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_API_URL --value $api --visibility plaintext
npx.cmd eas-cli@latest build --platform android --profile preview
```

The preview profile creates an internally installable APK. For store distribution, repeat the environment setup with `--environment production` and use `build --platform android --profile production` for an Android App Bundle or `build --platform ios --profile production` for iOS. Configure signing and store access under your own accounts. Details are in the [Expo APK guide](https://docs.expo.dev/build-reference/apk/) and [EAS environment guide](https://docs.expo.dev/eas/environment-variables/usage/).

Before public distribution, verify embedded playback, fullscreen, route blur, backgrounding and external fallback on signed Android and iOS builds. Use the app’s Preferences → About, privacy and licences screen to review the shipped disclosures.
