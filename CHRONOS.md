# Build 02 — Chronos candidate
Civil-date navigation, daily duty and time budget, action duration, explicit rescheduling, encrypted v2 migration. CI run 48957784572 passed compilation and core tests but stopped after the idle-lock scenario when the day-plan summary was hidden. Retest now closes the clock-controlled page and reloads/unlocks a fresh session before checking visible day plan and its form. No release until verified. Recurring habits and advanced scheduling remain pending.

Retest run 48958507635 passed all six core tests and browser scenarios.
