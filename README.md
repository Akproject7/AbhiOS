# AbhiOS — Build 00
One Life. One System. Continuous Evolution.

A local-first technical prototype with encrypted local vault, calendar and action capture. Use synthetic data only; this is not a production-ready vault. No server account registration, analytics, cloud sync or AI integration.

Node 22 and Python 3: npm install --ignore-scripts, npm test, npm run serve, then open http://127.0.0.1:8080 on the same device. HTTPS is required outside loopback. Do not expose the test server publicly. Backups must be independent of browser storage.

Core tests pass locally. Browser tests remain a release gate. No real credentials, recovery keys, personal records or vault files belong in this repository.
