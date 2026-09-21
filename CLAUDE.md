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

That runs `scripts/preflight.mjs --ship` and only builds if all five checks
pass: type check, data layer and cold-install tests, screen audit, dead-end
audit, build identity. Never call `eas build` directly. A build costs real
money and this project is already deep into overage.

`npm run preflight` runs the checks alone, for free. On its own it treats the
build-identity check as a warning so it stays usable mid-change; `--ship`
makes it blocking.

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

### Every screen needs a way out

`router.replace` throws away the back stack, so whatever that screen renders is
the user's only way forward. The paywall shipped with its close button and its
"Maybe Later" both wrapped in `canDismiss`, which is false on a first run. A new
user finished onboarding and arrived somewhere with no exit, and if the plans
failed to load the whole screen was an error and a Retry button.

`scripts/audit-reachability.mjs` parses every JSX `return` in every screen the
app replaces into and fails if any branch has no unconditional exit. A branch
that traps on purpose opts out with `// reachability-ok: <why>` above its
`return`, and the reason has to be real.

### A wipe has to wipe everything

"Delete Everything" cleared the records and the onboarding flag and left the
profile in the keychain, so the user's initials came back on a screen that was
supposed to be blank. The key lived in a different module from the delete flow
and nothing connected them.

`tests/first-run.test.mjs` runs the real storage modules against an in-memory
keychain it can inspect, and fails with the surviving key names. Any new
persisted key is covered automatically the moment it is written.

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
- `scripts/audit-reachability.mjs` — screens a user can enter and not leave.
- `scripts/check-shipped.mjs` — is the build what was just fixed.
- `tests/first-run.test.mjs` — cold install, and the wipe that misses nothing.
- `RELEASE-CHECKLIST.md` — the cold install pass, and the gate before sharing
  the app with anyone.

## How to talk to Shamon about this

Lead with one action in bold. Three to five sentences. Put the reasoning behind
a collapsed section. No em dashes. Never say a build "should" work; say what was
verified and how.
