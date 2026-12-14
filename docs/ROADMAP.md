ROADMAP: Offline SQLite -> Supabase Sync Queue
Forward-only. Scope: this feature only. Targets Expo SDK 57.0.0 (docs: 
https://docs.expo.dev/versions/v57.0.0/
).

1. APIs and packages
Existing, pinned: expo-sqlite ~57.0.1, @supabase/supabase-js ^2.112.3, zod ^4.4.3, zustand ^5.0.14, date-fns ^4.4.0, react-native-url-polyfill.

expo-sqlite: openDatabaseAsync, runAsync, getAllAsync, getFirstAsync, execAsync, withTransactionAsync, withExclusiveTransactionAsync, PRAGMA user_version for migrations, SQLiteProvider/useSQLiteContext, addDatabaseChangeListener (needs enableChangeListener: true). 
https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/

Supabase: from(table).upsert(row, { onConflict }), .delete(), auth.getSession(). 
https://supabase.com/docs/reference/javascript/upsert

New, install with npx expo install:

expo-network (useNetworkState, getNetworkStateAsync, addNetworkStateListener). 
https://docs.expo.dev/versions/v57.0.0/sdk/network/

expo-background-task + expo-task-manager (optional, Milestone 4 only). 
https://docs.expo.dev/versions/v57.0.0/sdk/background-task/

A UUID source for client-generated IDs (e.g. expo-crypto randomUUID), also via npx expo install.

2. Files touched
Existing (extend, no restructure):

lib/supabase/characters.ts, workout_plans.ts, workout_sessions.ts: writes go to local DB first, then the queue.

lib/supabase/client.ts: read only (reuse client).

src/context/AuthContext.tsx: start/stop the sync engine on session restore, SIGNED_OUT, and TOKEN_REFRESHED; clear local data on sign-out.

app/_layout.tsx: mount the SQLite provider and run migrations once.

app/sessions/active.tsx, app/characters/[id]/{plan,history,progress}.tsx, app/(tabs)/index.tsx: read from local data; show pending/failed state.
Existing but empty (use as-is): src/modules/ holds the sync feature; src/hooks/ holds a sync-status hook; src/theme/theme.ts for status styling.
Not touched: app/(auth)/*, lib/supabase/storage.ts (image upload queue is out of scope).

3. Milestones
M1. Local schema and migrations
Pattern: versioned migrations via PRAGMA user_version; WAL on; local tables mirror Supabase rows, plus an outbox table (id, table, op, payload, attempts, status, created_at).

Why standard: the Expo docs show this exact migration approach, and an outbox is the usual way to make a local write and its sync intent atomic.

Tradeoff: mirroring tables doubles schema maintenance; every Supabase column change needs a local migration.

Done when: a fresh install and an upgrade from version 0 both reach the latest user_version, and a write plus its outbox row commit or roll back together.

M2. Local-first writes
Pattern: repository functions write to SQLite and enqueue in one transaction; UI reads SQLite. Client-generated UUIDs, updated_at, and soft-delete flags.

Why standard: offline-first apps treat the local DB as the source of truth, and client IDs avoid waiting for server-assigned keys.

Tradeoff: the UI shows data the server has not accepted yet, so rejected writes need visible failure handling.

Done when: in airplane mode you can create a plan and log a session, and both survive an app restart.

M3. Push worker (outbox drain)
Pattern: single-flight worker that reads pending rows in order, sends idempotent upserts with onConflict on the primary key, deletes the outbox row on success, retries with exponential backoff, and parks permanent errors (RLS/validation) as failed.

Why standard: at-least-once delivery plus idempotent upserts gives effectively-once results.

Tradeoff: strict ordering is simple but one poison row can block others unless failures are parked.

Done when: replaying the same outbox row twice creates no duplicates, and a killed app mid-sync resumes correctly.

M4. Triggers and connectivity
Pattern: run the worker on app foreground, on regained connectivity (addNetworkStateListener), after each local write (debounced), and optionally via expo-background-task.

Why standard: foreground and connectivity triggers are reliable; OS background execution is only opportunistic.

Tradeoff: background sync adds native config and gives no timing guarantees.

Done when: toggling airplane mode off drains the queue within seconds, with no concurrent workers.

M5. Pull and conflict policy
Pattern: pull rows changed since a stored last_pulled_at cursor (by updated_at), apply to SQLite, resolve with last-write-wins; skip rows that have pending outbox entries.

Why standard: LWW with timestamps and a cursor is the lowest-complexity convergence strategy.

Tradeoff: LWW can silently drop edits, and device clock skew affects it; prefer a server-set updated_at (trigger).

Done when: edits made on two devices converge to the same data on both, and deletes propagate.

4. Gotchas
expo-network: on iOS, isInternetReachable always equals isConnected, so "connected" does not mean the server is reachable; treat a failed request as the real offline signal. 
https://docs.expo.dev/versions/v57.0.0/sdk/network/

withExclusiveTransactionAsync runs on a new connection: PRAGMA foreign_keys does not apply, and all queries must use the txn object. Use withTransactionAsync when you need FK enforcement. 
https://docs.expo.dev/versions/v57.0.0/sdk/sqlite/

withTransactionAsync includes any query that runs concurrently while it is open, so do not interleave other writes. Same page as above.

Database change listeners require enableChangeListener: true at open. Same page.

Background tasks: minimum interval 15 min on Android; iOS decides timing, often overnight; unavailable on iOS simulators; all tasks share a single worker; defineTask must be in global scope. 
https://docs.expo.dev/versions/v57.0.0/sdk/background-task/

Background tasks run without UI, so the Supabase session must be restorable from AsyncStorage; expired tokens will fail pushes (RLS errors), so retry after refresh instead of marking permanent failure. Auth docs: https://supabase.com/docs/guides/auth/sessions

Supabase upsert needs a unique/primary key for onConflict and RLS policies allowing both INSERT and UPDATE. 
https://supabase.com/docs/reference/javascript/upsert

Web: expo-sqlite web support is limited; confirm platform support on the SQLite page before enabling on web.

Native changes (expo-sqlite config, background-task) require a dev-client rebuild, since you use expo-dev-client. https://docs.expo.dev/develop/development-builds/introduction/