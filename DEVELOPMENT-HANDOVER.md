# Development handover

Build 00: technical tests passed at 1b76ea7. GitHub Actions run 48953071404. Vercel compilation and deployment ready; check authentication on actual device before testing with fabricated records. Repository public by owner choice: no private planning content, keys, personal data or real backups in Git. Full private master blueprint remains in the owner's local package. Supabase is untouched; no cloud sync.

Next: Build 01 secure foundation. Preserve backup format compatibility and existing data; strengthen session lifecycle, backup verification and migration safety, test storage failure and recovery paths, add strict hosting response headers, and review platform storage limitations. Native Android and account-level auth remain separate release gates. Do not label production-safe until reviewed. Pin dependencies with a lockfile and repeat full browser CI for each change.

Build 01 candidate: maintain v1 format, non-destructive backup verification, atomic passphrase change, idle/resume locking, and configured security headers. New browser tests must pass before deployment. No cloud, private data, or Supabase modifications.

Build 02 candidate: encrypted payload v2, migration from v1, Chronos date navigation, manual daily plan, optional estimates and explicit rescheduling. Preserve old backup files and use updated client; do not downgrade after saving v2. Recurrence and advanced scheduling remain pending. CI required before deployment.

Build 03 branch candidate: idea inbox and guided goal approval with linked calendar action, encrypted payload v3 migration, budget check, duplicate rejection. Main stays at Chronos candidate pending CI; no deployment before both verify. Remaining Chronos recurrence and Growth milestone expansion are pending.

Build 02 and Build 03 first browser runs failed after idle-lock scenario: Day Plan summary not visible. Core passed. Main retest isolates clock-controlled page, reloads and unlocks. Build 04 candidate branch contains same test isolation, v4 journal schema and date-linked reflection UI. No merge/deployment until all required tests pass. Media attachments and periodic reviews remain pending.

Build 05 branch: local guidance and recovery plans using existing v4 encrypted schema, explicit time/energy input, no automatic tasks. Chronos retest passed run 48958507635 (6 core tests and browser suite); deployment requested from exact verified commit. Journal and guidance candidates require full CI before merge or deployment. Remaining automatic recurrence, media and detailed reviews deferred.

Build 06 candidate: private knowledge/method library, v5 migration, search and practice linkage. CI required before merging or deploying. Build 05 cumulative verification passed run 48958907774. No external data transfer.

Build 07 candidate: v6 encrypted life records, manual INR ledger, belongings status and linked responsibilities. Build 06 verified run 48959403515. CI required before integrating/deploying. No external data transfer or Supabase modifications.

Build 08 Android candidate: bundled Capacitor shell, SQLite envelope bridge, SAF export, native background lock request and screenshot protection, debug APK workflow. Browser remains IndexedDB. Native compile, real-device lifecycle, offline, import and storage verification pending. Notifications and release signing deferred. Build 07 CI must pass before any production update.

Build 09 candidate: local weekly review and authenticated backup comparison; no schema bump, no cloud sync activation. Android initial APK failed before Gradle due to missing SDK; pinned JDK/SDK setup correction at 42fd689. Android browser/core tests had passed. Native compilation and device checks remain independent release gates. Build 07 verified live; do not release candidates until tests pass.

Build 10 RC branch: improved responsive layout and navigation, clean build, busy-control protection, full current-schema backup regression. Build 09 core pass 13/13; browser install blocked by apt 403. Android SDK action default obsolete 'tools' package corrected on Build 08 and RC. Separate CI workflows required. No stable release or APK claim until verified.
