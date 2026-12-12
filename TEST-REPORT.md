# Build 00 verification

2026-12-12: GitHub Actions run 48953071404 succeeded for source commit 1b76ea7437ee8dfb638317fe51e2218ed25862b7. Node 22 compilation, all three core tests, mobile viewport, local vault creation, action completion, month navigation, encrypted IndexedDB, offline reload/unlock/write/persistence, incorrect passphrase rejection, manual lock, encrypted export, tampered backup rejection, fresh-context restoration and stale-tab protection passed. First run failed at synchronous checkbox assertion; corrected in the verified commit.

Vercel build completed from the 11 source files fetched at that exact commit. Hosting protection configured for all deployments; anonymous HTTP denial and authenticated real-device access have not independently been verified. Initial deployment was classified as production by Vercel despite preview intent. No real personal data, security audit, Android integration or cloud sync tests. Prototype only.

Build 01 candidate: new browser scenarios added for verification without replacement, passphrase rotation, wrong passphrase and mismatch rejection, and inactivity lock. Await actual CI result before deploying. Build 00 remains the verified deployment.
