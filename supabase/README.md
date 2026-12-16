# Database setup

The database rules (who can read what, when a pick locks, how points are
scored) live in `migrations/`. Supabase does not apply them for you: open
**Dashboard -> SQL editor**, paste one file, press **Run**, then do the next
one.

## Order

Run them in this order. The file names sort the same way.

| # | File | What it sets up |
|---|---|---|
| 1 | `20261115000000_profiles.sql` | Profiles table, username format, sign-up trigger |
| 2 | `20261116000000_fixtures.sql` | Match list, readable by signed-in users |
| 3 | `20261116000001_predictions.sql` | Picks table, owner-only reads, kickoff lock, column grants |
| 4 | `20261116000002_scoring.sql` | `score_fixtures()`: 2 exact, 1 result, 0 wrong |
| 5 | `20261116000003_delete_predictions.sql` | Users can delete their own pick before kickoff |
| 6 | `20261117000000_leaderboard.sql` | `leaderboard()`: aggregate standings only |
| 7 | `20261118000000_leagues.sql` | Leagues, memberships, join/leave/roster/board functions |
| 8 | `20261123000000_nullable_prediction_points.sql` | `points` becomes null until scored, then rescores |
| 9 | `20261123000001_gameweek_lock.sql` | First version of the gameweek gate |
| 10 | `20261123000002_server_time.sql` | `server_now()` so the app can use the database clock |
| 11 | `20261130000000_rescore_on_fixture_changes.sql` | Rescore a fixture when its result changes, then rescores |
| 12 | `20261130000001_gameweek_gate.sql` | Final gameweek gate (replaces file 9's versions) |
| 13 | `20261130000002_atomic_save_prediction.sql` | `save_prediction()`: one atomic write |
| 14 | `20261130000003_profiles_update_grant.sql` | Only `username` is writable on a profile |
| 15 | `20261130000004_fixture_writes_and_trigger_roles.sql` | Only the service role may write fixtures; users keep read access |
| 16 | `20261130000005_league_join_hardening.sql` | Strong join codes, one generic error, attempt limit |
| 17 | `20261201000000_score_fixtures_for.sql` | Scoped scoring for the verification scripts |
| 18 | `20261202000000_import_fixtures.sql` | Atomic fixture import |
| 19 | `20261208000000_prediction_score_bounds.sql` | Scoreline cap 0-9, points 0/1/2 |
| 20 | `20261211000000_notifications.sql` | Push tokens, send log, rank snapshots and token RPCs |
| 21 | `20261212000000_fixture_pick_split.sql` | `fixture_pick_split()`: community pick counts for one match |
| 22 | `20261213000000_delete_account.sql` | `delete_own_account()`: delete your own account |
| 23 | `20261214000000_fixture_pick_split_after_kickoff.sql` | Final split RPC: withhold all counts until kickoff |

## Rules

- **Run all of them, in order.** Do not run one old file on its own. Six
  functions are defined more than once — `join_league`, `create_league`,
  `current_gameweek`, `enforce_prediction_kickoff`, `score_fixtures` and
  `fixture_pick_split` — and an older file would put the weaker version back.
  Later files replace parts of earlier ones: 12 replaces the gameweek gate and
  policies from 9, 15 replaces its trigger, 17 replaces the scorer from 11, and
  23 replaces the split RPC from 21.
- Every file is safe to re-run **as the full set, in order**. Never re-run an
  older file after a newer one: re-running 9 after 12, 11 after 17, or 12 after
  15 puts the weaker version back.
- Files 8 and 11 rescore existing picks once. That is intended: it repairs
  picks that were scored before a result was final.
- File 23 is the newest. Do not guess which files your project has: run `verify-security.sql` and apply every file it reports as `MISSING`.

## Check it worked

Run `verify-security.sql` (read-only, changes nothing). Every row should say
`ok` or `no`. Then run it again after applying the files: anything still
saying `MISSING` is a file that did not run.
