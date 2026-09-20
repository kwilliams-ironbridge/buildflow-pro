# BuildFlow release checklist

One command builds. Ten minutes on the device confirms it. Do them in order.

## Before the build

Run this. It is the only build command you need.

```
npm run ship
```

It runs the type check, the data layer tests, and the screen audit first, and
only builds if all three pass. A broken build stops on your laptop in about
ten seconds instead of costing a build credit and an evening.

To check without building:

```
npm run preflight
```

## Version numbers

Apple closes a version number forever once it approves that version. Before
building, `app.json` must have:

- `version` higher than anything Apple has approved
- `buildNumber` higher than anything already uploaded under that version

Both are committed, so they do not silently revert between sessions.

## On the device, after TestFlight says the build is ready

Do this the same way every time. It takes about ten minutes.

1. **Confirm the build number first.** TestFlight, BuildFlow, App Information.
   If it is not the build you just made, stop. Everything after this proves
   nothing. This has wasted whole evenings.
2. Delete the app first if you want a true first-run experience.
3. Open it. It should land on **Home**, not Customers.
4. Home greets you by **your** name, not a sample one.
5. Add a customer. It appears in the Customers list **without** restarting.
6. Force quit the app completely. Reopen. The customer is still there.
7. Build an estimate. It appears under More, then Estimates.
8. Create a job from the estimate. Log an hour on it.
9. Create an invoice. Record a partial payment, then the rest. It reads Paid.
10. Open a customer, then a job, then an invoice. Each one has a working
    **back** control.
11. Tap every button on every screen you touched. Nothing should do nothing.

Anything that fails, write down the screen and what you tapped. That is
enough for a fix.

## Before submitting for review

- Delete any leftover or half-configured subscription products
- Click **Add for Review** on the BuildFlow Plans subscription group, right
  before Submit, not earlier
- Check the in-app FAQ still matches what the app actually does

## What the automated checks cover, and what they do not

`npm run preflight` catches:

- Type errors, measured against a known baseline so it cannot quietly get worse
- Records that do not save, do not come back after a restart, or are lost when
  two screens write at once
- The estimate to job to invoice to paid flow, end to end
- Buttons wired to nothing or to a placeholder alert
- Tab screens that load data once and never refresh, which is what made a
  saved customer look unsaved
- Navigation to a route that does not exist

It does not catch: layout, colours, anything that needs eyes, the paywall, or
Apple's own review rules. That is what the device pass above is for.
