# BuildFlow

An iOS app for people who work for themselves: customers, estimates, jobs,
invoices, payments. Expo SDK 54, expo-router, TypeScript. Everything is stored
on the device. There is no account, no server and no network call in the data
layer.

## Read this before you touch anything

These are not style preferences. Each one cost a paid build or a rejected
submission to learn.

### Never build without the gate

```
npm run ship
```

That runs `scripts/preflight.mjs` (type check, data layer tests, screen audit)
and only builds if all three pass. Never call `eas build` directly. A build
costs real money and this project is already deep into overage.

`npm run preflight` runs the checks alone, for free.

### Version numbers close permanently

Apple refuses any upload whose `CFBundleShortVersionString` is not higher than
the last APPROVED version. 1.0.0 and 1.0.1 are both closed forever. Before any
build, `app.json` needs:

- `version` higher than anything Apple approved
- `ios.buildNumber` higher than anything uploaded under that version

Commit the bump. Uncommitted bumps silently reverted between sessions and cost
two builds.

### Confirm the installed build before judging anything

TestFlight, BuildFlow, App Information. If it does not read the build you just
made, stop. Every conclusion after that is about the wrong binary. This has
wasted entire evenings.

### The package manager is bun

`bun.lock` is committed and is what EAS installs from. A fix that only touches
`package.json` will silently revert. Verify the pin inside `bun.lock`.

### ios/ and android/ are gitignored

EAS runs `expo prebuild` fresh on every build. Anything changed only inside
`ios/` is discarded. Only `app.json` changes survive.

### Two clones exist on the Mac

`~/buildflow-pro` is live. `~/Documents/GitHub/buildflow-pro` is a second copy
that has held newer work at times. Confirm which one you are in before editing,
and check both before concluding a fix is missing.

### Tab screens must reload on focus

A tab never unmounts. Data loaded in `useEffect(..., [])` goes stale the moment
the user creates a record on another screen, which reads to them as "it did not
save". Use `useFocusEffect`. The screen audit enforces this.

### Never claim a feature the app does not have

The App Store description, the paywall, the in-app FAQ and every button label
must match what the code actually does. Apple rejected this app under Guideline
2.3.1 for exactly this. There is no multi-device sync, no PDF export, no
emailing from inside the app, and no notifications.

### Nine known TypeScript errors

`scripts/preflight.mjs` holds the baseline. It fails if the count goes UP. Do
not "fix" the baseline number to make a build pass.

## Layout

- `utils/localDb.ts` — the only thing that touches storage. One JSON document.
- `utils/api.ts` — every read and write the screens use. No network.
- `tests/` — runs under plain Node, no device, no build, about a second.
- `scripts/preflight.mjs` — the gate.
- `scripts/audit-screens.mjs` — dead buttons, stale tabs, dead routes.
- `RELEASE-CHECKLIST.md` — the ten-minute device pass.

## How to talk to Shamon about this

Lead with one action in bold. Three to five sentences. Put the reasoning behind
a collapsed section. No em dashes. Never say a build "should" work; say what was
verified and how.
