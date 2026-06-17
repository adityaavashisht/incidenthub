---
name: framer-motion transient hook error on first install
description: Why a fresh framer-motion install can throw "Invalid hook call / multiple copies of React" once, and how to confirm it's harmless.
---

When framer-motion (or any new React-dependent dep) is freshly added in this
pnpm + Vite monorepo, the very first page load can throw, from
`AnimatePresence`/`usePresence`:
- "Invalid hook call. Hooks can only be called inside of the body of a function component"
- "Cannot read properties of null (reading 'useContext')" originating in `.vite/deps/framer-motion.js`

**Why:** Vite pre-bundles deps (`node_modules/.vite/deps`) lazily. On the first
load after install, framer-motion can resolve a momentarily-null/duplicate React
before optimizeDeps settles. It is NOT a genuine dual-React bug as long as
`vite.config.ts` has `resolve.dedupe: ["react", "react-dom"]` and `pnpm why react`
shows a single version.

**How to apply:** Do a full workflow restart (clears/re-runs optimizeDeps), then
reload. If components that use `AnimatePresence` render correctly and a fresh
screenshot's console is clean, the historical errors in the persisted browser
console log are stale first-load artifacts — safe to ignore. Don't chase a
React-dedup fix when dedupe is already configured and versions are unified.
