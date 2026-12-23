# CIN and LLPIN checker

**Live page:** [https://cin-checker-six.vercel.app/](https://cin-checker-six.vercel.app/)

Paste a list of CINs and LLPINs, one per line. The page shows which are valid, what each one means, and exactly what is wrong with the rest. Built as a take-home project for FileSure.

## Run it

Needs Node 20.19 or newer (22.12 or newer if you use Node 22).

```bash
npm install
npm run dev      # open the address it prints
npm test         # run the tests
npm run build    # production files go to dist/
```

## How it is organised

| Path | What it does |
|---|---|
| `src/utils/identifierParser.js` | All the CIN and LLPIN rules. No UI code. |
| `src/utils/applyFix.js` | Puts a suggested number into the pasted list |
| `src/utils/exportCsv.js` | Builds the CSV download |
| `src/utils/readListFile.js` | Opens a CSV or text file |
| `src/utils/shareLink.js` | Puts a list into a link, and reads it back |
| `src/utils/insights.js` | Counts states and types for the insights strip |
| `src/utils/theme.js` | Switches between dark and light mode, and remembers the choice |
| `src/utils/sampleBatch.js` | The ten sample lines |
| `src/App.jsx` | Holds the text and the checked list |
| `src/components/` | Input box, interactive CIN guide, insights strip, summary filters, result rows, six-part breakdown, lookup buttons |
| `src/index.css` | Colours for both themes, and fonts |

## Decisions

- **Errors and warnings are different.** An error means the number cannot be right. A warning means it is unusual but possible, such as a One Person Company dated before 2014 that was converted from a private company.
- **Numbers are found inside messy lines**, such as `Tata Motors: L28920MH1945PLC004520 (1945)`. A stray character straight after a number still counts as a mistake.
- **Shared links keep the list after the `#`.** Browsers do not send that part to the server.
- **Suggestions are never applied automatically.**
- **Format only.** A well-formed number may not belong to a real company. Only the MCA register can confirm that.
- **Everything runs in the browser.** A number leaves the page only when someone opens it on FileSure or shares a link.
- **Dark mode is the default.** The page opens in a charcoal ink theme, and a button at the top switches to a light theme on warm paper. The choice is saved for the next visit.
- **A theme is one set of colour values.** Components use names such as `card` and `line`, so none of them know which theme is on.
- **It looks like a ledger, not a dashboard.** Hairline rules, square corners and a serif for headings suit people who read registers and filings all day. The input stays on the left while the results scroll.
- **The insights strip skips invalid numbers and repeats**, because they would distort the shares.

## Known limits

- I found no official public specification for all the codes. The lists come from published guides and real CINs.
- Sources disagree on what `FLC`, `GAP` and `GAT` stand for.
