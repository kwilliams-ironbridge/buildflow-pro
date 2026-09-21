# BuildFlow release checklist

One command builds. Twelve minutes on the device confirms it. Do them in order.

## Before the build

```
npm run ship
```

It runs five checks first and only builds if all five pass. A broken build
stops on your laptop in about fifteen seconds instead of costing a build
credit and an evening.

To check without building:

```
npm run preflight
```

## Version numbers

Apple closes a version number forever once it approves that version. Before
building, `app.json` must have:

- `version` higher than anything Apple has approved
- `buildNumber` higher than anything already uploaded under that version

Both must be **committed**. EAS builds the committed tree, not the files open
on your screen, so an uncommitted bump produces a build with the old number.
`npm run ship` now refuses to build with anything uncommitted.

## The cold install pass

Run this every time, before anyone else sees the build. It is the only pass
that sees what a new person sees.

**Delete the app from the phone first.** Press and hold, Remove App, Delete
App. Not "Erase All Data", not a reinstall over the top. Deleting the app is
what clears the keychain, and the keychain is where the profile lives. Skip
this and you are testing your own account, not a first run.

1. **Confirm the build number first.** TestFlight, BuildFlow, App Information.
   If it is not the build you just made, stop. Everything after this proves
   nothing. This has wasted whole evenings.
2. Install and open. The first screen asks about **your trade**, not about
   getting healthier.
3. Tap an answer. It highlights. Continue goes bright.
4. Three questions, then the paywall.
5. On the paywall, **do not subscribe.** Find the way past it. There must be
   one. Take it.
6. You land on **Home**, not Customers.
7. Home greets you as a stranger, with no name and no initials, because you
   have not entered one.
8. Add a customer. It appears in the Customers list **without** restarting.
9. Force quit completely. Reopen. The customer is still there.
10. Build an estimate. It appears under More, then Estimates.
11. Create a job from the estimate. Log an hour on it.
12. Create an invoice. Record a partial payment, then the rest. It reads Paid.
13. Open a customer, then a job, then an invoice. Each has a working **back**
    control.
14. Settings, Delete Everything. Confirm. You are returned to the first
    question, and your name is gone.
15. Tap every button on every screen you touched. Nothing should do nothing.

Anything that fails, write down the screen and what you tapped. That is enough
for a fix.

## Before you send it to family and friends

Do not send a link until all of these are true. This is the credibility gate.

- [ ] The cold install pass above ran on a phone that is **not** yours, or on
      yours after a real delete, and every step passed
- [ ] Someone who has never seen the app got from the App Store page to the
      Home screen without you talking them through it
- [ ] The App Store page has five screenshots and the description matches what
      the app actually does
- [ ] The in-app FAQ claims nothing the app cannot do
- [ ] You know what happens when they tap Subscribe, all the way through

## Before submitting for review

- Delete any leftover or half-configured subscription products
- Click **Add for Review** on the BuildFlow Plans subscription group, right
  before Submit, not earlier
- Check the in-app FAQ still matches what the app actually does

## What the automated checks cover, and what they do not

`npm run preflight` catches:

- **Type errors**, measured against a known baseline so it cannot quietly get
  worse
- **Records that do not save**, do not come back after a restart, or are lost
  when two screens write at once
- **The estimate to job to invoice to paid flow**, end to end
- **A cold install that is not actually cold**: leftover profile, leftover
  onboarding flag, leftover records
- **A wipe that leaves something behind.** The test enumerates every key the
  app wrote and fails if the delete flow misses one, by name. This is the
  check that would have caught your initials coming back after Delete
  Everything
- **Dead ends**: any screen entered with `router.replace` whose only ways out
  are behind a condition. This is the check that would have caught the paywall
  trapping a first-run user
- **Buttons wired to nothing** or to a placeholder alert
- **Tab screens that load data once and never refresh**, which is what made a
  saved customer look unsaved
- **Navigation to a route that does not exist**
- **A build that is not what you just fixed**: uncommitted changes, an
  uncommitted version bump, a repeated build number, the starter kit's name
  still in a file the build reads

It does not catch: layout, colours, anything that needs eyes, whether a real
purchase completes, or Apple's own review rules. That is what the cold install
pass is for.
