# Nutmeggle

Predict football scores each gameweek, track your picks, and climb the leaderboard.

Nutmeggle is an Expo / React Native app backed by Supabase. Fixtures and results come from football-data.org; picks are scored automatically by a database job.

## Features

- **Matches** — browse the current gameweek and predict a score for each fixture. You can edit a pick until kickoff; later gameweeks are read-only.
- **Match page** — tap a crest on a match card for both clubs' form, their head-to-head record and the community pick split. The split is counts only.
- **My Picks** — your prediction history with points, outcomes and per-gameweek totals. Unscored picks show as Pending.
- **Leaderboard** — all-time or per-gameweek standings (rank, points, exact scores).
- **Leagues** — create or join private leagues and compare with friends.
- **Notifications** — the app asks once after sign-in, and the **Notifications** switch on Profile changes the choice later. The scheduled job sends them through Expo.
- **Profile** — account details, theme switcher, stats (accuracy, streaks, form) and account deletion. Sign out clears this phone only; other devices stay signed in.

Scoring: **2** for an exact score, **1** for the correct result, **0** for wrong. A pick has `null` points until the scoring job has run, so it stays Pending rather than showing "Wrong" early.

## Stack

- Expo SDK 58, Expo Router, React Native 0.88, React 19, TypeScript
- Supabase (Postgres, RLS policies, RPC functions)
- football-data.org for fixtures and results

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local env files and fill them in:

   ```bash
   cp .env.example .env
   ```

   (PowerShell: `Copy-Item .env.example .env`)

   Then copy the `EXPO_PUBLIC_*` entries from `.env.example` into a new
   `.env.local` file. Expo loads `.env.local` before `.env`, and the app refuses
   to start without `EXPO_PUBLIC_SUPABASE_URL` and
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

   | Variable | File | Used for |
   | --- | --- | --- |
   | `EXPO_PUBLIC_SUPABASE_URL` | `.env.local` | Supabase project URL in the app |
   | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local` | Supabase publishable (anon) key in the app |
   | `EXPO_PUBLIC_USE_MOCK_FIXTURES` | `.env.local` | Optional; `true` renders bundled mock fixtures in development |
   | `FOOTBALL_DATA_API_KEY` | `.env` | Importing fixtures/results |
   | `SUPABASE_URL` | `.env` | Supabase project URL for scripts and scheduled jobs |
   | `SUPABASE_PROJECT_REF` | `.env` | Optional; used by `npm run generate-types`, otherwise derived from `SUPABASE_URL` |
   | `SUPABASE_SERVICE_ROLE_KEY` | `.env` | Admin scripts and scoring only |

   `EXPO_PUBLIC_*` values are inlined into the client bundle as plain text, so
   they may only contain publishable data. The service-role key bypasses RLS and
   is server-only: never put it in `.env.local`, an `EXPO_PUBLIC_*` variable, or
   the app source. Never commit `.env` or `.env.local`.

3. Apply the SQL files in `supabase/migrations/` in filename order using the Supabase SQL editor. See [Database migrations](#database-migrations).

4. Start the app:

   ```bash
   npx expo start
   ```

   The project includes `expo-dev-client`, so Expo CLI starts in development-build
   mode. Press `s` to switch to Expo Go, or install a development build (see
   [Builds](#builds)). Routes live in `src/app/`; the app uses Expo Router
   file-based routing.

## Checks

```bash
npx tsc --noEmit
npm run lint
npm run verify-gameweek-lock   # app + database gameweek rule
npm run verify-scoring         # end-to-end scoring (needs live DB)
npm run verify-leaderboard
npm run verify-match-split
npm run verify-push-token
npm run verify-leagues
npm run verify-delete-pick
npm run verify-save-pick
npm run verify-profile-lock
npm run verify-delete-account  # end-to-end account deletion (needs live DB)
```

GitHub Actions runs `npx tsc --noEmit` and `npm run lint` on every push to `main` and on every pull request (`.github/workflows/checks.yml`). The job needs no secrets. It starts on GitHub after that file is committed and pushed.

The `verify-*` scripts create temporary rows and clean them up. They need `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from `.env`; the league, leaderboard, delete-pick, save-pick and profile-lock checks also read `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env.local`. `verify-gameweek-lock` also runs offline unit checks. `verify-leagues` also proves that malformed and unknown codes fail identically and that repeated failures hit the per-user join limit.

Useful data scripts: `npm run score-predictions`, `npm run seed-demo-users`, `npm run seed-demo-picks`, `npm run seed-demo-leagues`, `npm run cleanup-test-users` (dry run by default — add `-- --apply` to actually delete the throwaway accounts).

### Generated database types

`src/types/database.ts` is generated from the live Supabase schema and is wired into `src/lib/supabase.ts`, so queries and RPC arguments are checked by TypeScript. Regenerate it after applying any migration:

```bash
npx supabase login   # once per machine
npm run generate-types
```

The script reads `SUPABASE_PROJECT_REF` from `.env`, or derives it from `SUPABASE_URL`, so it does not need editing when the repo is cloned against another Supabase project.

## Database migrations

| File | Purpose |
| --- | --- |
| `20261115000000_profiles.sql` | User profiles and RLS |
| `20261116000000_fixtures.sql` | Fixtures table and indexes |
| `20261116000001_predictions.sql` | Picks table; `points` is nullable with no default |
| `20261116000002_scoring.sql` | `score_fixtures()` RPC |
| `20261116000003_delete_predictions.sql` | Delete picks before kickoff |
| `20261117000000_leaderboard.sql` | `leaderboard()` RPC |
| `20261118000000_leagues.sql` | Leagues and `league_leaderboard()` |
| `20261123000000_nullable_prediction_points.sql` | Clear stale `0` points and rescore finished fixtures |
| `20261123000001_gameweek_lock.sql` | Database-side `current_gameweek()`, RLS policies and pick trigger |
| `20261123000002_server_time.sql` | `server_now()` RPC so the app aligns its clock with the database |
| `20261130000000_rescore_on_fixture_changes.sql` | Clear stale points and rescore picks when a fixture result changes |
| `20261130000001_gameweek_gate.sql` | Anchor the gate to the latest open week and require the exact gameweek |
| `20261130000002_atomic_save_prediction.sql` | Atomic upsert RPC for picks, with kickoff/week checks in the same statement |
| `20261130000003_profiles_update_grant.sql` | Limit profile updates to `username`; `created_at` and `id` are not user-writable |
| `20261130000004_fixture_writes_and_trigger_roles.sql` | Revoke fixture writes from app users; exempt only service-role/database-owner writes from the pick trigger |
| `20261130000005_league_join_hardening.sql` | Cryptographically random join codes, one generic join failure, and a per-user attempt limit |
| `20261201000000_score_fixtures_for.sql` | Scoped scoring (`score_fixtures_for(ids)`) so tests do not rescore the whole table |
| `20261202000000_import_fixtures.sql` | Record each fixture's competition/season; atomic season import with stale-fixture cleanup |
| `20261208000000_prediction_score_bounds.sql` | Cap scorelines at 0–9 and points at 0/1/2 |
| `20261211000000_notifications.sql` | Push tokens, send log and rank snapshots; token registration RPCs |
| `20261212000000_fixture_pick_split.sql` | `fixture_pick_split()`: community pick split, counts only |
| `20261213000000_delete_account.sql` | `delete_own_account()`: hand owned leagues on, then delete the user and their data |
| `20261214000000_fixture_pick_split_after_kickoff.sql` | Withhold the community split until picks close |

The `20261123…` migrations and later are safe to re-run. Apply them to any existing database; fresh installs should apply every file in order.

### Gameweek rules

The current gameweek is the latest week that has started and still has an unsettled fixture that is not a reschedule outlier (a kickoff more than 7 days after that week's first kickoff is ignored; fixtures more than 24 hours past kickoff are treated as settled). Finished, postponed and cancelled fixtures count as settled. A week only opens once its first kickoff has passed, and picks are accepted only for the current week — not for earlier weeks or future ones. Anchoring to the latest open week means a fixture rescheduled out of its old week cannot drag the gate backwards and block the live week.

This rule exists in both places on purpose: the app (`src/components/matches/match-utils.ts`) and the database (`public.current_gameweek()` plus the predictions RLS policies and trigger). `npm run verify-gameweek-lock` compares the two so they cannot drift apart. The app aligns its clock to the database with `public.server_now()` so a wrong device clock cannot offer a pick the database rejects.

## Keeping fixtures and results up to date

Gameweeks unlock from `fixtures.status`, so the importer must run regularly:

```bash
npm run import-fixtures
```

Each run sends the provider's whole list for one competition/season to `public.import_fixtures()` in a single transaction. That upserts statuses/scores, records the competition and season on every row, and deletes any fixture the provider no longer lists for that competition — including every match from a previous season, and its picks. If anything fails, or the provider returns no matches / nothing maps, nothing is written or deleted. It then calls `score_fixtures()`.

This is what stops leftover old-season rows from holding `current_gameweek()` on an old week or keeping old picks on the all-time leaderboard. The first run after applying `20261202000000_import_fixtures.sql` also removes leftover provider rows that predate the competition/season columns; throwaway fixtures created by the verify scripts have non-numeric external ids and are left alone. Running `--season <year>` reconciles that competition to that season, so it replaces the current season's rows too.

It needs `FOOTBALL_DATA_API_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. A database trigger also rescores the picks on any fixture whose status or score changes — and clears them when a result is withdrawn — so corrections take effect immediately, even before the next import run.

**GitHub Actions:** add the three values as repository secrets. The workflow in `.github/workflows/import-fixtures.yml` runs at minutes 3, 23 and 43 (UTC), avoiding GitHub's busiest scheduling boundary. A manual run from the Actions tab can also set `competition` and `season`. The job only needs `contents: read`.

**Windows Task Scheduler:** fill in `.env`, then schedule `scripts/import-fixtures-scheduled.ps1` every 20 minutes with:

```
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<repo>\scripts\import-fixtures-scheduled.ps1"
```

The script does not rely on Task Scheduler's PATH: it finds `node.exe` from `NODE_EXE`, then PATH, then the standard install folders, and refuses to run on Node older than 23.6. It appends each run to `logs/import-fixtures-YYYY-MM-DD.log`.

## Notifications

The app asks once per account, right after sign-in. **Not now** is final: the **Notifications** switch on **Profile** changes the choice later. A failed attempt (no push setup, no network) asks again on the next launch. The card does not wait for a slow phone: if the push service does not answer within 3 seconds, the card closes with the choice on, the app finishes the setup in the background, and every launch tries again until the token is saved. There are three push notifications:

| Notification | When it is sent |
| --- | --- |
| Picks close soon | Up to 2 hours before the player's next unpicked kickoff in the current gameweek. |
| Results are in | Once a gameweek is settled, within 24 hours of its last finished kickoff. Each player gets their points. |
| Someone passed you | When the player's all-time rank is worse than at the previous job run. |

The app only opts in and registers the device's Expo push token with `register_push_token`. Tokens, the send log and rank snapshots are service-role only: RLS is on with no policies and the app has no table grants. The app has no local scheduling.

### Sending

The scheduled workflow sends after import and scoring. Run the same step by hand:

```bash
npm run notify             # send now
npm run notify -- --dry-run
```

It needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (the same repository secrets as the importer) and `supabase/migrations/20261211000000_notifications.sql`. Each run sends at most one notification of each kind per player per gameweek. A log row is written only after Expo accepts at least one device message, so a failed send is retried on the next run; a successful one is never repeated. Dedupe keys and the rank baseline include the competition and season, so a new season starts clean. The first run of a season only records ranks and does not send "someone passed you". A manual workflow run that backfills another competition or a past season skips notification delivery.

### Remote push setup

Remote push needs an EAS project ID, push credentials and a development or production build. **Expo Go cannot receive remote push notifications.** If one of these steps is missing, the app says so when the player turns notifications on:

| The app says | The step that is missing |
| --- | --- |
| Notifications are not set up in this build. | `extra.eas.projectId` in `app.json` |
| This phone did not get a push token. This build is missing its push setup. | Android: `google-services.json`. iOS: the APNs key. |
| Could not get a push token. Try again. | The network, or Google Play services on the phone |
| Could not save this phone. Try again. | The `register_push_token` RPC, the network, or a session that ended |

1. The EAS project is [`@beshoyaziz7/nutmeggle`](https://expo.dev/accounts/beshoyaziz7/projects/nutmeggle), and `extra.eas.projectId` is already in `app.json`. Run `npx eas-cli@latest login` before you build.
2. Android needs Firebase Cloud Messaging (FCM). The app cannot get a push token until this is done:
   - Create a Firebase project, then add an Android app with package `com.nutmeggle.app`.
   - `google-services.json` is tracked in the repo root, so a clone has it. `app.json` reads it through `android.googleServicesFile`, and a build fails if the file is missing. It holds the Firebase client config — the package name and a public API key that is already inside the APK — not a server secret, so it belongs in git. If the Firebase project changes, download a fresh copy from **Project settings → Your apps** and replace the file.
   - In the Firebase console, open **Project settings → Service accounts → Generate new private key**. Upload that key to EAS: `npx eas-cli@latest credentials`, then **Android → production → Google Service Account → Manage your Google Service Account Key for Push Notifications (FCM V1)**. Never commit the key; `.gitignore` ignores `*-firebase-adminsdk-*.json`.
3. iOS needs an APNs key: `npx eas-cli@latest credentials`, then **iOS → production → Push Notifications**.
4. Create a build: `npx eas-cli@latest build --profile preview --platform android` (an APK), or `--profile development`, then install it on the phone. EAS regenerates the native project, so the new config is used. **If you build locally, first delete the generated `android/` folder or run `npx expo prebuild --clean --platform android`.** `npx expo run:android` only regenerates a missing folder, so an old `android/` ignores `googleServicesFile` and the app keeps the same error.
5. Sign in. The app asks to turn on notifications: tap **Turn on**, then **Allow** in the phone dialog. The **Notifications** switch on Profile must be on, and `push_tokens` gets one row for the phone. `npm run verify-push-token` proves the server half without a phone.
6. Prove that Expo can deliver: copy the token from the `push_tokens` row into the [Expo push tool](https://expo.dev/notifications) and send one test message. A token without a delivered message means the FCM V1 key is missing on EAS (step 2).

Android 13 and later asks for permission only after a notification channel exists. The app creates its `gameweek-v2` channel before the prompt, and the server sends to that channel ID.

## Builds

The app is linked to the EAS project [`@beshoyaziz7/nutmeggle`](https://expo.dev/accounts/beshoyaziz7/projects/nutmeggle). Build profiles live in `eas.json`:

| Profile | Use it for | Output |
| --- | --- | --- |
| `development` | Daily work with `expo-dev-client` and Metro | Internal build for a device |
| `preview` | Testing a release build, including push | Internal Android APK |
| `production` | App Store and Google Play | Store build (`.aab` / `.ipa`) |

```bash
npx eas-cli@latest build --profile preview --platform android
```

The first build asks you to log in to Expo and creates the Android keystore.

The `base` profile holds the two public Supabase values
(`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) for
every build. EAS Build ignores gitignored `.env` files, so the app would crash
on launch without them. They are publishable values and safe to commit; never
add `SUPABASE_SERVICE_ROLE_KEY` here. Local runs read the same values from
`.env.local`, so change both files together when the project or key changes.

The Android package and iOS bundle ID are `com.nutmeggle.app`, so changing them
later requires a new build.

## Updates

An over-the-air update sends JavaScript and image changes to installed builds
without a new APK. It cannot change native code: a new package, a native config
change or a new icon still needs a new APK.

1. Commit your work. `eas update` stops on a changed working tree, and its
   "commit changes" prompt would commit every changed file at once.
2. Create the two public Supabase values once as EAS environment variables for
   `preview` (repeat for `production` when you build it):

   ```bash
   npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "https://ckylmujtsmfybsmznvvw.supabase.co" --visibility plaintext
   npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "sb_publishable_pY4SxQf9MXymq8wugyAj5A_8sCsUE0f" --visibility plaintext
   ```

   `--environment` also stops `.env` files from loading, so these variables are
   what puts the Supabase values into the update bundle. Without them the app
   crashes on launch after the update.
3. Publish from a clean tree:

   ```bash
   npx eas-cli@latest update --channel preview --message "Say what changed" --environment preview
   ```

   The `preview` channel matches the `preview` profile in `eas.json`.
4. Ask your friends to close and reopen the app twice. The first launch
   downloads the update and the second one runs it.

`runtimeVersion` follows the app version, so an update reaches only builds with
the same version in `app.json`. Updates need `expo-updates` inside the build, so
install the first APK built after this change once; APKs from before it cannot
update over the air.

## Version

`npm run bump` raises the version in `app.json`, `package.json` and
`package-lock.json` together.
`npm run bump -- 1.1.0` sets an exact version, and `npm run bump -- --check`
reports a mismatch. Bump before an APK build that changes native code.

`versionCode` is separate. `cli.appVersionSource` is `remote`, so Expo keeps it,
and the `preview` and `production` profiles raise it on every build. Do not edit
it in `app.json`.

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [Supabase documentation](https://supabase.com/docs)
