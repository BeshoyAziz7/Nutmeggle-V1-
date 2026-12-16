<h1 align="center">
  <img src="docs/banner.svg" alt="Nutmeggle — call the score. Own the bragging rights." width="100%" />
</h1>

<p align="center">
  <a href="https://github.com/BeshoyAziz7/Nutmeggle-V1-/actions/workflows/checks.yml"><img src="https://github.com/BeshoyAziz7/Nutmeggle-V1-/actions/workflows/checks.yml/badge.svg" alt="Lint and typecheck" /></a>
  <img src="https://img.shields.io/badge/Expo-SDK%2058-0B1020?style=flat-square&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=0B1020" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase, Postgres and Row Level Security" />
  <img src="https://img.shields.io/badge/TypeScript-6%20strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6 strict" />
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A523.6-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 23.6 or newer" />
</p>

<p align="center">
  <b>The group chat has a new league table.</b><br />
  Nutmeggle is a football score-prediction app for iOS, Android and the web.<br />
  Call the score, beat the kickoff, and let the table do the talking.
</p>

<p align="center">
  <a href="https://drive.google.com/file/d/1Q2u9YMoyLZQiQv1EveQBfh2hPC25i34F/view?usp=drivesdk">
    <img src="https://img.shields.io/badge/Download-Android%20APK%20%C2%B7%20Try%20the%20app-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Download the Nutmeggle Android APK and try the app" />
  </a>
</p>

<p align="center">
  <a href="#the-matchday-programme">Matchday programme</a> &nbsp;·&nbsp;
  <a href="#the-scoreboard">Scoring</a> &nbsp;·&nbsp;
  <a href="#how-a-gameweek-works">How it works</a> &nbsp;·&nbsp;
  <a href="#under-the-hood">Under the hood</a> &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a> &nbsp;·&nbsp;
  <a href="#the-backroom-team">Backroom team</a>
</p>

---

Nutmeggle turns every gameweek into a small ceremony: study the fixtures, call a scoreline, lock it before kickoff, then watch points and places move as the results land. Unscored picks wait as **Pending**. Exact scores earn a gold **EXACT** stamp. Bragging rights update immediately.

The app runs on Expo and Supabase, with fixtures and results from football-data.org. The rules that keep the game fair, from kickoff locks to scoring, live inside Postgres.

## The matchday programme

Five tabs, one season, zero spreadsheets.

| Tab | What happens there |
| --- | --- |
| **Matches** | Browse gameweeks 1–38 and call a winner with a scoreline from 0–9. Edit or delete a pick until kickoff; future gameweeks stay read-only. Live matches update while you watch, and club-colour washes make every card feel like matchday. |
| **Match centre** | Tap a crest for the full programme: community pick split, last-five form for both clubs, earlier meetings and the next one. The split stays sealed until picks close, then appears only once at least 5 players have picked. It shows counts only, never names or scorelines. |
| **My Picks** | A season ticket of your calls, grouped by gameweek. See Correct score, Correct winner, Wrong, Pending and Cancelled at a glance. When new results arrive, a full-time reveal counts up your points, stamps `EXACT` and throws a little confetti. |
| **Leaderboard** | All-time and per-gameweek standings with a proper podium, shared ranks on ties and exact-score tie-breaks. Gameweek tables add green and red movement arrows against the previous week, while your own position stays pinned in a bar at the bottom. |
| **Leagues** | Create a private league or join one with a six-character code. Share the invite, compare all-time and weekly tables, and manage the roster. Owners can rename, remove members and delete; leaving hands ownership to the longest-standing member. |
| **Profile** | A full season report: season title (from The newcomer to The centurion), accuracy ring, form book, points-by-gameweek chart, six-badge trophy cabinet, theme picker, username and password settings, notification switch and account deletion. |

### Extra time

- **A proper front door.** Sign up with a unique username and email, confirm your address, reset a forgotten password with a deep link, and change your username with live availability checks. Signing out clears this phone only.
- **Six badges to chase.** First pick, Exact score, Streak (three correct picks in a row), Regular (10 predictions), 25 points and Sharp shooter (80% accuracy over 5+ scored picks).
- **Titles with personality.** Your season record hands out nicknames such as The marksman, The streak hunter and The centurion, wrapped in a ticket-stub ledger with a perforated edge and star seal.
- **Three notifications, zero noise.** Picks close soon (up to two hours before your next unpicked kickoff), Results are in (once a gameweek settles) and Someone passed you (when your all-time rank drops). Each notification is deduplicated, so it arrives once.
- **Demo mode for design work.** Set `EXPO_PUBLIC_USE_MOCK_FIXTURES=true` in development to load bundled fixtures. A banner makes it clear that picks will not be saved.

### Designed like a matchday programme

The interface borrows from printed football programmes and terrace scoreboards, not generic sports dashboards.

- **Two moods, one club.** Light mode pairs cool paper `#F1F3F4` with ink navy and a sharp red accent. Dark mode swaps to charcoal and warm white with an orange glow. Auth and the launch screen go near-black and deep navy, matching the blue-and-green boot-and-ball mark.
- **Print-shop details.** Faint regulation-proportion pitch lines sit behind the content. Club colours wash across match and pick headers. The Season record and Player pass look like torn ticket stubs, complete with perforation dots and seals. Tilted trophy watermarks sit behind the Picks summary and gameweek selector.
- **Type with a voice.** Barlow Condensed SemiBold shouts the headlines and scorelines. Editorial serif italics add the verdict, and tabular numerals keep tables steady.
- **Touch that answers back.** A boot meets a ball in the launch animation. A football rolls around a ring for pull-to-refresh. Skeletons shimmer, points count up, live scores flash, and confetti falls on a golden week.
- **Inclusive by default.** Screen-reader labels, roles and live regions cover the interactive pieces, and pull-to-refresh yields to sideways gestures. The launch animation, results reveal, pull-to-refresh, charts, shimmer skeletons and week transitions respect reduced-motion settings.

## The scoreboard

Three outcomes. No bonus chips. No accountant required.

| Points | The call | Example |
| :---: | --- | --- |
| **2** | **Exact score.** You called it to the goal. | You pick 2–1. It finishes 2–1. |
| **1** | **Correct result.** Right winner or draw, wrong scoreline. | You pick 1–0. It finishes 2–1. |
| **0** | **Wrong result.** Football happened. | You pick 2–1. It finishes 1–1. |
| **—** | **Pending.** Not scored yet. | `points` stays `NULL` until a finished fixture has both scores. |

A cancelled fixture appears as **Cancelled**. Points remain `NULL` until a fixture is `finished` with both scores, so an unscored pick never flashes as Wrong too early. When a result is corrected or withdrawn, a database trigger recalculates that fixture's picks immediately: an exact score can drop to 1 or 0, and a withdrawn result returns picks to Pending.

Prediction scorelines are capped at 0–9. Database constraints keep prediction points to `0`, `1`, `2` or `NULL`.

## How a gameweek works

1. **The fixtures arrive.** `import-fixtures` pulls one competition and season from football-data.org, then hands the whole list to `import_fixtures()` in one transaction. Stale rows for that competition are removed and scoring runs.
2. **You make the call.** Only the current gameweek is pickable, and only before kickoff. The app's `save_prediction` RPC checks fixture, kickoff and gameweek in one atomic upsert. RLS policies and a trigger repeat the same rule, and the app aligns its clock with the database through `server_now()`.
3. **Kickoff shuts the gate.** Picks lock at kickoff. The community split unlocks after picks close, and only when at least 5 picks exist. Live matches poll for updates, and the live score pill flashes when the score changes.
4. **Full time settles the week.** The importer updates results, and any change to a fixture's status or score immediately rescores its picks. The notification job tells players when their gameweek results are ready.
5. **The table takes over.** Standings and private leagues update, movement arrows compare with the previous gameweek, and the next gameweek opens when the latest open week is done.

```mermaid
flowchart LR
  FD["football-data.org"] -->|every 20 min| IMP["import_fixtures()"]
  IMP --> FIX[("fixtures")]
  FIX --> GATE{"current_gameweek()"}
  GATE --> SAVE["save_prediction()"]
  APP["Nutmeggle app"] --> SAVE
  SAVE --> PRED[("predictions")]
  FIX -->|result changed| SCORE["score_fixtures_for()"]
  SCORE --> PRED
  PRED --> BOARD["leaderboard() / league_leaderboard()"]
  PRED --> NOTIFY["notify job"]
  NOTIFY -->|Expo Push| APP

  classDef app fill:#E4002B,color:#FFFFFF,stroke:none;
  classDef job fill:#D9EAF4,color:#0B1020,stroke:#9CC6E0;
  classDef store fill:#0B1020,color:#F4F6F8,stroke:#FF5F00;
  class APP,BOARD app;
  class FD,IMP,GATE,SAVE,SCORE,NOTIFY job;
  class FIX,PRED store;
```

<details>
<summary><strong>The gameweek gate, in detail</strong></summary>

The current gameweek is not a fixed week number. It is the **latest week that has started and still has an unsettled fixture worth counting**:

- A week's first kickoff is its earliest fixture kickoff. A week has started once that moment has passed.
- A fixture counts as open while its status is not `finished`, `postponed` or `cancelled`, its kickoff is less than 24 hours old, and it is not a reschedule outlier.
- A reschedule outlier is a fixture moved more than 7 days after its week's first kickoff. It is ignored by the gate, so an old postponed match moved into next month cannot drag the live week backwards.
- The gate picks the highest-numbered week that has started and still has an open fixture. If none exists, it picks the lowest future week. If neither exists, it falls back to the highest gameweek present, then to `1`.

A pick is accepted only when the fixture is in **exactly** that gameweek and its kickoff is still in the future. Earlier and future weeks are both rejected. The rule is implemented twice on purpose: in the app (`src/components/matches/match-utils.ts`) and in Postgres (`public.current_gameweek()`, the prediction policies and the trigger). `npm run verify-gameweek-lock` runs its offline cases and, when Supabase credentials are present, compares the two implementations.

</details>

## Under the hood

A small team with a clear shape: Expo on the front, Postgres running the rules.

| Role | Picked |
| --- | --- |
| **App** | Expo SDK 58, Expo Router with typed routes, React Native 0.88, React 19.3, React Compiler, TypeScript 6 in strict mode |
| **Interface** | React Native Reanimated 4, Gesture Handler, `react-native-svg`, `expo-image`, `expo-linear-gradient`, `expo-haptics`, Lucide icons |
| **Back end** | Supabase: Postgres, Row Level Security, RPC functions, Auth with PKCE, and generated database types wired into the client |
| **Fixtures** | football-data.org (Premier League `PL` by default; competition and season are configurable) |
| **Delivery** | EAS Build, EAS Update, Expo Notifications, GitHub Actions |

| Path | What lives there |
| --- | --- |
| `src/app/` | Expo Router screens: Matches, My Picks, Leaderboard, Leagues, Profile, match centre and auth |
| `src/components/` | Feature UI for matches, picks, leaderboard, leagues, profile, auth and shared interactions |
| `src/lib/` | Supabase client, data access, validation, server clock, notifications, results reveal and local pick sync |
| `src/providers/` and `src/hooks/` | Auth, boot and theme providers; motion, app-state and platform hooks |
| `supabase/` | 23 ordered migrations, `verify-security.sql` and database notes |
| `scripts/` | Importer, scoring and notification jobs, demo seeds, checks and release helpers |
| `docs/` | The artwork on this page |

### Built for the 94th minute

Prediction games get heated. The rules should not be negotiable.

| Guard | How it holds |
| --- | --- |
| **RLS everywhere** | Every table created by the migrations has Row Level Security. Players read only their own picks; leaderboard RPCs return aggregate standings, never another player's scorelines. |
| **Server owns the truth** | Fixture writes and scoring are service-role only. `predictions.points`, pick ownership columns, profile `id`/`created_at` and league `join_code`/`owner_id` are not user-writable. |
| **Atomic picks** | `save_prediction()` validates fixture, kickoff and gameweek and upserts in one statement. A trigger repeats the checks, with exemptions for service-role and database-owner fixture work, plus updates that leave both pick scores unchanged. |
| **Hardened league codes** | Codes use 6 characters from a 32-symbol alphabet without `0`, `O`, `1` or `I`, generated from random bytes. Unknown and malformed codes fail the same way, and 10 failed attempts within 10 minutes hit a per-player limit. |
| **Sealed community split** | All four values stay zero while the fixture is scheduled and before kickoff. Once it kicks off or leaves `scheduled` (for example, postponed or cancelled), the total is released, and the three buckets need at least 5 picks. The RPC returns counts only: no usernames, user ids or exact scorelines. |
| **Private push pipeline** | Push tokens, send logs and rank snapshots have RLS enabled and no app grants. The app can only register or unregister its own device token. |
| **Encrypted sessions** | On phones, Supabase session tokens live in `expo-secure-store` (Android Keystore, iOS Keychain), split into small chunks. A session saved by an older build moves into secure storage on first read. The web build uses browser storage. |
| **Clean exits** | `delete_own_account()` hands each owned league to its longest-standing member, deletes leagues where the player is alone, then removes the account and cascades its data. |
| **Proof in the repo** | `supabase/verify-security.sql` checks 9 tables, 25 functions, score and points constraints, and sensitive column grants. Ten `verify-*` scripts exercise real behaviour and clean up after themselves. |

## Quick start

From clone to first pick in four steps.

**You need:** Node.js 23.6 or newer (CI uses Node 24), a Supabase project, and an API key from football-data.org. Expo Go can run the JavaScript app, but remote push notifications and native configuration need a development build.

### 1. Install

```bash
npm install
```

### 2. Set up the environment

```bash
cp .env.example .env
```

Create `.env.local` beside it and add the app's two public Supabase values. Expo loads `.env.local` before `.env`, which keeps app values and server-side secrets apart. The app refuses to start without the first two variables and tells you which ones are missing.

| Variable | File | What it is for |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | `.env.local` | Supabase project URL for the app. Required. |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local` | Supabase publishable (anon) key for the app. Required. |
| `EXPO_PUBLIC_USE_MOCK_FIXTURES` | `.env.local` | Optional. Set to `true` to show bundled demo fixtures in development. Picks are not saved and community picks are off. The two Supabase values above are still required. |
| `FOOTBALL_DATA_API_KEY` | `.env` | Fixture and result imports. |
| `SUPABASE_URL` | `.env` | Project URL for scripts and scheduled jobs. |
| `SUPABASE_SERVICE_ROLE_KEY` | `.env` | Admin scripts, scoring, imports and notifications. Bypasses RLS, so server-side only. |
| `SUPABASE_PROJECT_REF` | `.env` | Optional project ref for `npm run generate-types`. Derived from `SUPABASE_URL` when absent. |

> [!WARNING]
> `EXPO_PUBLIC_*` values are embedded in the app bundle as plain text. Never put `SUPABASE_SERVICE_ROLE_KEY` or `FOOTBALL_DATA_API_KEY` in `.env.local`, an `EXPO_PUBLIC_*` variable, the app source or git. `.env` and `.env.local` are gitignored.

### 3. Build the database

Apply all 23 files in `supabase/migrations/` in filename order. Supabase does not apply them for you: open **Dashboard → SQL editor**, paste each file, and run it, or use your usual migration runner.

Then run `supabase/verify-security.sql`. It is read-only. Expect the 9 table rows, 25 function rows and the join-limit row to report `ok`; the privilege checks should report `no`; and the 3 prediction constraint rows should appear with results starting `ok`. Any `MISSING`, `YES (revoke it)` or absent constraint needs attention.

The full set is safe to re-run in order. Never re-run an older migration after a newer one: later files replace earlier functions, policies and triggers.

### 4. Start the app

```bash
npx expo start
```

With `expo-dev-client` installed, Expo starts in development-build mode. Press `s` for Expo Go, or use `npm run android`, `npm run ios` or `npm run web`.

To load real Premier League fixtures into a fresh database:

```bash
npm run import-fixtures -- --dry-run
npm run import-fixtures
```

Create an account, pick a scoreline, and wait for kickoff. On a database with finished gameweeks, the demo seed scripts can build a populated table for you; see [The backroom team](#the-backroom-team).

<details>
<summary><strong>Full migration map (23 files)</strong></summary>

Run these in filename order. Later files intentionally replace parts of earlier ones.

| # | File | What it sets up |
| :---: | --- | --- |
| 1 | `20261115000000_profiles.sql` | Profiles table, username format, sign-up trigger. |
| 2 | `20261116000000_fixtures.sql` | Fixtures table and indexes, readable by signed-in users. |
| 3 | `20261116000001_predictions.sql` | Picks table, owner-only reads, kickoff lock, column grants. |
| 4 | `20261116000002_scoring.sql` | First `score_fixtures()`: 2 exact, 1 result, 0 wrong. |
| 5 | `20261116000003_delete_predictions.sql` | Delete your own pick before kickoff. |
| 6 | `20261117000000_leaderboard.sql` | `leaderboard()` aggregate standings. |
| 7 | `20261118000000_leagues.sql` | Leagues, memberships, join/leave/roster and league table functions. |
| 8 | `20261123000000_nullable_prediction_points.sql` | Make `points` nullable, clear stale zeros and rescore finished fixtures. |
| 9 | `20261123000001_gameweek_lock.sql` | First version of the gameweek gate, policies and trigger. Superseded by files 12 and 15. |
| 10 | `20261123000002_server_time.sql` | `server_now()` so the app can align its clock with the database. |
| 11 | `20261130000000_rescore_on_fixture_changes.sql` | Clear stale points and rescore picks when a fixture result changes; initial rescore. |
| 12 | `20261130000001_gameweek_gate.sql` | Final latest-open-week gate, policies and trigger. |
| 13 | `20261130000002_atomic_save_prediction.sql` | `save_prediction()` atomic upsert with kickoff and gameweek checks. |
| 14 | `20261130000003_profiles_update_grant.sql` | Limit profile updates to `username`. |
| 15 | `20261130000004_fixture_writes_and_trigger_roles.sql` | Fixture writes become service-role only; trigger exemptions tightened. |
| 16 | `20261130000005_league_join_hardening.sql` | Random join codes, one generic join failure, per-user attempt limit. |
| 17 | `20261201000000_score_fixtures_for.sql` | Scoped `score_fixtures_for(ids)`; `score_fixtures()` delegates to it. |
| 18 | `20261202000000_import_fixtures.sql` | Competition and season columns, atomic season import with stale-fixture cleanup. |
| 19 | `20261208000000_prediction_score_bounds.sql` | Cap scorelines at 0–9 and points at 0, 1 or 2. |
| 20 | `20261211000000_notifications.sql` | Push tokens, notification log, rank snapshots and token RPCs. |
| 21 | `20261212000000_fixture_pick_split.sql` | `fixture_pick_split()` community counts. |
| 22 | `20261213000000_delete_account.sql` | `delete_own_account()` with league ownership handover. |
| 23 | `20261214000000_fixture_pick_split_after_kickoff.sql` | Final split RPC: withhold all counts until kickoff. |

Files 8 and 11 rescore existing picks once on purpose. That repairs picks that were scored before results were final.

</details>

## The backroom team

Scripts, checks and matchday operations.

### On the touchline

| Command | What it does |
| --- | --- |
| `npm run start` | Start Expo and Metro. Same as `npx expo start`. |
| `npx tsc --noEmit` | Strict TypeScript check. Run it before every push. |
| `npm run lint` | Expo ESLint check. Run it before every push. |
| `npm run import-fixtures` | Sync fixtures and results from football-data.org, prune stale rows and score. Useful flags: `-- --dry-run`, `-- --allow-shrink`, `-- --competition <code>`, `-- --season <year>`. You can also set `COMPETITION` in the environment. |
| `npm run score-predictions` | Run `score_fixtures()` over the live database. |
| `npm run notify` | Send due push notifications. Add `-- --dry-run` to preview candidates, or `-- --test` to send a test push to every registered device. `--test --dry-run` only counts devices. |
| `npm run generate-types` | Regenerate `src/types/database.ts` from the live Supabase schema after applying migrations. Run `npx supabase login` once; the script uses `SUPABASE_PROJECT_REF` or derives it from `SUPABASE_URL`. |
| `npm run bump` | Raise the app version across `app.json`, `package.json` and `package-lock.json`. Use `npm run bump -- 1.1.0` for an exact version or `npm run bump -- --check` to verify alignment. |
| `npm run seed-demo-users` | Create ten demo accounts with planned picks across the three most recent finished gameweeks. Add `-- --remove` to delete them. |
| `npm run seed-demo-picks -- you@example.com` | Give one account three picks across the three most recent finished gameweeks. Set `DEMO_USER_EMAIL` instead of passing an email. |
| `npm run seed-demo-leagues` | Create two demo leagues from seeded demo users. Add `-- --remove` to delete leagues owned by demo users. |
| `npm run cleanup-test-users` | Dry-run scan for throwaway test accounts. Add `-- --apply` to delete them. |

### Proof in the pipeline

| npm script | What it proves |
| --- | --- |
| `npm run verify-gameweek-lock` | Offline gameweek-gate cases, plus a live comparison of the app and database rules when credentials exist. Needs no environment for the offline suite. |
| `npm run verify-scoring` | Nine exact/correct/wrong combinations across home win, away win and draw, plus result corrections and withdrawals. |
| `npm run verify-save-pick` | Concurrent saves leave one valid row; wrong gameweek and kicked-off fixtures are rejected. |
| `npm run verify-delete-pick` | Deletion works before kickoff and is denied after kickoff. |
| `npm run verify-leaderboard` | Totals, exact-score tie-breaks, shared ranks, gameweek scope, `is_me`, anonymous refusal and no leaked columns. |
| `npm run verify-leagues` | Join codes, idempotent joins, rate limit, non-member denial, tables, kick, owner handover and delete. |
| `npm run verify-match-split` | Split hidden before kickoff, withheld under 5 picks, counts-only after, anonymous refusal. |
| `npm run verify-push-token` | Register, re-register, transfer between users, unregister, and denial for other users or anonymous callers. |
| `npm run verify-profile-lock` | Users can rename only themselves; `created_at` cannot be changed; other profiles stay untouched. |
| `npm run verify-delete-account` | Account removal, cascades, league handover to a remaining member and solo-league cleanup. |

Every `verify-*` script except the offline part of `verify-gameweek-lock` runs against a live database and creates temporary rows that it cleans up. The live checks need `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from `.env`. All of them except `verify-scoring` and the optional live part of `verify-gameweek-lock` also read `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `.env.local`. Several expect finished gameweeks to exist, so check the top of the script before running it.

[`.github/workflows/checks.yml`](.github/workflows/checks.yml) runs `npm ci`, `npx tsc --noEmit` and `npm run lint` on every push to `main`, every pull request and manual dispatch. It uses Node 24, needs no secrets and asks only for `contents: read`.

<details>
<summary><strong>Fixture sync, notifications and push setup</strong></summary>

**Fixture sync.** `npm run import-fixtures` fetches `/v4/competitions/<code>/matches` for one competition (default `PL`) and an optional `--season <year>`. It refuses empty provider lists or zero mapped fixtures. Provider statuses map to `scheduled`, `live`, `finished`, `postponed` and `cancelled`; scores are imported only for live and finished matches.

The whole list goes to `import_fixtures()` in one transaction. That RPC upserts by `external_id`, records the competition and season, and deletes stale fixtures for that competition, including previous seasons. Their picks cascade away with them. A shrink guard refuses to delete when at least 40 fixtures are stored and the new list is more than 25% smaller, unless `--allow-shrink` is passed. After a successful import, `score_fixtures()` runs.

[`.github/workflows/import-fixtures.yml`](.github/workflows/import-fixtures.yml) runs at minutes 3, 23 and 43 past every hour (UTC), plus manual dispatch with optional competition and season inputs. It needs repository secrets `FOOTBALL_DATA_API_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The notification step runs after scheduled runs and after manual runs for the current Premier League season. For a Windows alternative, schedule `scripts/import-fixtures-scheduled.ps1` every 20 minutes in Task Scheduler with:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<repo>\scripts\import-fixtures-scheduled.ps1"
```

It checks for Node 23.6 or newer, finds `node.exe` from `NODE_EXE`, `PATH` or the standard install folders, and logs to `logs/import-fixtures-YYYY-MM-DD.log`.

**Notifications.** `scripts/send-notifications.mts` supports three messages:

| Notification | When it fires | Dedupe scope |
| --- | --- | --- |
| **Picks close soon** | The player has an unpicked fixture in the current gameweek, and their earliest unpicked kickoff is at most 2 hours away. | `competition-season-picks-gw-N` |
| **Results are in** | The highest complete gameweek (all fixtures finished, postponed or cancelled, with at least one finished) is within 24 hours of its last finished kickoff. Players with an unscored finished pick are skipped. | `competition-season-results-gw-N` |
| **Someone passed you** | The player's all-time rank is worse than their stored rank snapshot. | `competition-season-passed-gw-N` |

Dedupe keys include competition, season and gameweek, so a new season starts clean. A log row is written only after Expo accepts at least one device message; failed sends retry on the next run, and successful ones are never repeated. Tokens reported as `DeviceNotRegistered` are removed. The first run for a new scope only records rank baselines and sends no "Someone passed you" alerts. The workflow skips notification delivery for manual backfills of another competition or a past season. Tapping a notification opens Matches, My Picks or Leaderboard through its `data.route`.

**Push setup.** Remote push needs an EAS project, platform credentials and a development, preview or production build. **Expo Go cannot receive remote push notifications, and the web build does not register for push.**

1. **Project ID.** `app.json` already points at [`@beshoyaziz7/nutmeggle`](https://expo.dev/accounts/beshoyaziz7/projects/nutmeggle) through `extra.eas.projectId`. Run `npx eas-cli@latest login` before building.
2. **Android (FCM).** `google-services.json` is tracked in the repo root and wired through `android.googleServicesFile`. It holds public Firebase client configuration, not a server secret. In Firebase, generate a service-account key and upload it to EAS: `npx eas-cli@latest credentials` → Android → production → Google Service Account → FCM V1. Never commit that key; `*firebase-adminsdk*.json` is gitignored.
3. **iOS (APNs).** Add an APNs key with `npx eas-cli@latest credentials` → iOS → production → Push Notifications.
4. **Build and install.** Run `npx eas-cli@latest build --profile preview --platform android` for an APK, or `--profile development` for daily work. If you build locally after changing native config, delete the generated `android/` folder or run `npx expo prebuild --clean --platform android` first.
5. **Opt in on the phone.** Sign in, tap **Turn on** in the prompt, then **Allow** in the system dialog. The **Notifications** switch on Profile controls it later. Android creates the `gameweek-v2` channel before asking, as Android 13 and later require. `npm run verify-push-token` proves the server half without a phone.
6. **Prove delivery.** Run `npm run notify -- --test`, or copy a token from `push_tokens` into the [Expo push tool](https://expo.dev/notifications). A saved token with no delivered message usually means the FCM V1 key is missing on EAS.

If a step is missing, the app says which one:

| What the app says | What is missing |
| --- | --- |
| Notifications are not set up in this build. | `extra.eas.projectId` |
| This phone did not get a push token. This build is missing its push setup. | Android: `google-services.json`. iOS: APNs key. |
| Could not get a push token. Try again. | Network or Google Play services. |
| Could not save this phone. Try again. | `register_push_token`, network, or an ended session. |

</details>

<details>
<summary><strong>Builds, over-the-air updates and versioning</strong></summary>

The app is linked to the EAS project [`@beshoyaziz7/nutmeggle`](https://expo.dev/accounts/beshoyaziz7/projects/nutmeggle). The Android package and iOS bundle ID are `com.nutmeggle.app`, so changing them later needs new builds.

| Profile | Use it for | Output |
| --- | --- | --- |
| `development` | Daily work with `expo-dev-client` and Metro | Internal development build |
| `preview` | Release-build testing, including push | Internal build; Android APK |
| `production` | App Store and Google Play | Store build (`.aab` or `.ipa`) |

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android
```

The `base` profile in `eas.json` embeds the two public Supabase values (`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) for every build. EAS Build ignores gitignored `.env` files, so the app would crash on launch without them. These are publishable values; never add `SUPABASE_SERVICE_ROLE_KEY`. Local runs read the same values from `.env.local`, so update both when the project or key changes.

**Over-the-air updates.** An EAS Update ships JavaScript and image changes to installed builds without a new APK. It cannot change native code, packages, native config or icons.

1. Commit your work. `eas update` stops on a dirty tree.
2. Make sure the two public Supabase values exist as EAS environment variables for the target environment (`preview`, then `production` when you use it):

   ```bash
   npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "<your-supabase-url>" --visibility plaintext
   npx eas-cli@latest env:create --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value "<your-publishable-key>" --visibility plaintext
   ```

   `--environment` stops `.env` files from loading, so these variables are what go into the update bundle. Without them the app crashes on launch after the update.

3. Publish from a clean tree:

   ```bash
   npx eas-cli@latest update --channel preview --message "Say what changed" --environment preview
   ```

   The `preview` channel matches the `preview` build profile.

4. Close and reopen the app twice. The first launch downloads the update; the second runs it.

`runtimeVersion` follows the app version, so an update reaches only builds with the same version in `app.json`. If a release adds or changes a native module (for example `expo-secure-store`), run `npm run bump` before you publish updates, then make a new build. The update then stays off older builds that lack the module. A new package, native config change or icon still needs a new build. Updates also need `expo-updates` inside the installed build, so install one APK built after that change once.

**Versioning.** `npm run bump` raises the patch version in `app.json`, `package.json` and `package-lock.json` together. `npm run bump -- 1.1.0` sets an exact version, and `npm run bump -- --check` reports a mismatch. `versionCode` is separate: `cli.appVersionSource` is `remote`, so EAS manages it and raises it on every `preview` and `production` build. Do not edit it in `app.json`.

</details>

## Final whistle

Football is decided in moments. Your league is decided in calls.

> **House rules:** call it before kickoff, keep it until the whistle, and let the table keep the receipts.

Clone the repo, set up Supabase, and give the group chat something new to argue about. The first exact score feels better than it should.

<p align="center">
  <sub>Built with Expo, Supabase and a healthy respect for stoppage time.</sub>
</p>
