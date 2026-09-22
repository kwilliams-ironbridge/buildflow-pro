# App Store screenshots

The iPad screenshots on the live listing are designed: deep navy card, a two
line headline with the second line in the brand orange, the app screen framed
below it. The iPhone screenshots are raw, unframed app screens with no
headline sitting right next to them. That gap is what reads as unfinished.

`render.mjs` closes it. Drop the raw captures in `src/`, list them in
`shots.json`, and it produces 1284 x 2778 images, which is the 6.5 inch
portrait size App Store Connect accepts, flattened to RGB because Apple
rejects any screenshot with an alpha channel.

## Capturing

Five screens, portrait, on the iPhone, **with real data entered first**. An
empty app full of $0 is what makes a store page look abandoned.

| File            | Screen                               | Headline                          |
|-----------------|--------------------------------------|-----------------------------------|
| `01-home.png`   | Home, with money in the tiles        | Your whole business / on one screen |
| `02-customers.png` | Customers list, four or five names | Every customer / in one place     |
| `03-estimate.png`  | An estimate with line items        | Build an estimate / in two minutes |
| `04-schedule.png`  | Schedule with jobs on it           | See the week / at a glance        |
| `05-invoice.png`   | An invoice marked Paid             | Get paid / and know when          |

Do not screenshot the More tab. The one currently on the store shows
"Alex Johnson, General Contractor", which is the sample profile, visible to
every person who looks at the listing today.

## Rendering

The render needs Chromium and the Inter font, which live in the Claude cloud
workspace rather than here. `fonts.css` is generated there and is gitignored.
So: put the captures in `src/`, and Claude renders and commits the finished
set to `out/`.

Running it yourself needs `npm i playwright`, `npx playwright install
chromium`, and a `fonts.css` with Inter 700 and 800 embedded as @font-face.
